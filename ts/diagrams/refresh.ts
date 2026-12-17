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
import { openingLines, STYLE_BEGIN, STYLE_END, type Diagram } from "./extract.js";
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
  /** How many lines open the body as an adopted file's opening comment lines (`openingLines`). */
  readonly opening: number;
}

/** How a diagram carries its style now. */
export function carriedBy(diagram: Diagram): StyleCarried {
  return {
    carrier: diagram.styleCarrier,
    adopted: diagram.source.adopted,
    kept: diagram.styleBlock?.lines ?? null,
    include: diagram.styleInclude?.text ?? null,
    opening: openingLines(diagram),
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

/** Format and validate a diagram's body as published, and rebuild its content around it. */
export async function refreshDiagram(
  d2: D2,
  diagram: Diagram,
  unit: WrittenStyle,
): Promise<Refreshed> {
  const carried = carriedBy(diagram);
  // An adopted file's opening comment lines stay as written: only the diagram below is formatted.
  const lines = diagram.body.map((line) => line.text);
  const opening = lines.slice(0, carried.opening);
  const result = await d2.format(sourceText(lines.slice(carried.opening)));
  const body =
    result.formatted === undefined ? lines : [...opening, ...textLines(result.formatted)];
  const content = styledContent(carried, body, unit);
  const source = sourceText(body);
  let problems: readonly D2Problem[] = result.problems ?? [];
  if (result.formatted !== undefined) {
    // D2 counts lines in the published source; the problems belong to the body.
    const { text, styleLines } = expandStyle(source, content.style);
    problems = (await d2.validate(text)).map(({ line, message }) => ({
      line: line === null || line <= styleLines ? null : line - styleLines,
      message,
    }));
  }
  return { ...content, source, problems };
}
