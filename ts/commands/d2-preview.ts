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
  diagramChange,
  diagramKey,
  matchBefore,
  rasterise,
  sketchFiles,
  type Diagram,
  type DrawChange,
} from "../diagrams/index.js";
import {
  diagramsOf,
  IN_INDEX,
  indexText,
  type DocumentationUnit,
  type StyleUnread,
} from "../workspace/index.js";
import { assertStyleReadable, loadEngine, pageDiagrams } from "./d2.js";
import { UsageError, workspaceFolder, writeJson, type Io } from "./io.js";
import { reasonText, type NotRendered } from "./said.js";

/** One of D2's errors: its message at a line of `file`, relative to the working directory. */
export interface PreviewProblem {
  readonly file: string;
  readonly line: number;
  readonly message: string;
}

/**
 * What `d2 preview` and `changes --preview` report for one diagram; paths are relative to
 * the working directory. Not rendered, it carries why (`reason`), or D2's `problems` when D2
 * rejects it, never both and never neither.
 */
export type DiagramPreview = {
  /** The diagram's id, or `<page-stem>-<n>` for one without: its files' name. */
  readonly id: string;
  readonly line: number;
  readonly png: string | null;
  readonly svg_before: string | null;
  readonly svg_after: string | null;
  readonly changes: readonly string[];
  /**
   * The SVG documents written for its after and before, from their `<svg` on, so a reader
   * opens no file of `sketch/`; absent where none was written.
   */
  readonly drawn?: { readonly after: string; readonly before: string | null };
} & (
  | { readonly rendered: true }
  | { readonly rendered: false; readonly reason: NotRendered }
  | { readonly rendered: false; readonly problems: readonly PreviewProblem[] }
);

/**
 * A diagram's preview as `d2 preview --json` names a diagram: its reason said, its problems
 * as `{ line, message }`, each at a line of the file the diagram's text comes from.
 */
export function previewReport({ drawn: _drawn, ...preview }: DiagramPreview) {
  if ("reason" in preview) return { ...preview, reason: reasonText(preview.reason) };
  if ("problems" in preview) {
    const problems = preview.problems.map(({ line, message }) => ({ line, message }));
    return { ...preview, problems };
  }
  return preview;
}

/** An SVG document from its `<svg` on. */
const fromSvg = (text: string): string => text.slice(Math.max(0, text.indexOf("<svg")));

/**
 * The details `d2 preview` prints below a diagram's header: D2's problems, each at its file
 * as `name` names it, the PNG's path, the change lines, and why it was not rendered.
 */
export function previewDetails(
  preview: DiagramPreview,
  name: (file: string) => string = (file) => file,
): string[] {
  return [
    ...("problems" in preview ? preview.problems : []).map(
      ({ file, line, message }) => `${name(file)}:${line}  d2: ${message}`,
    ),
    ...(preview.png === null ? [] : [preview.png]),
    ...preview.changes,
    ...("reason" in preview ? [`preview: not rendered (${reasonText(preview.reason)})`] : []),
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

/** The previews of a page `name`, every file named relative to the unit folder as `name` is. */
function asText(
  name: string,
  previews: readonly DiagramPreview[],
  inUnit: (file: string) => string,
): string {
  const lines = previews.flatMap((preview) => [
    `${name}:${preview.line}  ${preview.id}`,
    ...previewDetails(preview, inUnit).map((detail) => `  ${detail}`),
  ]);
  return `${lines.join("\n")}\n`;
}

/**
 * Render the change of one D2 diagram, `after`, as `draw` draws it (the `preview` of the
 * `diagramChange` of that `after` in `unit`), into its page's sketch
 * folder as `key` (or as `stem`, when another sketch of the run takes `key`), the after
 * rasterised to PNG: what `d2 preview` and `changes --preview` report for it. Never throws
 * for the diagram itself: a diagram D2 rejects, one that includes other files or whose style
 * cannot be read (its unit's style), and one whose PNG cannot be rasterised are reported with
 * `rendered: false`.
 */
export async function sketch(
  draw: DrawChange<StyleUnread>,
  { key, stem = key, after }: { key: string; stem?: string; after: Diagram },
  unit: DocumentationUnit,
  io: Io,
): Promise<DiagramPreview> {
  const shown = (file: string): string => path.relative(io.cwd, file).split(path.sep).join("/");
  const preview = await draw();
  const none = { id: key, line: after.line, png: null, svg_before: null, svg_after: null };
  if (preview.kind === "skipped") {
    return { ...none, changes: [], rendered: false, reason: preview.why };
  }
  if (preview.kind === "rejected") {
    const problems = preview.problems.map(({ file, ...problem }) => ({
      ...problem,
      file: shown(path.join(unit.folder, file)),
    }));
    return { ...none, changes: [], rendered: false, problems };
  }
  // The page relative to where the workspace folder sits: the repository root, or outside a
  // repository the working directory, which `unit.name` is relative to.
  const page = path.posix.join(unit.repository?.unitFolder ?? unit.name, after.page);
  const workspace = await workspaceFolder(unit.repository?.root ?? io.cwd);
  const files = sketchFiles(workspace, page, stem);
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
      const change = await diagramChange(engine, diagram, old, unit.diagramStyle);
      previews.push(await sketch(change.preview, { key, after: diagram }, unit, io));
    }
    const exitCode = previews.some((preview) => "problems" in preview) ? 1 : 0;
    if (options.json) {
      writeJson(io, { page: name, diagrams: previews.map(previewReport), exit_code: exitCode });
    } else {
      const inUnit = (file: string): string =>
        path.relative(unit.folder, path.resolve(io.cwd, file)).split(path.sep).join("/");
      io.stdout.write(asText(name, previews, inUnit));
    }
    return exitCode;
  } finally {
    await engine.dispose();
  }
}
