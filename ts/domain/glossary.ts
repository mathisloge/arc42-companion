/**
 * Chapter 12 Glossary of a unit: the terms of its term tables, read from either format
 * (documentation-structure.md, Chapter 12 term). A term table is one whose first two header
 * cells are the Term and Definition Labels; its Avoid column is found by its Label anywhere
 * after them, and other columns (translations, arc42 Tip 12-4) are kept and not read. So the
 * Q42 tags table of the same chapter is no glossary. Column headers are Labels of the unit.
 * Terms and avoided words are compared without case, emphasis marks, anchor markup and
 * repeated spaces; an Avoid word that differs from its own row's term only in case is marked
 * as a casing variant.
 */
import { rowLine } from "../document/index.js";
import type { DocumentationUnit } from "../workspace/index.js";
import { chapterReader, undecided } from "./chapters.js";
import { formTables, TERM_TABLE } from "./forms.js";
import type { LineRange } from "./readers.js";
import { systemOf } from "./system.js";
import { compared, termKey } from "./text.js";

/** A word as written in a Term or Avoid cell, and the form two words are compared in. */
export interface Word {
  /** The word in the *compared* form. */
  readonly text: string;
  /** The word's *term key*. */
  readonly key: string;
}

/** A word of an Avoid cell. */
export interface AvoidWord extends Word {
  /**
   * Whether it equals its own row's term apart from case (`ISOBus` for `ISOBUS`): a casing
   * variant, which prose is searched for with case and which is no other term.
   */
  readonly casingVariant: boolean;
}

/** A row of a term table. */
export interface Term {
  readonly line: number;
  readonly word: Word;
  readonly definition: string;
  /** The words of its Avoid cell, in the order written; none without the column. */
  readonly avoid: readonly AvoidWord[];
}

/** The unit's chapter 12 terms. */
export interface Glossary {
  /** The page holding chapter 12, relative to the unit folder. */
  readonly file: string;
  /** The terms in document order. */
  readonly terms: readonly Term[];
  /** Per term key, the line of the first row that defines it. */
  readonly firstRow: ReadonlyMap<string, number>;
  /** The lines of each term table, from its header row to its last row. */
  readonly tables: readonly LineRange[];
}

function wordOf(written: string): Word {
  return { text: compared(written), key: termKey(written) };
}

/** The unit's chapter 12: its terms. */
export const glossary = chapterReader("12", (unit, located): Glossary => {
  const terms: Term[] = [];
  const tables: LineRange[] = [];
  const { page, section } = located;
  for (const { table, header, rows } of formTables(page, section, TERM_TABLE, unit.labels)) {
    tables.push({ first: header, last: Math.max(header, ...table.rows.map(rowLine)) });
    for (const row of rows) {
      const word = wordOf(row.cell("term"));
      if (word.text === "") continue;
      const avoid = row
        .cell("avoid")
        .split(",")
        .map(wordOf)
        .filter(({ text }) => text !== "")
        .map((avoided) => ({
          ...avoided,
          casingVariant: avoided.key === word.key && avoided.text !== word.text,
        }));
      const definition = row.cell("definition");
      terms.push({ line: row.line, word, definition, avoid });
    }
  }
  const firstRow = new Map<string, number>();
  for (const { word, line } of terms) if (!firstRow.has(word.key)) firstRow.set(word.key, line);
  return { file: located.pageName, terms, firstRow, tables };
});

/**
 * Whether a term with this *term key* is defined for the unit: in its own chapter 12 or, for a
 * Subsystem documentation, in its System documentation's. null when that cannot be told: a
 * chapter 12 it could be in is written but not in plugin form (CR-SET-06 reports that), or the
 * System documentation was not reached (CR-LNK-08).
 */
export function definesTerm(unit: DocumentationUnit, key: string): boolean | null {
  if (glossary(unit)?.firstRow.has(key) === true) return true;
  if (undecided(unit, "12")) return null;
  if (unit.record.mode !== "subsystem") return false;
  const system = systemOf(unit);
  return system === null ? null : definesTerm(system, key);
}
