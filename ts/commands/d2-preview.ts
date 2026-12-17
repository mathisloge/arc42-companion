/**
 * `d2 preview <page>`: renders the before and after of a page's changed D2 diagrams, or the
 * one with `--id`, for the Write review and for the agent to look at (ADR 0026). "Before" is
 * the page in git's index, or with `--before <file>` that file (the workspace fallback, where
 * `<page>` is the proposed copy); with neither there is none. It writes only into the
 * page's sketch folder (`sketchFiles`), never into the page: `<name>.before.svg`,
 * `<name>.after.svg` with the change marked, and `<name>.after.png`. When rasterising fails it still prints the
 * change lines, says the preview was not rendered, and exits 0; a diagram D2 rejects exits 1.
 * `sketch` renders one diagram so, for `changes --preview` too, and reports why one was not
 * rendered as a fact. Its own output, the lines below a diagram's header (`previewDetails`),
 * is laid out here and printed by `changes` too; a reason's words are the said model's
 * (`said.ts`), so both say them alike.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import {
  diagramKey,
  matchBefore,
  previewDiagram,
  rasterise,
  sketchFiles,
  type D2,
  type Diagram,
} from "../diagrams/index.js";
import { diagramsOf, IN_INDEX, indexText, type DocumentationUnit } from "../workspace/index.js";
import { assertStyleReadable, loadEngine, pageDiagrams } from "./d2.js";
import { UsageError, workspaceFolder, writeJson, type Io } from "./io.js";
import { reasonText, type NotRendered } from "./said.js";

/**
 * What `d2 preview` and `changes --preview` report for one diagram; paths are relative to
 * the working directory.
 */
export interface DiagramPreview {
  /** The diagram's id, or `<page-stem>-<n>` for one without: its files' name. */
  readonly id: string;
  readonly line: number;
  readonly png: string | null;
  readonly svg_before: string | null;
  readonly svg_after: string | null;
  readonly changes: readonly string[];
  readonly rendered: boolean;
  /** Why it was not rendered; absent when it was, or when D2 rejected it (`problems`). */
  readonly reason?: NotRendered;
  /** D2's errors when it rejects the diagram, at lines of the page. */
  readonly problems?: readonly { line: number; message: string }[];
  /**
   * The SVG documents written for its after and before, from their `<svg` on, so a reader
   * opens no file of `sketch/`; absent where none was written.
   */
  readonly drawn?: { readonly after: string; readonly before: string | null };
}

/** A diagram's preview as `d2 preview --json` names a diagram, its reason said. */
export function previewReport({ reason, drawn: _drawn, ...preview }: DiagramPreview) {
  return reason === undefined ? preview : { ...preview, reason: reasonText(reason) };
}

/** An SVG document from its `<svg` on. */
const fromSvg = (text: string): string => text.slice(Math.max(0, text.indexOf("<svg")));

/**
 * The details `d2 preview` prints below a diagram's header, for the page shown as `name`: D2's
 * problems, the PNG's path, the change lines, and why it was not rendered.
 */
export function previewDetails(name: string, preview: DiagramPreview): string[] {
  return [
    ...(preview.problems ?? []).map(({ line, message }) => `${name}:${line}  d2: ${message}`),
    ...(preview.png === null ? [] : [preview.png]),
    ...preview.changes,
    ...(preview.reason === undefined
      ? []
      : [`preview: not rendered (${reasonText(preview.reason)})`]),
  ];
}

/** The page to preview: its unit, its name there, its diagrams now and in the before. */
interface Target {
  readonly unit: DocumentationUnit;
  readonly name: string;
  readonly all: readonly Diagram[];
  readonly diagrams: readonly Diagram[];
  readonly before: readonly Diagram[];
}

const d2Only = (diagrams: readonly Diagram[]): Diagram[] =>
  diagrams.filter(({ kind }) => kind === "d2");

async function targetOf(
  options: { page: string; id?: string | undefined; before?: string | undefined },
  io: Io,
): Promise<Target> {
  if (options.before === undefined) {
    const { file, unit, name, all, diagrams } = await pageDiagrams(options, io);
    const text = await indexText(file);
    // An adopted D2 file's before is that file in the index too.
    const before = text === null ? [] : d2Only(await diagramsOf(unit, name, text, IN_INDEX));
    return { unit, name, all, diagrams, before };
  }
  // The page is a proposed copy outside the unit: it is read as the page `--before` names.
  const { file, unit, name } = await pageDiagrams({ page: options.before }, io);
  const copy = await readFile(path.resolve(io.cwd, options.page), "utf8").catch(() => null);
  if (copy === null) throw new UsageError(`${options.page} cannot be read`);
  const all = d2Only(await diagramsOf(unit, name, copy));
  let diagrams = all;
  if (options.id !== undefined) {
    diagrams = all.filter(({ id }) => id === options.id);
    if (diagrams.length === 0) throw new UsageError(`${name} has no diagram with id ${options.id}`);
  }
  const before = d2Only(await diagramsOf(unit, name, await readFile(file, "utf8")));
  return { unit, name, all, diagrams, before };
}

function asText(name: string, previews: readonly DiagramPreview[]): string {
  const lines = previews.flatMap((preview) => [
    `${name}:${preview.line}  ${preview.id}`,
    ...previewDetails(name, preview).map((detail) => `  ${detail}`),
  ]);
  return `${lines.join("\n")}\n`;
}

/**
 * Render one D2 diagram, `after`, and its `before` (null for a new diagram) into its page's
 * sketch folder as `key`, the after rasterised to PNG: what `d2 preview` and `changes
 * --preview` report for it. Never throws for the diagram itself: a diagram D2 rejects, one
 * that includes other files or whose style cannot be read (its unit's style), and one whose
 * PNG cannot be rasterised are reported with `rendered: false`.
 */
export async function sketch(
  engine: D2,
  { key, after, before }: { key: string; after: Diagram; before: Diagram | null },
  unit: DocumentationUnit,
  io: Io,
): Promise<DiagramPreview> {
  const shown = (file: string): string => path.relative(io.cwd, file).split(path.sep).join("/");
  const preview = await previewDiagram(engine, after, before, unit.diagramStyle);
  const none = { id: key, line: after.line, png: null, svg_before: null, svg_after: null };
  if (preview.kind === "skipped") {
    return { ...none, changes: [], rendered: false, reason: preview.why };
  }
  if (preview.kind === "rejected") {
    return { ...none, changes: [], rendered: false, problems: preview.problems };
  }
  // The page relative to where the workspace folder sits: the repository root, or outside a
  // repository the working directory, which `unit.name` is relative to.
  const page = path.posix.join(unit.repository?.unitFolder ?? unit.name, after.page);
  const workspace = await workspaceFolder(unit.repository?.root ?? io.cwd);
  const files = sketchFiles(workspace, page, key);
  await mkdir(path.dirname(files.png), { recursive: true });
  if (preview.before !== null) await writeFile(files.beforeSvg, preview.before);
  await writeFile(files.afterSvg, preview.after);
  const drawn = {
    ...none,
    svg_before: preview.before === null ? null : shown(files.beforeSvg),
    svg_after: shown(files.afterSvg),
    changes: preview.changes,
    drawn: {
      after: fromSvg(preview.after),
      before: preview.before === null ? null : fromSvg(preview.before),
    },
  };
  try {
    await writeFile(files.png, await (io.raster ?? rasterise)(preview.after));
    return { ...drawn, png: shown(files.png), rendered: true };
  } catch (error) {
    return {
      ...drawn,
      rendered: false,
      reason: { kind: "message", message: error instanceof Error ? error.message : String(error) },
    };
  }
}

/** `d2 preview`: render a page's diagrams before and after; 1 when D2 rejects one. */
export async function d2Preview(
  options: { page: string; id?: string | undefined; before?: string | undefined; json: boolean },
  io: Io,
): Promise<number> {
  const { unit, name, all, diagrams, before } = await targetOf(options, io);
  assertStyleReadable(unit.diagramStyle);
  const matched = matchBefore(all, before);
  const engine = await loadEngine(io);
  try {
    const previews: DiagramPreview[] = [];
    for (const diagram of diagrams) {
      const key = diagramKey(all, diagram);
      const old = matched.get(diagram) ?? null;
      previews.push(await sketch(engine, { key, after: diagram, before: old }, unit, io));
    }
    const exitCode = previews.some(({ problems }) => problems !== undefined) ? 1 : 0;
    if (options.json) {
      writeJson(io, { page: name, diagrams: previews.map(previewReport), exit_code: exitCode });
    } else {
      io.stdout.write(asText(name, previews));
    }
    return exitCode;
  } finally {
    await engine.dispose();
  }
}
