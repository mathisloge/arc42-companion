/**
 * Readying one D2 diagram after a skill or `tree` wrote it: format the source, rebuild the
 * style it carries, and validate it as published. A Markdown fence gets its style block from
 * the unit's effective style (added when it has none); an adopted D2 file gets or refreshes
 * one after the comment lines that open it, when it uses a class of that style it does not
 * define itself (conventions-and-diagrams.md section 5, Adopted D2 files); an AsciiDoc block
 * keeps its style include, and gets one when it uses a class of the style file and includes
 * no `.d2` file (ADR 0029). While the effective style is not decided, a style block stays as
 * written. A diagram whose source a script generates gets its style here too
 * (`generatedContent`). The result is the new content of the fence, block or file; `SourceEdit`
 * (`edit.ts`) puts it there.
 */
import { borrowedClasses, expandStyle, sourceText, statementsOf } from "./body.js";
import { recounted, type D2, type D2Problem } from "./d2.js";
import {
  d2Includes,
  openingLines,
  openingOf,
  STYLE_BEGIN,
  STYLE_END,
  type Diagram,
} from "./extract.js";
import { styleSeen, type Carried } from "./published.js";
import { textLines, type Style } from "./style.js";
import { parse } from "./syntax.js";

/** What a diagram's style is rebuilt from: the unit's style file and its effective style, null while not decided. */
export interface WrittenStyle {
  readonly style: Style | null;
  readonly effective: Style | null;
  /** The line that brings the style file into an AsciiDoc D2 block on `page`; null when the unit has no style. */
  includeLine(page: string): string | null;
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
interface StyleCarried {
  readonly carrier: Diagram["styleCarrier"];
  /** Whether it is an adopted D2 file. */
  readonly adopted: boolean;
  /** A pasted carrier's style block as it is now; null for none. */
  readonly kept: readonly string[] | null;
  /** An include carrier's include line of the style file; null for none. */
  readonly include: string | null;
  /**
   * How many lines open the body as an adopted file's opening comment lines: as written
   * (`openingOf`); `refreshDiagram` counts them again on the formatted lines.
   */
  readonly opening: number;
}

/**
 * How an inline AsciiDoc block is to carry its style: its include as written, or, for a block
 * written before the unit had a style file, the style file's include when it uses a class of
 * the style file that it does not define and includes no `.d2` file. An include that exists
 * is never changed (ADR 0029).
 */
function withStyleInclude(
  carried: StyleCarried,
  diagram: Diagram,
  unit: WrittenStyle,
): StyleCarried {
  if (carried.carrier !== "include" || carried.include !== null || unit.style === null) {
    return carried;
  }
  if (d2Includes(diagram).length > 0) return carried;
  if (borrowedClasses(statementsOf(diagram), unit.style).length === 0) return carried;
  return { ...carried, include: unit.includeLine(diagram.page) };
}

/** How a diagram carries its style now. */
function carriedBy(diagram: Diagram): StyleCarried {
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
function styledContent(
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

/** Where a generated diagram goes. */
export interface GeneratedPlace {
  /** The page, relative to the unit folder. */
  readonly page: string;
  /** How a new block of the page's format carries its style; a diagram there knows its own. */
  readonly styleCarrier: Diagram["styleCarrier"];
  /** The diagram there now; null when the page gets a new block. */
  readonly diagram: Diagram | null;
}

/**
 * The content of a diagram whose D2 `source` a script generates, for a unit whose style is
 * decided. It is regenerated whole: an AsciiDoc block gets the include of the unit's style file
 * in place of any other, which `refreshDiagram` never changes (ADR 0029), and of an adopted D2
 * file only the comment lines that open it survive (conventions-and-diagrams.md section 5,
 * Adopted D2 files), with a style block when the source uses a class of the style.
 */
export function generatedContent(
  source: readonly string[],
  { page, styleCarrier, diagram }: GeneratedPlace,
  unit: WrittenStyle,
): readonly string[] {
  const opening = diagram === null ? 0 : openingOf(diagram);
  const carried: StyleCarried = {
    carrier: diagram?.styleCarrier ?? styleCarrier,
    adopted: diagram?.source.adopted ?? false,
    kept: null,
    include: unit.includeLine(page),
    opening,
  };
  const kept = diagram?.body.slice(0, opening).map(({ text }) => text) ?? [];
  return styledContent(carried, [...kept, ...source], unit).content;
}

/** A diagram readied: its new content and what D2 reported. */
export interface Refreshed extends Content {
  /** The diagram's source as the page will hold it, without the style: what a Diagram bridge hashes. */
  readonly source: string;
  /** D2's errors; each line counts from 1 in `content`, or is null when it names no line. */
  readonly problems: readonly D2Problem[];
  /**
   * D2's warnings, their lines counted likewise. One about the style is left out: it is the
   * style file's, whatever diagram carries it.
   */
  readonly warnings: readonly D2Problem[];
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

/** The lines (from 1) of the style block's markers in a content; 0 for none. */
function blockLines(content: readonly string[], adopted: boolean): { begin: number; end: number } {
  if (!adopted) return { begin: 0, end: 0 };
  const begin = content.indexOf(STYLE_BEGIN) + 1;
  const end = begin === 0 ? 0 : content.indexOf(STYLE_END, begin) + 1;
  return { begin, end };
}

/** Format and validate a diagram's body as published, and rebuild its content around it. */
export async function refreshDiagram(
  d2: D2,
  diagram: Diagram,
  unit: WrittenStyle,
): Promise<Refreshed> {
  const carried = withStyleInclude(carriedBy(diagram), diagram, unit);
  const unformatted = diagram.body.map(({ text }) => text);
  // The content as it will be written, its style block already the one written: D2 never
  // sees a block that is about to be replaced.
  const planned = styledContent(carried, unformatted, unit);
  // An adopted file is formatted whole, its block in place, so D2 counts its lines as the file
  // will hold them and formats its opening comment lines too; a fence formats its body.
  const result = await d2.format(sourceText(carried.adopted ? planned.content : unformatted));
  if (result.formatted === undefined) {
    const { begin, end } = blockLines(planned.content, carried.adopted);
    const problems = result.problems.map(({ line, message }) => {
      if (line === null || !carried.adopted) {
        return { line: line === null ? null : planned.contentLine(line), message };
      }
      // A problem inside the style block sits at its begin marker.
      return { line: line >= begin && line <= end ? begin : line, message };
    });
    return { ...planned, source: sourceText(unformatted), problems, warnings: [] };
  }
  const { body, opening } = apart(textLines(result.formatted), carried.adopted);
  const content = styledContent({ ...carried, opening }, body, unit);
  const source = sourceText(body);
  // D2 counts lines in the published source; the problems belong to the body.
  const { text, styleLines } = expandStyle(source, content.style);
  const contentLine = (line: number): number | null =>
    line <= styleLines ? null : content.contentLine(line - styleLines);
  const report = await d2.validate(text);
  const problems = report.problems.map(({ line, message }) => ({
    line: line === null ? null : contentLine(line),
    message,
  }));
  const warnings = report.warnings
    .filter(({ line }) => line === null || line > styleLines)
    .map((warning) => recounted(warning, contentLine));
  return { ...content, source, problems, warnings };
}
