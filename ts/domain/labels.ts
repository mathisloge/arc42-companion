/**
 * Where a non-English unit writes a Label in English: a heading, a field name or a table
 * header cell on a chapter page whose text is the English text of a Label that the unit's
 * `labels:` (or its System documentation's) does not override.
 */
import type { DocumentationUnit, Page } from "../workspace/index.js";
import { perUnit } from "./memo.js";
import { labelForm, stripMarkup } from "./readers.js";

/** An English Label text a non-English unit has not recorded a Label for. */
export interface EnglishFallback {
  /** The text as written, without emphasis marks. */
  readonly text: string;
  /** The keys of the Labels that share the text. */
  readonly keys: readonly string[];
  readonly file: string;
  readonly line: number;
}

const NUMBER_PREFIX = /^\d+(?:\.\d+)*\.?\s+/u;
const ENGLISH = "en";

/** The line and text of every heading, header cell and field name of a page, by line. */
function positions(page: Page): { line: number; text: string }[] {
  return [
    ...page.headings.map(({ line, text }) => ({ line, text: text.replace(NUMBER_PREFIX, "") })),
    ...page.tables.flatMap(({ header }) =>
      header.cells.map(({ text }) => ({ line: header.cells[0]?.line ?? 0, text })),
    ),
    ...page.fieldNames.map(({ line, name }) => ({ line, text: name })),
  ].toSorted((a, b) => a.line - b.line);
}

/** Whether a unit is written in English: the primary subtag of its `language` is `en`. */
export function isEnglish(unit: DocumentationUnit): boolean {
  return unit.labels.language.split("-")[0]?.toLowerCase() === ENGLISH;
}

/**
 * Each English text once per unit, at its first occurrence in chapter-map order; none in
 * a unit whose language is English.
 */
export const englishFallbacks = perUnit((unit: DocumentationUnit): readonly EnglishFallback[] => {
  if (isEnglish(unit)) return [];
  const reported = new Set<string>();
  const visited = new Set<string>();
  const found: EnglishFallback[] = [];
  for (const { pageName: file } of unit.chapterTargets) {
    const page = unit.page(file);
    if (page === null || visited.has(file)) continue;
    visited.add(file);
    for (const { line, text } of positions(page)) {
      const word = stripMarkup(text);
      const form = labelForm(text);
      const keys = unit.labels.keysOf(form);
      if (keys.length === 0 || reported.has(form)) continue;
      if (keys.some((label) => unit.labels.overridden(label))) continue;
      reported.add(form);
      found.push({ text: word, keys, file, line });
    }
  }
  return found;
});
