/**
 * The raw-line scan of an AsciiDoc page: what Asciidoctor does not keep in its tree.
 *
 * Asciidoctor drops `//` comments and comment blocks, records no line for an anchor or the
 * end of a block, and keeps only the last id of a block. So the scan reads the page's own
 * lines: the regions (the delimited blocks that hold no prose, `----`, `....`, `++++`, a
 * fence and `////`, and the template's `ifdef::arc42help[]` blocks), and outside the
 * delimited blocks the anchors, comments and links.
 */
import type {
  Anchor,
  BlockMacro,
  Comment,
  CrossReference,
  Image,
  Include,
  PageLink,
  Region,
  StackedAnchors,
} from "../../page.js";
import { anchorsIn, anchorTextsIn, isBlockAnchorLine } from "./anchors.js";
import { crossReferencesIn, linksIn } from "./links.js";

/** A block attribute line without an id (`[.arc42-entry.arc42-adr]`): it does not part an anchor from its heading. */
const ATTRIBUTE_LINE = /^\s*\[[^[\]#][^\]]*\]\s*$/u;
const COMMENT = /^\s*\/\/(?!\/\/)\s?(.*)$/u;
const CODE_SPAN = /`[^`]*`/gu;
/** A block or inline image macro, `image::target[` or `image:target[`; the target is captured. */
const IMAGE = /\bimage::?([^[\s]+)\[/gu;
/** A block macro on a line of its own, `name::target[attributes]`. */
const BLOCK_MACRO = /^([A-Za-z][\w-]*)::(\S*?)\[(.*)\]$/u;
/** Line directives that look like block macros but are none, and the image macro, read apart. */
const NO_BLOCK_MACRO = new Set(["include", "ifdef", "ifndef", "ifeval", "endif", "image"]);
/** An include directive on a line of its own; the target is captured. */
const INCLUDE = /^include::(\S+)\[([^\]]*)\]$/u;
/** Include attributes that take only part of a file. */
const PARTIAL_INCLUDE = /(?:^|,)\s*(?:tags?|lines)\s*=/u;
/** A preprocessor conditional that opens a block (`ifdef::name[]`), and its end. */
const CONDITIONAL_START = /^(?:ifdef|ifndef|ifeval)::[^[]*\[\s*\]$/u;
const CONDITIONAL_END = /^endif::/u;
/** Text Asciidoctor shows as written: inline passthroughs and escaped cross references. */
const NOT_A_REFERENCE =
  /\+\+\+.*?\+\+\+|\+\+.*?\+\+|(?<![\w+])\+[^+\s][^+]*?\+(?![\w+])|pass:[a-z,]*\[[^\]]*\]|\\<<[^>]*>>|\\xref:\S+?\[[^\]]*\]/gu;
/** A block title line, `.Title`, which belongs to the block below it as its anchors do. */
const BLOCK_TITLE = /^\.[^.\s]/u;
/** An include inside a one-line conditional, `ifdef::name[include::file.adoc[]]`. */
const CONDITIONAL_INCLUDE = /^(?:ifdef|ifndef|ifeval)::[^[]*\[include::(\S+?)\[[^\]]*\]\]$/u;
/** The delimiters of the blocks that hold no prose, each with the kind of its region. */
const DELIMITERS: ReadonlyMap<string, Region["kind"]> = new Map([
  ["----", "code"],
  ["....", "code"],
  ["```", "code"],
  ["++++", "code"],
  ["////", "comment"],
]);
const HELP = /^ifdef::arc42help\[\]$/u;
/** An attribute entry, `:name: value`, `:name!:` or `:!name:`. */
const ATTRIBUTE_ENTRY = /^:(!)?(\w[\w-]*)(!)?:(?:[ \t]+(.*?))?[ \t]*$/u;
/** A block attribute or anchor line, which may stand above the page title. */
const ATTRIBUTE_OR_ANCHOR = /^\[.*\]$/u;
/** The page title, `= Title`. */
const DOCUMENT_TITLE = /^=[ \t]+\S/u;
const HELP_END = "endif::";

export interface LineScan {
  anchors: Anchor[];
  comments: Comment[];
  /** The block anchors above each heading line, with their lines, keyed by the heading's line. */
  blockAnchors: Map<number, Anchor[]>;
  /** The block anchors stacked above a block that is no heading, where there are several. */
  stackedAnchors: StackedAnchors[];
  /** The links of the prose lines: not in a delimited block, a comment line or a code span. */
  links: PageLink[];
  /** The cross references without a page part of the prose lines, read as the links are. */
  crossReferences: CrossReference[];
  /** The include directives outside the delimited blocks. */
  includes: Include[];
  /** The images of the prose lines, read as the links are. */
  images: Image[];
  /** The block macros outside delimited blocks and comments. */
  blockMacros: BlockMacro[];
}

/** The target of an include directive on a line of its own; null for any other line. */
export function includeTarget(text: string): string | null {
  return INCLUDE.exec(text.trim())?.[1] ?? null;
}

/** Whether an include directive takes only part of its file (`tag=`, `tags=`, `lines=`). */
function includesPart(text: string): boolean {
  return PARTIAL_INCLUDE.test(INCLUDE.exec(text.trim())?.[2] ?? "");
}

/**
 * The attribute entries of a page's header, by name (null where an entry unsets it): the
 * entries above the page title, over blank and comment lines, and those in the lines right
 * below it, up to the first blank line. A page without a title has the entries at its top.
 */
export function headerAttributes(lines: readonly string[]): Map<string, string | null> {
  const found = new Map<string, string | null>();
  let titled = false;
  for (const text of lines) {
    const stripped = text.trim();
    const entry = ATTRIBUTE_ENTRY.exec(stripped);
    if (entry !== null) {
      const [, unsetBefore, name = "", unsetAfter, value] = entry;
      const unset = unsetBefore !== undefined || unsetAfter !== undefined;
      found.set(name, unset ? null : (value ?? ""));
    } else if (stripped === "") {
      if (titled) break;
    } else if (DOCUMENT_TITLE.test(stripped)) {
      if (titled) break;
      titled = true;
    } else if (!titled && !COMMENT.test(text) && !ATTRIBUTE_OR_ANCHOR.test(stripped)) break;
  }
  return found;
}

/** The block macro a line holds, other than an include, a conditional or an image; null when none. */
function blockMacroOf(text: string, line: number): BlockMacro | null {
  const match = BLOCK_MACRO.exec(text.trim());
  const name = match?.[1];
  if (match === null || name === undefined || NO_BLOCK_MACRO.has(name)) return null;
  return { name, target: match[2] ?? "", attributes: match[3] ?? "", line };
}

/** The block macros of the lines that `isRead` takes, comment lines aside. */
function blockMacrosOf(lines: readonly string[], isRead: (line: number) => boolean): BlockMacro[] {
  return lines.flatMap((text, index) => {
    const line = index + 1;
    if (!isRead(line) || text.trim().startsWith("//")) return [];
    return blockMacroOf(text, line) ?? [];
  });
}

/**
 * The block macros of a page's text, read without Asciidoctor (`Format.blockMacros`): one in a
 * literal paragraph, which only Asciidoctor finds, is among them.
 */
export function blockMacrosIn(text: string): BlockMacro[] {
  const lines = text.split(/\r\n|\r|\n/u);
  const skipped = linesOf(regionsOf(lines));
  return blockMacrosOf(lines, (line) => !skipped.has(line));
}

/** The lines of the regions no anchor, comment, link or macro is read in. */
const linesOf = (regions: readonly Region[]): Set<number> =>
  new Set(
    regions
      .filter(({ kind }) => kind !== "help")
      .flatMap(({ start, end }) => Array.from({ length: end - start + 1 }, (_, i) => start + i)),
  );

/** The delimited blocks that hold no prose, delimiters included; one left open runs to the end. */
function blockRegions(lines: readonly string[]): Region[] {
  const found: Region[] = [];
  let open: { delimiter: string; kind: Region["kind"]; start: number } | null = null;
  for (const [index, text] of lines.entries()) {
    const stripped = text.trim();
    if (open === null) {
      const kind = DELIMITERS.get(stripped);
      if (kind !== undefined) open = { delimiter: stripped, kind, start: index + 1 };
    } else if (stripped === open.delimiter) {
      found.push({ kind: open.kind, start: open.start, end: index + 1 });
      open = null;
    }
  }
  if (open !== null) found.push({ kind: open.kind, start: open.start, end: lines.length });
  return found;
}

/** The template's `ifdef::arc42help[]` blocks, to their `endif::` line. */
function helpRegions(lines: readonly string[]): Region[] {
  const found: Region[] = [];
  let start: number | null = null;
  for (const [index, text] of lines.entries()) {
    const stripped = text.trim();
    if (start === null && HELP.test(stripped)) start = index + 1;
    if (start !== null && stripped.startsWith(HELP_END)) {
      found.push({ kind: "help", start, end: index + 1 });
      start = null;
    }
  }
  if (start !== null) found.push({ kind: "help", start, end: lines.length });
  return found;
}

/** The regions of a page: its delimited blocks that hold no prose and its help blocks. */
export function regionsOf(lines: readonly string[]): Region[] {
  return [...blockRegions(lines), ...helpRegions(lines)].toSorted((a, b) => a.start - b.start);
}

/**
 * Scan the lines of a page; `headings` are the lines Asciidoctor found headings on, and
 * `regions` the page's (`regionsOf`): no anchor, comment or link is read in a delimited block.
 */
export function scanLines(
  lines: readonly string[],
  headings: ReadonlySet<number>,
  regions: readonly Region[],
  literal: ReadonlySet<number> = new Set(),
): LineScan {
  const skipped = linesOf(regions);
  const scan: LineScan = {
    anchors: [],
    comments: [],
    blockAnchors: new Map(),
    stackedAnchors: [],
    links: [],
    crossReferences: [],
    includes: [],
    images: [],
    blockMacros: blockMacrosOf(lines, (line) => !skipped.has(line) && !literal.has(line)),
  };
  let pending: Anchor[] = [];
  // Open preprocessor conditionals.
  let conditionals = 0;
  lines.forEach((text, index) => {
    const line = index + 1;
    if (CONDITIONAL_START.test(text.trim())) conditionals += 1;
    else if (CONDITIONAL_END.test(text.trim())) conditionals = Math.max(0, conditionals - 1);
    const guarded = CONDITIONAL_INCLUDE.exec(text.trim())?.[1];
    if (guarded !== undefined && !skipped.has(line)) {
      scan.includes.push({ line, target: guarded, resolvable: false });
    }
    if (skipped.has(line) || literal.has(line)) {
      // A block anchor belongs to the next block: an anchor above a delimited block is its own.
      if (pending.length > 1) scan.stackedAnchors.push({ line, anchors: pending });
      pending = [];
      return;
    }
    const comment = COMMENT.exec(text);
    if (comment !== null) scan.comments.push({ text: (comment[1] ?? "").trim(), line });
    if (!text.trim().startsWith("//")) {
      const prose = text.replace(CODE_SPAN, "");
      for (const { target } of linksIn(prose)) scan.links.push({ target, line });
      for (const found of crossReferencesIn(prose.replace(NOT_A_REFERENCE, ""))) {
        scan.crossReferences.push({ ...found, line });
      }
      const include = includeTarget(text);
      if (include !== null) {
        const resolvable = !include.includes("{") && !includesPart(text) && conditionals === 0;
        scan.includes.push({ line, target: include, resolvable });
      }
      for (const match of prose.matchAll(IMAGE)) {
        scan.images.push({ target: match[1] ?? "", line });
      }
    }
    const texts = anchorTextsIn(text);
    const found = anchorsIn(text).map((id): Anchor => {
      const reftext = texts.get(id);
      return reftext === undefined ? { id, line } : { id, line, reftext };
    });
    scan.anchors.push(...found);
    if (headings.has(line)) {
      if (pending.length > 0) scan.blockAnchors.set(line, pending);
      pending = [];
    } else if (isBlockAnchorLine(text)) {
      pending.push(...found);
    } else if (
      text.trim() !== "" &&
      !ATTRIBUTE_LINE.test(text) &&
      !text.trim().startsWith("//") &&
      !BLOCK_TITLE.test(text)
    ) {
      if (pending.length > 1) scan.stackedAnchors.push({ line, anchors: pending });
      pending = [];
    }
  });
  return scan;
}
