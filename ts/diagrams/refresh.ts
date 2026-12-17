/**
 * Readying one D2 diagram after a skill or `tree` wrote it: format the source, rebuild the
 * style it carries, and validate it as published. A Markdown fence gets its style block from
 * the unit's effective style (added when it has none); an adopted D2 file gets or refreshes
 * one after the comment lines that open it, when it uses a class of that style it does not
 * define itself (conventions-and-diagrams.md section 5, Adopted D2 files); an AsciiDoc block
 * keeps its style include. While the effective style is not decided, a style block stays as
 * written. The result is the new content of the fence, block or file; writing it is the
 * caller's.
 */
import { borrowedClasses, expandStyle, sourceText } from "./body.js";
import type { D2, D2Problem } from "./d2.js";
import {
  openingLines,
  openingOf,
  STYLE_BEGIN,
  STYLE_END,
  writtenLines,
  type Diagram,
} from "./extract.js";
import { styleSeen, type Carried } from "./published.js";
import { textLines, type Style } from "./style.js";
import { parse } from "./syntax.js";

/** What a diagram's style is rebuilt from: the unit's style file and its effective style, null while not decided. */
export interface WrittenStyle {
  readonly style: Style | null;
  readonly effective: Style | null;
}

/** A diagram's content around its body, and what of the style it carries. */
interface Shaped extends Omit<Content, "style"> {
  readonly carried: Carried;
}

/** A diagram's content around its body: what goes between the delimiters, or into the file. */
export interface Content {
  readonly content: readonly string[];
  /** The line of `content`, from 1, that holds the body's line `line`. */
  contentLine(line: number): number;
  /** The text of the style the content carries, as its published form sees it; null for none. */
  readonly style: string | null;
}

/**
 * The content of a D2 diagram whose style is pasted between `arc42:style` markers, around
 * its body. `kept` is the style block it carries now, kept as written while the effective
 * style is not decided, refreshed after.
 */
function pastedContent(
  body: readonly string[],
  kept: readonly string[] | null,
  {
    effective,
    adopted,
    opening,
  }: { readonly effective: Style | null; readonly adopted: boolean; readonly opening: number },
): Shaped {
  let block = kept;
  if (effective !== null) {
    const wanted =
      !adopted || kept !== null || borrowedClasses(parse(sourceText(body)), effective).length > 0;
    block = wanted ? effective.lines : null;
  }
  const head = block === null ? [] : [STYLE_BEGIN, ...block, STYLE_END];
  // An adopted file's block follows the comment lines that open it (an `arc42:ignore` among them).
  return {
    content: [...body.slice(0, opening), ...head, ...body.slice(opening)],
    contentLine: (line) => (line <= opening ? line : line + head.length),
    carried: { block, include: false },
  };
}

/** How a D2 diagram carries its style, as it will be written. */
export interface StyleCarried {
  readonly carrier: Diagram["styleCarrier"];
  /** Whether it is an adopted D2 file. */
  readonly adopted: boolean;
  /** A pasted carrier's style block as it is now; null for none. */
  readonly kept: readonly string[] | null;
  /** An include carrier's include line of the style file; null for none. */
  readonly include: string | null;
  /** How many lines open the body as an adopted file's opening comment lines (`openingOf`). */
  readonly opening: number;
}

/** How a diagram carries its style now. */
export function carriedBy(diagram: Diagram): StyleCarried {
  return {
    carrier: diagram.styleCarrier,
    adopted: diagram.source.adopted,
    kept: diagram.styleBlock?.lines ?? null,
    include: diagram.styleInclude?.text ?? null,
    opening: openingOf(diagram),
  };
}

/**
 * The content of a D2 diagram around its body, as it carries its style (ADR 0006): pasted
 * (`pastedContent`), or after its include line, through which the AsciiDoc block's published
 * form reads the unit's style file.
 */
export function styledContent(
  carried: StyleCarried,
  body: readonly string[],
  unit: WrittenStyle,
): Content {
  const { carrier, adopted, kept, include, opening } = carried;
  let shaped: Shaped;
  if (carrier === "pasted") {
    shaped = pastedContent(body, kept, { effective: unit.effective, adopted, opening });
  } else {
    const head = include === null ? [] : [include];
    shaped = {
      content: [...head, ...body],
      contentLine: (line) => line + head.length,
      carried: { block: null, include: include !== null },
    };
  }
  // A system style that cannot be read stops `d2` before anything is written.
  const seen = styleSeen(shaped.carried, { style: unit.style, unread: null });
  return { ...shaped, style: typeof seen === "string" ? seen : null };
}

/** A diagram readied: its new content and what D2 reported. */
export interface Refreshed extends Content {
  /** The diagram's source as the page will hold it, without the style: what a Diagram bridge hashes. */
  readonly source: string;
  /** D2's errors; each line counts from 1 in the body, or is null when it names no line. */
  readonly problems: readonly D2Problem[];
}

/**
 * Formatted lines taken apart: the body without the style block, and, for an adopted file,
 * its opening comment lines counted where the block still stands.
 */
function apart(lines: readonly string[], adopted: boolean): { body: string[]; opening: number } {
  if (!adopted) return { body: [...lines], opening: 0 };
  const begin = lines.findIndex((line) => line.trim() === STYLE_BEGIN);
  const end = lines.findIndex((line, i) => i > begin && line.trim() === STYLE_END);
  const body =
    begin < 0 || end < 0 ? [...lines] : [...lines.slice(0, begin), ...lines.slice(end + 1)];
  return { body, opening: openingLines(lines) };
}

/** The body line (from 1) that a line of the diagram's text as written is; null for a style block line. */
function bodyLineOf(diagram: Diagram, adopted: boolean, line: number): number | null {
  const block = diagram.styleBlock;
  if (!adopted || block === null) return line;
  const before = diagram.body.filter(({ number }) => number < block.begin).length;
  const length = block.lines.length + 2;
  if (line <= before) return line;
  return line <= before + length ? null : line - length;
}

/** Format and validate a diagram's body as published, and rebuild its content around it. */
export async function refreshDiagram(
  d2: D2,
  diagram: Diagram,
  unit: WrittenStyle,
): Promise<Refreshed> {
  const carried = carriedBy(diagram);
  // An adopted file is formatted whole, as it stands, its style block in place: D2 counts its
  // lines as the file holds them, and its opening comment lines are formatted too.
  const written = carried.adopted ? writtenLines(diagram) : diagram.body.map(({ text }) => text);
  const result = await d2.format(sourceText(written));
  const formatted =
    result.formatted === undefined ? null : apart(textLines(result.formatted), carried.adopted);
  const body = formatted?.body ?? diagram.body.map(({ text }) => text);
  const opening = formatted?.opening ?? carried.opening;
  const content = styledContent({ ...carried, opening }, body, unit);
  const source = sourceText(body);
  // D2 could not format it: its lines count in the text as written, which holds the block.
  let problems: readonly D2Problem[] = (result.problems ?? []).map(({ line, message }) => ({
    line: line === null ? null : bodyLineOf(diagram, carried.adopted, line),
    message,
  }));
  if (formatted !== null) {
    // D2 counts lines in the published source; the problems belong to the body.
    const { text, styleLines } = expandStyle(source, content.style);
    problems = (await d2.validate(text)).map(({ line, message }) => ({
      line: line === null || line <= styleLines ? null : line - styleLines,
      message,
    }));
  }
  return { ...content, source, problems };
}
