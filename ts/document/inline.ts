/**
 * Inline markup of both formats, for readers of a page's text: links and cross references,
 * anchor markup, inline code, single-line comments, list items and the lines that are
 * markup rather than prose. The domain reads a cell, a field value or a prose line through
 * these, so no Markdown or AsciiDoc syntax is written outside `document`.
 */
import { formatOf } from "./formats/index.js";
import type { Format, TextLink } from "./page.js";

const MD_LINK = /\[([^\]]*)\]\(([^)]*)\)/gu;
const ADOC_XREF = /<<([^,>]+)(?:,([^>]*))?>>/gu;
const ADOC_MACRO = /(?:xref|link):([^\s[]*)\[([^\]]*)\]/gu;
const URL_MACRO = /(https?:\/\/[^\s[]+)\[([^\]]*)\]/gu;
const ANCHOR_MARKUP = /<a\s[^>]*>\s*<\/a>|\[\[[^\]]*\]\]/gu;
const FIRST_LINK_TEXT = [
  /\[([^\]]*)\]\([^)]*\)/u, // Markdown link
  /(?:xref|link):[^\s[]*\[([^\]]*)\]/u, // AsciiDoc macros
  /<<[^,>]*,([^>]*)>>/u, // AsciiDoc cross reference with text
];
const INLINE_CODE = /`[^`]*`|\+[^+\s][^+]*\+/gu;
const CODE_SPAN = /^(?:`[^`]+`|\+[^+\s][^+]*\+)$/u;
const LINK_TARGET =
  /\]\([^)]*\)|<a\s[^>]*>|https?:\/\/\S+|(?<![\p{L}\p{N}_])[\p{L}\p{N}_]+:[^\s[]*\[/gu;
const SINGLE_LINE_COMMENT = /^\s*(?:<!--.*-->|\/\/(?!\/).*)\s*$/u;
const OUTWARD_LINK = /https?:\/\/|\]\(\.\.\/|xref:(?:\.\.\/|[\p{L}\p{N}_-]+:[\p{L}\p{N}_-]*:)/u;
const COMMENT_END = "-->";
const CELL_SEPARATOR = "|";
const LIST_ITEM = /^\s*[-*+]\s+(.*)$/u;
/** Starts of a trimmed line that is a table row, an anchor tag, a comment or a heading. */
const MARKUP_STARTS = ["|", "<a ", "<!--", "//", "#", "="];
const ATTRIBUTE_LINE = /^\[[^\]]*\]$/u; // `[cols="1,2"]`, `[horizontal]`

/** A link in a text: its target and its text (empty when it has none). */
export interface InlineLink {
  readonly target: string;
  readonly label: string;
  /** A Markdown link, an AsciiDoc `<<target,text>>`, an `xref:` or `link:` macro, or a URL with text. */
  readonly form: "markdown" | "xref" | "macro" | "url";
}

/**
 * The text with anchor markup dropped and each link replaced by what `replace` returns for
 * it: Markdown links first, then AsciiDoc cross references, macros and URLs with text.
 */
export function replaceLinks(text: string, replace: (link: InlineLink) => string): string {
  return text
    .replace(ANCHOR_MARKUP, "")
    .replace(MD_LINK, (_match, label: string, target: string) =>
      replace({ target, label, form: "markdown" }),
    )
    .replace(ADOC_XREF, (_match, target: string, label: string | undefined) =>
      replace({ target, label: label ?? "", form: "xref" }),
    )
    .replace(ADOC_MACRO, (_match, target: string, label: string) =>
      replace({ target, label, form: "macro" }),
    )
    .replace(URL_MACRO, (_match, target: string, label: string) =>
      replace({ target, label, form: "url" }),
    );
}

/** A link target read: the page it names and the anchor it names, both as written. */
export interface LinkTarget {
  /** The page part, before any `#`; empty when the link names an anchor of its own page. */
  readonly page: string;
  /** The anchor part, after the `#`; null when the target names none. */
  readonly anchor: string | null;
}

/**
 * A link target split into page and anchor. `form` is the link's form when known: an AsciiDoc
 * `<<id>>` cross reference (`xref`) without `#` names an anchor of its own page, unless it
 * names a page file (`other.adoc`).
 */
export function linkTarget(target: string, form?: InlineLink["form"]): LinkTarget {
  const hash = target.indexOf("#");
  if (hash >= 0) return { page: target.slice(0, hash), anchor: target.slice(hash + 1) || null };
  if (form === "xref" && formatOf(target) === null) return { page: "", anchor: target || null };
  return { page: target, anchor: null };
}

/**
 * The text after the end of a comment that closes on the line (Markdown `-->`); null when no
 * comment closes there. AsciiDoc has no inline comment.
 */
export function afterInlineComment(line: string): string | null {
  const end = line.indexOf(COMMENT_END);
  return end < 0 ? null : line.slice(end + COMMENT_END.length);
}

/** A text up to the end of the table cell it starts in: before the next cell separator. */
export function toCellEnd(text: string): string {
  const end = text.indexOf(CELL_SEPARATOR);
  return end < 0 ? text : text.slice(0, end);
}

/** A text as read: links become their text (a cross reference without text its target), anchors are dropped. */
export function plainText(text: string): string {
  return replaceLinks(text, ({ target, label, form }) =>
    form === "xref" && label === "" ? target : label,
  ).trim();
}

/** The text of the first link in a text, or null when it holds none. */
export function firstLinkText(text: string): string | null {
  for (const pattern of FIRST_LINK_TEXT) {
    const match = pattern.exec(text);
    if (match !== null) return match[1] ?? "";
  }
  return null;
}

/**
 * The links in a text of a page in `format` (a cell, a field value), in the order written:
 * each target read as the page's `links` hold it (an AsciiDoc `<<id>>` gives `#id`).
 */
export function linksIn(text: string, format: Format): TextLink[] {
  return format.lines.links(text);
}

/** The ids of the explicit anchors in a text of a page in `format`, in the order written. */
export function anchorsIn(text: string, format: Format): string[] {
  return format.lines.anchors(text);
}

/** A prose line without its line markup, and whether it opens a paragraph of its own. */
export function proseLineOf(
  text: string,
  format: Format,
): { readonly text: string; readonly opens: boolean } {
  return format.lines.proseLine(text);
}

/** A text with its attribute references replaced by their values, as its page renders it. */
export function withAttributeValues(
  text: string,
  format: Format,
  value: (name: string) => string | null,
): string {
  return format.lines.withAttributes(text, value);
}

/** A text without the anchor markup of its page's format. */
export function withoutAnchors(text: string, format: Format): string {
  return format.lines.withoutAnchors(text);
}

/** A prose line with inline code and link targets blanked out, so only its words are left. */
export function wordsOf(text: string): string {
  return text.replace(INLINE_CODE, " ").replace(LINK_TARGET, " ");
}

/** Whether a text is nothing but one inline code span. */
export function isCodeSpan(text: string): boolean {
  return CODE_SPAN.test(text.trim());
}

/** Whether a line is nothing but a comment. */
export function isCommentLine(text: string): boolean {
  return SINGLE_LINE_COMMENT.test(text);
}

/** Whether a text holds a link out of its unit: a URL, a relative link upwards, or a cross-component xref. */
export function linksOutward(text: string): boolean {
  return OUTWARD_LINK.test(text);
}

/** The text of a list item line (`- …`, `* …`, `+ …`), or null when the line is none. */
export function listItemText(text: string): string | null {
  const match = LIST_ITEM.exec(text);
  return match === null ? null : (match[1] ?? "");
}

/** Whether a trimmed line is markup and not prose: a table row, anchor tag, comment, heading or attribute line. */
export function isMarkupLine(trimmed: string): boolean {
  return MARKUP_STARTS.some((start) => trimmed.startsWith(start)) || ATTRIBUTE_LINE.test(trimmed);
}
