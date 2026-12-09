/**
 * The AsciiDoc anchor forms, as Asciidoctor reads them: the one definition the reader, the
 * line scan and the line helpers of the adapter share.
 *
 * - Inline: `[[id]]`, `[[id,text]]`, and the macro `anchor:id[]` or `anchor:id[text]`.
 * - Block: a line holding only `[[id]]` or `[[id,text]]`, or a block attribute line with an
 *   id, after the block style when it has one (`[#id]`, `[#id.role]`, `[horizontal#id.role]`).
 */

/** The characters of a word: letters, digits and the underscore. */
export const WORD = String.raw`\p{L}\p{N}_`;
/** An id: a letter, `_` or `:` first. */
const ID = String.raw`[\p{L}_:][${WORD}:.-]*`;
/** The id of a block attribute line ends at a role (`.`) or an option (`%`). */
const ATTRIBUTE_ID = String.raw`[\p{L}_:][${WORD}:-]*`;
/** The block style a block attribute line may name before its id (`horizontal`). */
const STYLE = String.raw`(?:[\p{L}_][${WORD}-]*)?`;
/** Role and option shorthands a block attribute line may write before its id (`[.arc42-entry#e2]`). */
const SHORTHANDS = String.raw`(?:[.%][^#.%\],\s]+)*`;
/** An inline anchor; the id is the first or the second group. */
const INLINE = String.raw`\[\[(${ID})(?:,([^\]]*))?\]\]|anchor:(${ID})\[([^\]]*)\]`;

const INLINE_ANCHOR = new RegExp(INLINE, "gu");
const BLOCK_ATTRIBUTE_ID = new RegExp(String.raw`^\[${STYLE}${SHORTHANDS}#(${ATTRIBUTE_ID})`, "u");
const BLOCK_ANCHOR_LINE = new RegExp(
  String.raw`^\s*(?:\[\[${ID}(?:,[^\]]*)?\]\]|\[${STYLE}${SHORTHANDS}#${ATTRIBUTE_ID}[^\]]*\])\s*$`,
  "u",
);
/** The inline anchors at the start of a title, with the space after each. */
const LEADING = new RegExp(String.raw`^(?:(?:${INLINE})\s*)+`, "u");

const WHOLE_ID = new RegExp(`^${ID}$`, "u");

/** Whether a text is an id as an anchor writes it. */
export function isId(text: string): boolean {
  return WHOLE_ID.test(text);
}

/** The ids of the inline anchors in a text, in order. */
function inlineIds(text: string): string[] {
  return [...text.matchAll(INLINE_ANCHOR)].map((match) => match[1] ?? match[3] ?? "");
}

/** The explicit anchors written in a line: its inline anchors and a block attribute line's id. */
export function anchorsIn(text: string): string[] {
  const block = BLOCK_ATTRIBUTE_ID.exec(text)?.[1];
  return [...(block === undefined ? [] : [block]), ...inlineIds(text)];
}

/** Whether a line holds only a block anchor, which names the block below it. */
export function isBlockAnchorLine(text: string): boolean {
  return BLOCK_ANCHOR_LINE.test(text);
}

/**
 * The inline anchors at the start of a title, the heading's aliases, and the title without
 * them. An inline anchor further on in the title is no alias of the heading.
 */
export function leadingAnchors(title: string): { ids: string[]; text: string } {
  const leading = LEADING.exec(title)?.[0] ?? "";
  return { ids: inlineIds(leading), text: title.slice(leading.length) };
}

/** A text without its inline anchors. */
export function withoutInlineAnchors(text: string): string {
  return text.replace(INLINE_ANCHOR, "");
}

/** The reference texts the inline anchors of a line give their ids (`[[term-pod,Pod]]`). */
export function anchorTextsIn(text: string): Map<string, string> {
  const texts = new Map<string, string>();
  for (const match of text.matchAll(INLINE_ANCHOR)) {
    const id = match[1] ?? match[3];
    const reftext = (match[2] ?? match[4] ?? "").trim();
    if (id !== undefined && reftext !== "") texts.set(id, reftext);
  }
  return texts;
}
