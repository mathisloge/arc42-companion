import { readFile } from "node:fs/promises";

import { formatOf, FORMATS } from "./formats/index.js";
import { fieldNames, scanLines } from "./lines.js";
import { outlineOf } from "./outline.js";
import type { Page } from "./page.js";

export type * from "./page.js";
export { FORMATS, formatOf } from "./formats/index.js";
export { contains, sectionAt, type Section } from "./section.js";
export { isFieldBlock } from "./lines.js";
export { descriptionEntries } from "./descriptions.js";
export {
  afterInlineComment,
  firstLinkText,
  linkTarget,
  toCellEnd,
  isCodeSpan,
  isCommentLine,
  isMarkupLine,
  linksIn,
  linksOutward,
  listItemText,
  plainText,
  proseLineOf,
  replaceLinks,
  withAttributeValues,
  withoutAnchors,
  wordsOf,
} from "./inline.js";
export { chipsIn, presentationIn, withoutPresentation, withoutWrappers } from "./presentation.js";

/**
 * Read the page at `file`, in the format its suffix names; with `text`, read that text as
 * the page instead of the file (another version of it, such as git's index holds).
 */
export async function readPage(file: string, text?: string): Promise<Page> {
  const format = formatOf(file);
  if (format === null) {
    const suffixes = FORMATS.flatMap((known) => known.suffixes);
    throw new Error(`${file}: not a page (pages end in ${suffixes.join(" or ")})`);
  }
  // A byte order mark is not part of the first line; mdast offsets count without it.
  text = (text ?? (await readFile(file, "utf8"))).replace(/^﻿/u, "");
  const structure = await format.read(text);
  const lines = text.split(/\r\n|\r|\n/u);
  const { prose, markers, content, fields } = scanLines(lines, structure.regions, format.lines);
  const names = fieldNames(fields, structure.tables);
  const fieldLines = new Set(fields.map(({ line }) => line));
  const outline = outlineOf({ ...structure, format, lines, content, fieldLines });
  return { ...structure, format, lines, prose, markers, content, fieldNames: names, outline };
}
