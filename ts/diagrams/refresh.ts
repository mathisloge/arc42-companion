/**
 * Readying one D2 diagram after a skill wrote it: format the source, validate it with the
 * style expanded, and rebuild what sits around it. A Markdown fence gets its style block
 * from the style file (added when it has none); an AsciiDoc block keeps its style include.
 * The result is the new content of the fence or block; writing it is the caller's.
 */
import type { Format } from "../document/index.js";
import { expandStyle, sourceOf } from "./body.js";
import type { D2, D2Problem } from "./d2.js";
import { STYLE_BEGIN, STYLE_END, type Diagram } from "./extract.js";
import { textLines, type Style } from "./style.js";

/** A diagram readied: its new content and what D2 reported. */
export interface Refreshed {
  /** The lines between the fence or block delimiters. */
  readonly content: readonly string[];
  /** The content lines before the body: the style block, or the style include. */
  readonly bodyOffset: number;
  /** The diagram's source as the page will hold it, without the style: what a Diagram bridge hashes. */
  readonly source: string;
  /** D2's errors; each line counts from 1 in the body, or is null when it names no line. */
  readonly problems: readonly D2Problem[];
}

/**
 * The lines that open a D2 block before its body, as its page's format carries the style
 * (ADR 0006): the style pasted between its markers, or the include line given (none without
 * one). No head without a style: a Subsystem documentation's block in a pasted format.
 */
export function styleHead(
  format: Pick<Format, "styleCarrier">,
  style: Style | null,
  include: string | null,
): string[] {
  if (format.styleCarrier === "include") return include === null ? [] : [include];
  return style === null ? [] : [STYLE_BEGIN, ...style.lines, STYLE_END];
}

/** Format and validate a diagram's body, and rebuild its content around it. */
export async function refreshDiagram(d2: D2, diagram: Diagram, style: Style): Promise<Refreshed> {
  const result = await d2.format(sourceOf(diagram));
  const body =
    result.formatted === undefined
      ? diagram.body.map((line) => line.text)
      : textLines(result.formatted);
  let problems: readonly D2Problem[] = result.problems ?? [];
  if (result.formatted !== undefined) {
    // D2 counts lines in the expanded source; the problems belong to the body.
    const { text, styleLines } = expandStyle(body.map((line) => `${line}\n`).join(""), style);
    problems = (await d2.validate(text)).map(({ line, message }) => ({
      line: line === null || line <= styleLines ? null : line - styleLines,
      message,
    }));
  }
  const head = styleHead(diagram.format, style, diagram.styleInclude?.text ?? null);
  const source = body.map((line) => `${line}\n`).join("");
  return { content: [...head, ...body], bodyOffset: head.length, source, problems };
}
