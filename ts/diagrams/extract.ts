/**
 * The diagrams of a page: D2 fences and blocks, and the other kinds CR-STY-07 lists.
 *
 * The page's Format has read the blocks, images and comments; this module decides which of
 * them are diagrams and of which kind, and reads no page syntax. A Markdown fence
 * (```` ```d2 ````) and an AsciiDoc block (`[d2,<id>]`) are read into the same `Diagram`.
 * For D2 the body is the source as the author wrote it: without the pasted style block
 * (Markdown, and an adopted D2 file, which carries its style as a fence does) and without the
 * include of the style file (AsciiDoc). The image of a Diagram
 * bridge, which sits between `arc42:d2` markers, is not an image diagram. The markers
 * themselves are read as `Bridge`s (conventions-and-diagrams.md section 6).
 */

import type {
  BlockMacro,
  Comment,
  Format,
  Include,
  Page,
  PageLine,
  SourceBlock,
} from "../document/index.js";
import { krokiType } from "./kroki.js";
import { textLines } from "./style.js";

export const STYLE_FILE = "diagram-style.d2";
export const STYLE_BEGIN = "# arc42:style begin";
export const STYLE_END = "# arc42:style end";

/**
 * What a diagram is: D2, another type Kroki renders (PlantUML, Structurizr, …), an image, or
 * a `d2::` macro whose file cannot be resolved; each with what a message names for it.
 */
type DiagramOf =
  | { readonly kind: "d2" }
  | {
      readonly kind: "other";
      /** The Kroki type's name, `PlantUML`. */
      readonly type: string;
    }
  | {
      readonly kind: "image";
      /** The image's path as written. */
      readonly target: string;
    }
  | {
      readonly kind: "unresolved";
      /** The macro's target as written, `partial$payment.d2`. */
      readonly target: string;
      /** Why it cannot be resolved. */
      readonly reason: string;
    };

/** The style a Markdown fence or an adopted D2 file carries between its `arc42:style` markers. */
export interface StyleBlock {
  /** Line of the begin marker, in the diagram's source file. */
  readonly begin: number;
  /** Line of the end marker. */
  readonly end: number;
  readonly lines: readonly string[];
}

/** The include of the style file in an AsciiDoc D2 block: its line and its target. */
export interface StyleInclude extends PageLine {
  readonly target: string;
}

/**
 * Where a diagram's text comes from: the file its body lines are counted in, and where a
 * finding about that text as a whole sits.
 */
export interface DiagramSource {
  /** The file, relative to the unit folder: the diagram's own page for an inline block. */
  readonly file: string;
  /** The first line: the diagram's first line on its page, or 1 in an adopted file. */
  readonly line: number;
  /** The last line. */
  readonly end: number;
  /**
   * Whether the text comes from an adopted D2 file, one a `d2::` macro names: the tools
   * edit such a file in place and never move it inline.
   */
  readonly adopted: boolean;
  /**
   * Where a line of the D2 text sits: `line` counts in `file`. Every finding about the D2 text
   * is located through it, one about the whole diagram at `at(line)`, its first line.
   */
  at(line: number): { readonly file: string; readonly line: number };
}

/** The parts every diagram has; the D2-only ones are empty for another kind. */
interface DiagramParts {
  /** The page, as a path relative to the unit folder. */
  readonly page: string;
  readonly format: Format;
  /** The first line: the fence, or the attribute line. */
  readonly line: number;
  /** The last line. */
  readonly end: number;
  /** AsciiDoc `[d2,<id>]`, or the Markdown bridge marker's id. */
  readonly id: string | null;
  /** Where its text comes from; the body's line numbers count in `source.file`. */
  readonly source: DiagramSource;
  /** D2 only: the source without the style. */
  readonly body: readonly PageLine[];
  /**
   * D2 only: how it carries its style (ADR 0006, ADR 0007): pasted between `arc42:style`
   * markers (a Markdown fence, an adopted D2 file whatever the page's format) or by an
   * include of the style file (an AsciiDoc block).
   */
  readonly styleCarrier: Format["styleCarrier"];
  /** D2 with a pasted carrier only. */
  readonly styleBlock: StyleBlock | null;
  /**
   * D2 with a pasted carrier only: the line of a `# arc42:style begin` with no
   * `# arc42:style end` after it, in the source file; null when there is none. Such a marker
   * opens no block, so the body is the source as written, no tool writes into the diagram
   * (conventions-and-diagrams.md section 5, Who writes it), and CR-STY-09 reports it.
   */
  readonly unterminated: number | null;
  /** AsciiDoc D2 only: the include of the style file. */
  readonly styleInclude: StyleInclude | null;
  /** D2 only: every include among its lines, the style include too. */
  readonly includes: readonly Include[];
  /** D2 only: the first line inside the fence or block; of a `d2::` macro, in its file. */
  readonly contentFirst: number;
  /** D2 only: the last line inside; before the first when empty. */
  readonly contentLast: number;
}

/** A diagram on a page; its `kind` says which fields name it. */
export type Diagram = DiagramParts & DiagramOf;

/** The Diagram bridge of one diagram: its `arc42:d2` markers and the D2 diagram between them. */
export interface Bridge {
  /** The page, as a path relative to the unit folder. */
  readonly page: string;
  /** The `id=` of the begin marker; it names the SVG, `diagrams/<id>.svg`. */
  readonly id: string;
  /** The `src=` hash of the begin marker, lower case; null when it has none. */
  readonly hash: string | null;
  /** Line of the begin marker, in the diagram's source file. */
  readonly begin: number;
  /** Line of the end marker; null when there is none. */
  readonly end: number | null;
  /** The first inline D2 diagram between the markers (a `d2::` macro's file is none); null when there is none. */
  readonly diagram: Diagram | null;
}

const BRIDGE_BEGIN = /^arc42:d2 begin\s+id=(\S+)/u;
const BRIDGE_END = /^arc42:d2 end\b/u;
const BRIDGE_HASH = /\bsrc=([0-9A-Za-z]+)/u;
const IMAGE_FILE = /\.(png|svg|jpe?g|gif|webp)(?:[?#].*)?$/iu;
const D2_FILE = /\.d2$/u;

/** Whether a file is a D2 source file, by its name. */
export const isD2File = (file: string): boolean => D2_FILE.test(file);

/** The source of a diagram whose D2 text runs over `line` to `end` of `file`. */
function sourceIn(file: string, line: number, end: number, adopted: boolean): DiagramSource {
  return { file, line, end, adopted, at: (at) => ({ file, line: at }) };
}

/** The file a `d2::` macro names, as the load phase read it, or why it could not. */
export type DiagramFile =
  /** `file` relative to the unit folder, POSIX. */
  { readonly file: string; readonly text: string } | { readonly reason: string };

/** A `d2::` macro of a page and the file it names: what the D2 rules read for it. */
export interface DiagramSourceFile {
  /** The page, relative to the unit folder. */
  readonly page: string;
  readonly line: number;
  /** The target as written (`partial$quality-tree.d2`). */
  readonly target: string;
  readonly read: DiagramFile;
}

/** The `d2::` macros among a page's block macros: the load phase resolves and reads their files. */
export function d2Macros(page: {
  readonly blockMacros: readonly BlockMacro[];
}): { line: number; target: string }[] {
  return page.blockMacros
    .filter(({ name }) => name.toLowerCase() === "d2")
    .map(({ line, target }) => ({ line, target }));
}

/**
 * Whether the target of a D2 include (`partial$diagram-style.d2`, `../diagram-style.d2`) on
 * `page`, the page's path relative to the unit folder, is the unit's style file.
 */
export type IsStyleTarget = (target: string, page: string) => boolean;

/** The includes of a diagram that name a D2 file, the style include first. */
export function d2Includes(diagram: Diagram): Include[] {
  const style = diagram.styleInclude;
  const others = diagram.includes.filter(({ line }) => line !== style?.number);
  const first: Include[] =
    style === null ? [] : [{ line: style.number, target: style.target, resolvable: true }];
  return [...first, ...others].filter(({ target }) => isD2File(target));
}

/**
 * A Diagram bridge's markers: its begin marker and the line that closes it, its end marker,
 * the next begin marker, or none.
 */
interface Span {
  readonly id: string;
  readonly hash: string | null;
  /** The begin marker's line. */
  readonly begin: number;
  /** The end marker's line; null when none closes it. */
  readonly end: number | null;
  /** The first line after the bridge. */
  readonly until: number;
}

/**
 * The bridges of a page's `arc42:d2` markers, in line order: a begin marker runs to its end
 * marker; a new begin marker closes it without one; an end marker with no bridge open is
 * ignored.
 */
function spansOf(comments: readonly Comment[]): Span[] {
  const spans: Span[] = [];
  let open: Omit<Span, "end" | "until"> | null = null;
  for (const { text, line } of comments) {
    const begin = BRIDGE_BEGIN.exec(text);
    const end = begin === null && BRIDGE_END.test(text);
    if (begin === null && !end) continue;
    if (open !== null) spans.push({ ...open, end: end ? line : null, until: line });
    open =
      begin === null
        ? null
        : {
            id: begin[1] ?? "",
            hash: BRIDGE_HASH.exec(text)?.[1]?.toLowerCase() ?? null,
            begin: line,
          };
  }
  if (open !== null) spans.push({ ...open, end: null, until: Number.POSITIVE_INFINITY });
  return spans;
}

const within = (span: Span, line: number): boolean => span.begin < line && line < span.until;

/** D2 text that carries its style pasted: the style block taken out of its body. */
function pastedFields(
  content: readonly PageLine[],
): Pick<Diagram, "body" | "styleBlock" | "unterminated" | "styleInclude" | "styleCarrier"> {
  const fields = { styleInclude: null, styleCarrier: "pasted" } as const;
  const unstyled = { body: content, styleBlock: null, ...fields };
  const begin = content.findIndex((line) => line.text.trim() === STYLE_BEGIN);
  const opening = content[begin];
  if (opening === undefined) return { ...unstyled, unterminated: null };
  const end = content.findIndex((line, i) => i > begin && line.text.trim() === STYLE_END);
  const closing = content[end];
  // A begin marker with no end after it opens no block: the source is read as written.
  if (closing === undefined) return { ...unstyled, unterminated: opening.number };
  const styleBlock: StyleBlock = {
    begin: opening.number,
    end: closing.number,
    lines: content.slice(begin + 1, end).map((line) => line.text),
  };
  const body = [...content.slice(0, begin), ...content.slice(end + 1)];
  return { body, styleBlock, unterminated: null, ...fields };
}

/**
 * How many of an adopted D2 file's lines, from its first, are its opening comment lines (an
 * `arc42:ignore` among them): the lines before its first line that is neither blank nor a `#`
 * comment, or before `# arc42:style begin`, whichever comes first. The style block follows
 * them, `tree --write` keeps them, and CR-QS-06 leaves them out.
 */
export function openingLines(lines: readonly string[]): number {
  const first = lines.findIndex((line) => {
    const trimmed = line.trim();
    return trimmed === STYLE_BEGIN || (trimmed !== "" && !trimmed.startsWith("#"));
  });
  return first < 0 ? lines.length : first;
}

const texts = (lines: readonly PageLine[]): string[] => lines.map(({ text }) => text);

/** A D2 diagram's lines as written: its body with its style block in place. */
function writtenLines({ body, styleBlock }: Pick<Diagram, "body" | "styleBlock">): string[] {
  if (styleBlock === null) return texts(body);
  return [
    ...texts(body.filter(({ number }) => number < styleBlock.begin)),
    STYLE_BEGIN,
    ...styleBlock.lines,
    STYLE_END,
    ...texts(body.filter(({ number }) => number > styleBlock.end)),
  ];
}

/** How many lines of a diagram's body open it as an adopted file's opening comment lines; 0 for any other diagram. */
export function openingOf(diagram: Pick<Diagram, "body" | "styleBlock" | "source">): number {
  return diagram.source.adopted ? openingLines(writtenLines(diagram)) : 0;
}

/** A D2 source block read: its style taken out of its body. */
function d2Fields(
  block: SourceBlock,
  format: Format,
  isStyle: (target: string) => boolean,
): Pick<
  Diagram,
  "body" | "styleBlock" | "unterminated" | "styleInclude" | "styleCarrier" | "includes"
> {
  const content = block.content;
  if (format.styleCarrier === "pasted") {
    return { ...pastedFields(content), includes: block.includes };
  }
  const include = block.includes.find(({ target }) => isD2File(target) && isStyle(target));
  const styleLine = content.find(({ number }) => number === include?.line);
  return {
    body: content.filter((line) => line !== styleLine),
    styleBlock: null,
    unterminated: null,
    styleCarrier: "include",
    styleInclude:
      include === undefined || styleLine === undefined
        ? null
        : { ...styleLine, target: include.target },
    includes: block.includes,
  };
}

/**
 * Every diagram of a page and every Diagram bridge around them, in order; `name` is the
 * page's path relative to the unit folder. The first D2 include whose target `isStyle`
 * accepts is a D2 block's style include; every other line stays in its body. `files` are the
 * unit's `d2::` macros with their files: a macro's D2 diagram has its file as its source.
 */
export function extractDiagrams(
  name: string,
  page: Page,
  isStyle: IsStyleTarget,
  files: readonly DiagramSourceFile[],
): { diagrams: Diagram[]; bridges: Bridge[] } {
  const spans = spansOf(page.comments);
  const diagram = (
    of: DiagramOf,
    line: number,
    end: number,
    rest: Partial<DiagramParts> = {},
  ): Diagram => ({
    page: name,
    format: page.format,
    line,
    end,
    id: null,
    source: sourceIn(name, line, end, false),
    body: [],
    styleCarrier: page.format.styleCarrier,
    styleBlock: null,
    unterminated: null,
    styleInclude: null,
    includes: [],
    contentFirst: 0,
    contentLast: -1,
    ...rest,
    ...of,
  });
  const blocks = page.sourceBlocks.flatMap((block): Diagram[] => {
    const type = krokiType(block.blockStyle);
    if (type === null) return [];
    if (block.blockStyle !== "d2") {
      return [diagram({ kind: "other", type }, block.start, block.end)];
    }
    const contentFirst = block.content[0]?.number ?? block.line + 1;
    return [
      diagram({ kind: "d2" }, block.start, block.end, {
        id: block.id,
        ...d2Fields(block, page.format, (target) => isStyle(target, name)),
        contentFirst,
        contentLast: block.content.at(-1)?.number ?? contentFirst - 1,
      }),
    ];
  });
  const images = page.images
    .filter(({ target, line }) => IMAGE_FILE.test(target) && !spans.some((s) => within(s, line)))
    .map(({ target, line }) => diagram({ kind: "image", target }, line, line));
  const macros = page.blockMacros.flatMap(({ name: macro, target, line }): Diagram[] => {
    const type = krokiType(macro);
    if (type === null) return [];
    if (macro.toLowerCase() !== "d2") return [diagram({ kind: "other", type }, line, line)];
    const read = files.find((file) => file.page === name && file.line === line)?.read ?? {
      reason: "not read",
    };
    if ("reason" in read) {
      return [diagram({ kind: "unresolved", target, reason: read.reason }, line, line)];
    }
    // Kroki receives the file as it is, so it carries its style as a Markdown fence does.
    const content = textLines(read.text).map((text, index) => ({ number: index + 1, text }));
    const pasted = pastedFields(content);
    return [
      diagram({ kind: "d2" }, line, line, {
        source: sourceIn(read.file, 1, Math.max(content.length, 1), true),
        ...pasted,
        contentFirst: 1,
        contentLast: content.length,
      }),
    ];
  });
  const diagrams = [...blocks, ...macros, ...images].toSorted((a, b) => a.line - b.line);
  const bridges = spans.map((span): Bridge => ({
    page: name,
    id: span.id,
    hash: span.hash,
    begin: span.begin,
    end: span.end,
    // A `d2::` macro is never inside a Diagram bridge: its file is no diagram of the bridge.
    diagram:
      diagrams.find((d) => d.kind === "d2" && !d.source.adopted && within(span, d.line)) ?? null,
  }));
  return { diagrams, bridges };
}
