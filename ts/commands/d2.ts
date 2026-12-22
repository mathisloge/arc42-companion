/**
 * `d2 <page>`: after a skill writes a diagram, ready the page's D2 in place. For every D2
 * diagram of the page, or the one with `--id`, the adopted D2 files its `d2::` macros name
 * included: the source is formatted, the style it carries is rebuilt (a Markdown fence's
 * style block refreshed from the unit's effective style, added when it has none; an adopted
 * D2 file's written or refreshed when it needs one, conventions-and-diagrams.md section 5;
 * an AsciiDoc block's include kept), and it is validated as published, all with the embedded
 * D2.js. An adopted D2 file is written in place, never moved inline. The page is written
 * even when a diagram fails validation, because refreshing and formatting still help; the
 * exit code then says the document fails. D2's warnings are reported and fail nothing. In a
 * unit with the Diagram bridge on, a diagram that validates and sits between `arc42:d2`
 * markers also gets its SVG rendered to `diagrams/<id>.svg` and the hash of its source and
 * style written into its begin marker. A diagram that includes other files is
 * left as it is.
 */
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

import {
  hasOtherIncludes,
  linesAs,
  loadD2,
  recounted,
  refreshDiagram,
  renderBridge,
  textLines,
  withBridgeHash,
  type Bridge,
  type D2,
  type Diagram,
  type Refreshed,
} from "../diagrams/index.js";
import {
  differingStyles,
  unitOf,
  type DiagramStyle,
  type DocumentationUnit,
} from "../workspace/index.js";
import { EnvironmentError, openFor, UsageError, writeJson, type Io } from "./io.js";
import { NO_END_MARKER, unreadText } from "./said.js";

/** What happened to one diagram, at lines of the page as written. */
interface DiagramResult {
  id: string | null;
  line: number;
  /** The file its problems' lines count in, relative to the unit folder: the page, or the adopted D2 file. */
  file: string;
  changed: boolean;
  /** False: it is left alone (`leftAloneWhy`). */
  validated: boolean;
  problems: { line: number; message: string }[];
  /** What D2 warns about; the diagram is valid all the same. */
  warnings: { line: number; message: string }[];
  /** The Diagram bridge written: its SVG (relative to the unit folder) and hash; null when none. */
  bridge: { svg: string; hash: string; changed: boolean } | null;
}

const PAGE_SUFFIX = /\.(?:md|adoc)$/u;
/** A bridge id becomes the file name `diagrams/<id>.svg`. */
const FILE_NAME = /^(?!\.+$)[^/\\\0]+$/u;

/** A page's D2 diagrams, or the one with `id`, and the unit that holds the page. */
interface PageDiagrams {
  /** The page's absolute path. */
  readonly file: string;
  readonly unit: DocumentationUnit;
  /** The page, relative to the unit folder. */
  readonly name: string;
  /** Every D2 diagram of the page, in order. */
  readonly all: readonly Diagram[];
  /** The diagrams asked for: all, or the one with `id`. */
  readonly diagrams: readonly Diagram[];
}

/** Find the page and its diagrams; a usage error when there is no such page or diagram. */
export async function pageDiagrams(
  options: { page: string; id?: string | undefined },
  io: Io,
): Promise<PageDiagrams> {
  const file = path.resolve(io.cwd, options.page);
  if (!PAGE_SUFFIX.test(file) || !(await stat(file).catch(() => null))?.isFile()) {
    throw new UsageError(`${options.page} is not a Markdown or AsciiDoc page`);
  }
  // Only the page's own diagrams are run through D2.js; the workspace runs none. The
  // style a Subsystem documentation reads from its System documentation comes from the
  // resolution order without the fetch, so the subcommand reaches no other repository.
  const workspace = await openFor(io);
  const unit = unitOf(workspace.units, file);
  if (unit === undefined) {
    throw new UsageError(`no documentation unit under ${io.cwd} holds ${options.page}`);
  }
  const name = path.relative(unit.folder, file).split(path.sep).join("/");
  if (unit.page(name) === null) throw new UsageError(`${options.page} is not a page of its unit`);
  const all = unit.diagrams.filter((d) => d.kind === "d2" && d.page === name);
  let diagrams = all;
  if (options.id !== undefined) {
    diagrams = all.filter((d) => d.id === options.id);
    if (diagrams.length === 0) throw new UsageError(`${name} has no diagram with id ${options.id}`);
  }
  return { file, unit, name, all, diagrams };
}

/**
 * A usage error saying why, when a unit has no effective style: its own style is not decided
 * (ADR 0029), or its system's is unread. `tree`, `d2` and `d2 preview` stop with it before
 * anything is written.
 */
export function assertStyleReadable(style: DiagramStyle): void {
  if (style.unread !== null) throw new UsageError(unreadText(style.unread));
}

/** Load D2.js; an environment error when it cannot load. */
export async function loadEngine(io: Io): Promise<D2> {
  try {
    return await (io.d2 ?? loadD2)();
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new EnvironmentError(`D2.js could not load: ${reason}`);
  }
}

/** The text report; `leftAlone` says why each diagram that was not validated was left alone. */
function asText(
  name: string,
  version: string,
  results: readonly DiagramResult[],
  leftAlone: ReadonlyMap<DiagramResult, string>,
): string {
  const lines = results.flatMap((result) => {
    let state = result.changed ? "updated" : "unchanged";
    const why = leftAlone.get(result);
    if (why !== undefined) state = `left alone, ${why}`;
    return [
      `${name}:${result.line}  ${result.id ?? "diagram"}  ${state}`,
      ...result.problems.map(({ line, message }) => `  ${result.file}:${line}  d2: ${message}`),
      ...result.warnings.map(
        ({ line, message }) => `  ${result.file}:${line}  d2 warning: ${message}`,
      ),
      ...(result.bridge === null
        ? []
        : [`  bridge: ${result.bridge.svg}  ${result.bridge.changed ? "updated" : "unchanged"}`]),
    ];
  });
  return `${[...lines, `D2 ${version}`].join("\n")}\n`;
}

/** Write `text` to `file` (and its folder) unless the file already holds it; whether it was written. */
async function writeIfChanged(file: string, text: string): Promise<boolean> {
  if ((await readFile(file, "utf8").catch(() => null)) === text) return false;
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, text);
  return true;
}

/** `d2`: refresh, format and validate a page's diagrams in place; 1 when one fails to validate. */
export async function d2(
  options: { page: string; id?: string | undefined; json: boolean },
  io: Io,
): Promise<number> {
  const { file, unit, name, diagrams } = await pageDiagrams(options, io);
  const style = unit.diagramStyle;
  assertStyleReadable(style);
  // The diagrams of a unit with the bridge on that sit between markers; their ids name files.
  const markers = new Map<Diagram, Bridge>();
  const bridged = unit.record.diagram_bridge ? unit.bridges : [];
  // A unit without an effective style stopped above (assertStyleReadable).
  const bridgeStyle = bridged.length === 0 ? null : decided(style.effective);
  for (const marker of bridged) {
    if (marker.diagram === null || !diagrams.includes(marker.diagram)) continue;
    if (!FILE_NAME.test(marker.id)) {
      throw new UsageError(`${name}:${marker.begin}: the bridge id ${marker.id} is no file name`);
    }
    markers.set(marker.diagram, marker);
  }

  const engine = await loadEngine(io);
  try {
    const text = await readFile(file, "utf8");
    const lines = textLines(text);
    const results: DiagramResult[] = [];
    const leftAlone = new Map<DiagramResult, string>();
    /** Each adopted D2 file readied, by its path: a file several macros name is readied once. */
    const adopted = new Map<string, Omit<DiagramResult, "line">>();
    let delta = 0;
    for (const diagram of diagrams) {
      const why = leftAloneWhy(diagram);
      if (why !== null) {
        const result: DiagramResult = {
          id: diagram.id,
          line: diagram.line + delta,
          file: diagram.source.file,
          changed: false,
          validated: false,
          problems: [],
          warnings: [],
          bridge: null,
        };
        results.push(result);
        leftAlone.set(result, why);
        continue;
      }
      if (diagram.source.adopted) {
        const done =
          adopted.get(diagram.source.file) ?? (await readyAdopted(engine, unit, diagram));
        adopted.set(diagram.source.file, { ...done, changed: false });
        results.push({ ...done, line: diagram.line + delta });
        continue;
      }
      const edit = await refreshDiagram(engine, diagram, style);
      const first = diagram.contentFirst + delta; // 1-based, in the page as written so far
      const old = Math.max(0, diagram.contentLast - diagram.contentFirst + 1);
      const current = lines.slice(first - 1, first - 1 + old);
      let changed = !sameLines(edit.content, current);
      let bridge: DiagramResult["bridge"] = null;
      const marker = markers.get(diagram);
      if (marker !== undefined && bridgeStyle !== null && edit.problems.length === 0) {
        const rendered = await renderBridge(engine, bridgeStyle, edit.source);
        const svg = `diagrams/${marker.id}.svg`;
        const svgChanged = await writeIfChanged(path.join(unit.folder, svg), rendered.svg);
        const at = marker.begin - 1 + delta; // the begin marker lies above the diagram
        const recorded = lines[at] ?? "";
        const updated = withBridgeHash(recorded, rendered.hash);
        lines[at] = updated;
        bridge = { svg, hash: rendered.hash, changed: svgChanged || updated !== recorded };
        changed ||= updated !== recorded;
      }
      results.push({
        id: diagram.id,
        line: diagram.line + delta,
        file: name,
        changed,
        validated: true,
        ...atLines(edit, first),
        bridge,
      });
      lines.splice(first - 1, old, ...edit.content);
      delta += edit.content.length - old;
    }
    if (results.some((result) => result.changed && result.file === name)) {
      await writeFile(file, linesAs(text, lines));
    }
    const exitCode = results.some((result) => result.problems.length > 0) ? 1 : 0;
    if (options.json) {
      writeJson(io, { page: name, d2: engine.version, diagrams: results, exit_code: exitCode });
    } else {
      io.stdout.write(asText(name, engine.version, results, leftAlone));
    }
    return exitCode;
  } finally {
    await engine.dispose();
  }
}

const sameLines = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((line, index) => line === b[index]);

/** What D2 said about a readied diagram, at lines of its file, whose content starts at `first`. */
function atLines(
  { problems, warnings }: Refreshed,
  first: number,
): Pick<DiagramResult, "problems" | "warnings"> {
  const fileLine = (line: number): number => first + line - 1;
  return {
    problems: problems.map(({ line, message }) => ({ line: fileLine(line ?? 1), message })),
    warnings: warnings.map((warning) => {
      const { line, message } = recounted(warning, fileLine);
      return { line: line ?? first, message };
    }),
  };
}

/**
 * Ready an adopted D2 file in place (conventions-and-diagrams.md section 5, Adopted D2
 * files): formatted, its style block written or refreshed, validated as published.
 */
async function readyAdopted(
  engine: D2,
  unit: DocumentationUnit,
  diagram: Diagram,
): Promise<Omit<DiagramResult, "line">> {
  // A file that units with differing effective styles reference cannot carry both: its block stays.
  const differ = differingStyles(unit, diagram.source.file) !== null;
  const style = differ ? { ...unit.diagramStyle, effective: null } : unit.diagramStyle;
  const edit = await refreshDiagram(engine, diagram, style);
  const target = path.join(unit.folder, diagram.source.file);
  const text = await readFile(target, "utf8");
  const changed = await writeIfChanged(target, linesAs(text, edit.content));
  return {
    id: diagram.id,
    file: diagram.source.file,
    changed,
    validated: true,
    ...atLines(edit, 1),
    bridge: null,
  };
}

/** The effective style of a unit that passed `assertStyleReadable`, which is always decided. */
function decided(effective: DiagramStyle["effective"]): NonNullable<DiagramStyle["effective"]> {
  if (effective === null)
    throw new Error("a unit that passed assertStyleReadable has no effective style");
  return effective;
}

/**
 * Why a diagram is left as it is, or null: it includes other files, or its style block has no
 * end marker, which no tool writes into (conventions-and-diagrams.md section 5, Who writes it).
 */
function leftAloneWhy(diagram: Diagram): string | null {
  if (hasOtherIncludes(diagram)) return "it includes other files";
  if (diagram.unterminated !== null) return NO_END_MARKER;
  return null;
}
