/**
 * The Markdown format (`.md`): its reader, how the line scan reads one of its lines, the
 * strings the tool writes into its pages, and its capabilities (`Format` in
 * `page.ts`).
 */
import { leadingLabel, markupIn } from "../../lines.js";
import type { FieldName, Format, PresentationMark, TextLink } from "../../page.js";
import { ParserUnavailable } from "../../parser-unavailable.js";
import { anchorsIn } from "./anchors.js";

const COMMENT = /<!--.*?-->/gu;
const ANCHOR_LINE = /^\s*<a\s[^>]*(?:\/>|>\s*<\/a>)\s*$/u;
const ANCHOR_TAG = /<a\s[^>]*>\s*<\/a>/gu;
const HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/u;
const MARKER = /^\s*<!--\s*arc42:not-yet-written\s*-->\s*$/u;
const CODE_SPAN = /`[^`]*`/gu;
/** A list item, ordered or not: group 1 is its text. */
const LIST_ITEM = /^\s*(?:[-*+]|\d+[.)])\s+(.*)$/u;
/** A thematic break, `---`, `***` or `___`. */
const THEMATIC_BREAK = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/u;
/** An HTML tag in prose (`<details>`, `</summary>`), which reads as nothing. */
const HTML_TAG = /<\/?[A-Za-z][^<>]*>/gu;
/** The marks of a block quote before a line's text. */
const QUOTE = /^\s*(?:>\s?)+/u;
const CLASS = /<[a-z][\w-]*\s[^>]*\bclass\s*=\s*["']([^"']*)["'][^>]*>/giu;
const SPAN = /^<span\b/iu;
const ATTRIBUTE_LIST = /\{:?([^{}\n]*)\}/gu;
const ATTRIBUTE_CLASS = /(?:^|\s)\.([A-Za-z_][\w-]*)/gu;
const ARC42_CLASS = /(?:^|[\s[{(])\.(arc42-[\w-]+)/gu;
/** An inline link `[text](target)` or `[text](<target> "title")`, not an image. */
const LINK = /(?<!!)\[([^\]]*)\]\(\s*(?:<([^>]*)>|([^)\s]*))(?:\s+"[^"]*")?\s*\)/gu;
/**
 * The page-only markup a line of chat text must not hold (AC-CHAT-01): heading attributes
 * `{#id}`, an `<a id>` anchor and a reference-link definition. Chat renders GFM, so inline
 * links and table rows are not markup by themselves.
 */
const PAGE_MARKUP = [
  /\{#[^{}\s]+[^{}]*\}/gu,
  /<a\s[^>]*\b(?:id|name)\s*=[^>]*>/giu,
  /^ {0,3}\[[^\]]+\]:\s*\S.*$/gu,
];

/** The links in a text, in the order written: its inline links, as the reader keeps them. */
function links(text: string): TextLink[] {
  return [...text.matchAll(LINK)].map((match) => {
    const [whole, label, angled, plain] = match;
    return {
      target: angled ?? plain ?? "",
      label: (label ?? "").trim(),
      start: match.index,
      end: match.index + whole.length,
    };
  });
}

function isContent(text: string): boolean {
  const bare = text.replace(COMMENT, "");
  return bare.trim() !== "" && !ANCHOR_LINE.test(bare) && !HEADING.test(bare);
}

function fieldName(text: string): Omit<FieldName, "line"> | null {
  const stripped = text.replace(COMMENT, "").trim();
  if (stripped.startsWith("|")) return null;
  return leadingLabel(stripped);
}

/**
 * The class markup a Markdown page must not hold (ADR 0025): a `<span class>`, an attribute
 * list with a class (`{: .x}`, `{.x}`) or an `arc42-` class anywhere. Code spans hold none.
 */
function presentationMarks(text: string, line: number): PresentationMark[] {
  const prose = text.replace(CODE_SPAN, "");
  const roles: string[] = [];
  let marked = false;
  for (const match of prose.matchAll(CLASS)) {
    const classes = (match[1] ?? "").split(/\s+/u).filter((name) => name !== "");
    if (SPAN.test(match[0]) || classes.some((name) => name.startsWith("arc42-"))) {
      marked = true;
      roles.push(...classes);
    }
  }
  for (const match of prose.matchAll(ATTRIBUTE_LIST)) {
    const classes = [...(match[1] ?? "").matchAll(ATTRIBUTE_CLASS)].map((m) => m[1] ?? "");
    if (classes.length > 0) {
      marked = true;
      roles.push(...classes);
    }
  }
  for (const match of prose.matchAll(ARC42_CLASS)) {
    marked = true;
    roles.push(match[1] ?? "");
  }
  return marked ? [{ line, roles: [...new Set(roles)] }] : [];
}

/** The reader, loaded with the first page: its parser is a native binary, one per platform. */
const reader = () =>
  import("./reader.js").catch((error: unknown) => {
    const why = error instanceof Error ? error.message : String(error);
    throw new ParserUnavailable(`the Markdown parser could not load on this platform: ${why}`);
  });

export const markdown: Format = {
  name: "markdown",
  suffixes: [".md"],
  read: async (text) => (await reader()).readMarkdown(text),
  comment: (text) => `<!-- ${text} -->`,
  // The fence names no id: a Markdown diagram's id is its bridge marker's.
  diagramBlock: (kind, _id, lines) => [`\`\`\`${kind}`, ...lines, "```"],
  include: () => null,
  link: (target, text) => `[${text}](${target})`,
  styleCarrier: "pasted",
  blockMacros: null,
  presentationRoles: false,
  sectionId: () => null,
  lines: {
    isMarker: (text) => MARKER.test(text),
    isContent,
    fieldName,
    withoutAnchors: (text) => text.replace(ANCHOR_TAG, ""),
    anchors: (text) => anchorsIn(text).map(({ id }) => id),
    links,
    presentationMarks,
    withAttributes: (text) => text,
    proseLine: (text) => {
      if (THEMATIC_BREAK.test(text)) return { text: "", opens: true };
      const item = LIST_ITEM.exec(text);
      if (item !== null) return { text: item[1] ?? "", opens: true };
      return { text: text.replace(QUOTE, "").replace(HTML_TAG, " ").trim(), opens: false };
    },
    markup: (text) => markupIn(text, CODE_SPAN, PAGE_MARKUP),
  },
};
