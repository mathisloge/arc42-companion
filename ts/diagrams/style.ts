/**
 * The diagram style of a unit: the text of its `diagram-style.d2` and the classes it
 * defines (conventions-and-diagrams.md section 3).
 */
import { parse, walk } from "./syntax.js";

const COPY_HEADER = "# Copy of ";
const COPY_HEADER_END = "# Do not edit here";

/** A style file read: its text, where it came from and the classes it defines. */
export interface Style {
  readonly text: string;
  /** The path relative to the unit folder; null for the default style. */
  readonly file: string | null;
  readonly lines: readonly string[];
  /** Every class the style defines, with the line of its definition. */
  readonly classes: ReadonlyMap<string, number>;
  /** How findings call this style. */
  readonly described: string;
}

/** A text as lines, a final newline ending a line. */
export function textLines(text: string): string[] {
  const lines = text.split(/\r\n|\r|\n/u);
  if (lines.at(-1) === "") lines.pop();
  return lines;
}

/**
 * Lines written back as the text `original` was: its line ending (CRLF when it holds one),
 * and a final newline only when it ended with one. `d2` and `tree --write` write pages and
 * adopted D2 files through it.
 */
export function linesAs(original: string, lines: readonly string[]): string {
  const newline = original.includes("\r\n") ? "\r\n" : "\n";
  return lines.join(newline) + (original.endsWith("\n") ? newline : "");
}

/** The lines without the blank ones at the end. */
export function withoutTrailingBlanks(lines: readonly string[]): readonly string[] {
  let end = lines.length;
  while (end > 0 && (lines[end - 1] ?? "").trim() === "") end -= 1;
  return lines.slice(0, end);
}

/** The style with this text, read from `file` (null: the default style). */
export function styleOf(text: string, file: string | null): Style {
  const classes = new Map<string, number>();
  for (const [path, statement] of walk(parse(text))) {
    const name = path[1];
    if (path[0] === "classes" && name !== undefined && !classes.has(name)) {
      classes.set(name, statement.line);
    }
  }
  return {
    text,
    file,
    // Blank lines at the end are no part of the style: a block that leaves them out equals it.
    lines: withoutTrailingBlanks(textLines(text)),
    classes,
    described: file === null ? "the default style" : `the style file ${file}`,
  };
}

/** Remove the source header of a copy, `# Copy of <url>` to `# Do not edit here`. */
export function stripCopyHeader(lines: readonly string[]): readonly string[] {
  if (!lines[0]?.startsWith(COPY_HEADER)) return lines;
  const end = lines.findIndex((line) => line.startsWith(COPY_HEADER_END));
  return end < 0 ? lines : lines.slice(end + 1);
}

/** The default style of the Diagram guide (conventions-and-diagrams.md section 3). */
export const DEFAULT_STYLE_TEXT = `vars: {
  d2-config: {
    layout-engine: tala
    theme: 0
    dark-theme: 200
    theme-overrides: {N1: "#172033"; N2: "#475569"; N3: "#94a3b8"; N4: "#cbd5e1"; N5: "#e2e8f0"; N6: "#f1f5f9"; N7: "#ffffff"; B1: "#51617a"; B2: "#51617a"; B3: "#dbe4f0"; B4: "#eaf0f8"; B5: "#f3f6fb"; B6: "#ffffff"; AA2: "#51617a"; AA4: "#dbe4f0"; AA5: "#eaf0f8"; AB4: "#dbe4f0"; AB5: "#eaf0f8"}
    dark-theme-overrides: {N1: "#e8edf5"; N2: "#b3bfd0"; N3: "#64748b"; N4: "#475569"; N5: "#334155"; N6: "#1b2536"; N7: "#0d1422"; B1: "#8fa1ba"; B2: "#8fa1ba"; B3: "#2a3850"; B4: "#141e30"; B5: "#1a263b"; B6: "#223049"; AA2: "#8fa1ba"; AA4: "#2a3850"; AA5: "#1a263b"; AB4: "#2a3850"; AB5: "#1a263b"}
  }
}
classes: {
  subject: {shape: rectangle; style: {fill: "#0f766e"; stroke: "#0d9488"; font-color: "#ffffff"; stroke-width: 3; border-radius: 10}}
  block: {shape: rectangle; style: {border-radius: 10}}
  external: {shape: rectangle; style: {fill: transparent; stroke-dash: 4; border-radius: 10}}
  actor: {shape: person; label.near: outside-top-center; style: {fill: "#5b6b82"; stroke: "#8291a8"}}
  boundary: {shape: rectangle; style: {stroke: "#0d9488"; stroke-width: 1.5; stroke-dash: 2; border-radius: 14; font-size: 20}}
  node: {shape: rectangle; style: {3d: true; border-radius: 0}}
  flow: {style: {stroke-width: 1.5}}
  key: {style: {stroke: "#0d9488"; stroke-width: 3; bold: true}}
}
`;
