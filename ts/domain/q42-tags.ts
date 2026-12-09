/**
 * The Q42 tags table of a System or Single-repo documentation's chapter 12: each own tag
 * and the Q42 tag it stands for. A table is read only when its header cells are exactly the
 * Labels of the form; a chapter 12 without it is not in plugin form or has no such table.
 */
import type { DocumentationUnit } from "../workspace/index.js";
import { formTables, TAGS_TABLE } from "./forms.js";
import { perUnit } from "./memo.js";
import { stripMarkup } from "./readers.js";

/** A row of the Q42 tags table. */
export interface OwnTag {
  readonly line: number;
  /** As written, for example `#betriebssicher`. */
  readonly own: string;
  /** The Q42 tag the own tag stands for, as written. */
  readonly q42: string;
}

/** The own tags of a unit's chapter 12. */
export interface OwnTags {
  /** The page holding chapter 12, relative to the unit folder. */
  readonly file: string;
  readonly rows: readonly OwnTag[];
}

/** The unit's chapter 12 Q42 tags table; null when the unit maps no chapter 12. */
export const ownTags = perUnit((unit: DocumentationUnit): OwnTags | null => {
  const located = unit.chapter("12");
  if (located === null) return null;
  const rows: OwnTag[] = [];
  const { page, section } = located;
  for (const { rows: written } of formTables(page, section, TAGS_TABLE, unit.labels)) {
    for (const row of written) {
      const own = stripMarkup(row.cell("own"));
      const q42 = stripMarkup(row.cell("q42"));
      if (own !== "" && q42 !== "") rows.push({ line: row.line, own, q42 });
    }
  }
  return { file: located.pageName, rows };
});
