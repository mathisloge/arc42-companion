/**
 * `d2 preview <page>`: renders the before and after of a page's changed D2 diagrams, or the
 * one with `--id`, for the Write review and for the agent to look at (ADR 0026). "Before" is
 * the page in git's index, or with `--before <file>` that file (the workspace fallback, where
 * `<page>` is the proposed copy); with neither there is none. It writes only into the
 * page's sketch folder (`sketchFiles`), never into the page: `<name>.before.svg`,
 * `<name>.after.svg` with the change marked, and `<name>.after.png`. When rasterising fails it still prints the
 * change lines, says the preview was not rendered, and exits 0; a diagram D2 rejects exits 1.
 * Each diagram is rendered by `sketch` (`sketch.ts`). The lines below a diagram's header
 * (`previewDetails`) are laid out here and printed by `changes` too; a reason's words are the
 * said model's (`said.ts`), so both say them alike.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import { diagramChange, diagramKey, matchBefore, type Diagram } from "../diagrams/index.js";
import { diagramsOf, IN_INDEX, indexText, type DocumentationUnit } from "../workspace/index.js";
import { assertStyleReadable, pageDiagrams } from "./d2.js";
import { loadEngine, UsageError, writeJson, type Io } from "./io.js";
import { reasonText } from "./said.js";
import { sketch, type DiagramPreview } from "./sketch.js";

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
      previews.push(await sketch(change, { key }, unit, io));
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
