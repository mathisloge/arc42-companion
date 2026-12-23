/**
 * Writing diagrams back into the file that holds them, a page or an adopted D2 file. An edit
 * takes the lines as the file was read, however many lines earlier edits added or took away,
 * and gives the text back with the line ending and the final newline the file had. `d2` and
 * `tree --write` change a file only through it; writing the text to disk is theirs.
 */
import type { Diagram } from "./extract.js";
import { linesAs, textLines } from "./style.js";

const same = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((line, index) => line === b[index]);

/**
 * One file's text, edited. Every line number is one of the file as it was read, from 1, and
 * each place is edited once. Lines inserted above a line take its number.
 */
export class SourceEdit {
  readonly #original: string;
  readonly #lines: string[];
  /** Each edit so far that moved the lines after it: where it began, and by how many lines. */
  readonly #moves: { readonly from: number; readonly by: number }[] = [];

  constructor(text: string) {
    this.#original = text;
    this.#lines = textLines(text);
  }

  /** Where the line is in the text as it is now; a diagram's first line stays its first. */
  lineNow(line: number): number {
    return this.#moves.reduce((now, { from, by }) => (from < line ? now + by : now), line);
  }

  /**
   * Put `content` in place of what the diagram holds: between its delimiters, or in an adopted
   * D2 file all the file holds now, which another path to it may have changed since the diagram
   * was read. Whether that changed a line. A style block with no end marker is
   * never written into (conventions-and-diagrams.md section 5, Who writes it): a caller says so
   * to its user first, and here it is an error.
   */
  put(diagram: Diagram, content: readonly string[]): boolean {
    if (diagram.unterminated !== null) {
      throw new Error(`${diagram.source.file}:${diagram.unterminated}: an open style block`);
    }
    if (diagram.source.adopted) return this.#splice(1, this.#lines.length, content);
    const { contentFirst: first, contentLast: last } = diagram;
    return this.#splice(first, Math.max(0, last - first + 1), content);
  }

  /** Rewrite one line; whether that changed it. */
  rewrite(line: number, rewritten: (text: string) => string): boolean {
    return this.#splice(line, 1, [rewritten(this.lineAt(line) ?? "")]);
  }

  /** Insert lines above `line`. */
  insertAbove(line: number, lines: readonly string[]): void {
    this.#splice(line, 0, lines);
  }

  /** The line as it is now; null when the file has none. */
  lineAt(line: number): string | null {
    return this.#lines[this.lineNow(line) - 1] ?? null;
  }

  /** The text as it is now. */
  text(): string {
    return linesAs(this.#original, this.#lines);
  }

  #splice(line: number, count: number, lines: readonly string[]): boolean {
    const old = this.#lines.splice(this.lineNow(line) - 1, count, ...lines);
    if (lines.length !== count) this.#moves.push({ from: line, by: lines.length - count });
    return !same(old, lines);
  }
}
