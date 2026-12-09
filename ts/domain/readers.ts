/**
 * Reading the strict forms: table columns by Label, field blocks, id lists, and a cell
 * written as text. A column or field name is a Label of the unit, so a form written in
 * another language parses once its Labels are recorded (documentation-structure.md
 * section 10).
 */
import {
  descriptionEntries,
  plainText,
  replaceLinks,
  withoutPresentation,
  type Page,
  type Row,
  type Table,
} from "../document/index.js";
import type { Labels } from "../labels/index.js";
import { contains, type ChapterSection } from "../workspace/index.js";
import { stakeholderAnchorIds } from "./text.js";

const MARKUP = /^[`*_ \t]+|[`*_ \t]+$/gu;

/** The position of each named column of a table. */
export type Columns<Name extends string = string> = ReadonlyMap<Name, number>;

/** The lines of a page from `first` to `last`, both included. */
export interface LineRange {
  readonly first: number;
  readonly last: number;
}

/** A field of a block: the line it starts on, the last line it spans and its text, as written. */
export interface Field {
  readonly line: number;
  /** The last line of the field: its own line, or the last line of a description-list value. */
  readonly end: number;
  readonly value: string;
  /**
   * The value as rules compare it: without the backticks and emphasis marks around it, each
   * run of whitespace one space. Empty when the field says nothing.
   */
  readonly text: string;
}

/** A field at `line` to `end` holding `value`, with its text. */
function fieldOf(line: number, end: number, value: string): Field {
  return { line, end, value, text: textOf(value) };
}

/** A value as rules compare it: see `Field.text`. */
export function textOf(value: string): string {
  return stripMarkup(value).replace(/\s+/gu, " ");
}

/**
 * The field normaliser (tool-package.md, closed-vocabulary fields): a closed-vocabulary
 * value as rules compare it. Role wrappers, `<span>` tags and one leading emoji or
 * `:shortcode:` go, then links read as their text and the value reads as `Field.text`. It
 * never removes a word, so a value outside the vocabulary still fails its rule.
 */
export function closedValue(value: string): string {
  return textOf(plainText(withoutPresentation(value)));
}

/**
 * The word a closed-vocabulary value opens with (a status, a kind): its text before the first
 * `:` after the field normaliser, without any markup marks, lower case; empty when none.
 */
export function leadWord(value: string): string {
  const text = closedValue(value).replace(/[`*_]/gu, "");
  return (text.split(":")[0] ?? "").trim().toLowerCase();
}

/** The line of a table's header row. */
export function headerLine(table: Table): number {
  return table.header.cells[0]?.line ?? 0;
}

/** The line of a table row: the line of its first cell. */
export function rowLine(row: Row): number {
  return row.cells[0]?.line ?? 0;
}

/** A value without the backticks and emphasis marks around it. */
export function stripMarkup(text: string): string {
  return text.replace(MARKUP, "");
}

/**
 * A written header cell, field name or title in the form it is compared with a Label in:
 * links read as their text, the backticks, emphasis marks and spaces around it dropped, each
 * run of whitespace one space, lower case. Every comparison of a written text with a Label
 * goes through here, so recognising a form (CR-SET-06) and parsing it never disagree.
 */
export function labelForm(written: string): string {
  return textOf(plainText(written)).toLowerCase();
}

/** Whether a written text says the Label `key` of the unit. */
export function says(labels: Labels, key: string, written: string): boolean {
  return labelForm(written) === labelForm(labels.text(key));
}

const SECTION_NUMBER = /^\d+(?:\.\d+)*\.?\s+/u;

/** Whether a heading's title says the Label `key` of the unit, after a section number such as `3.2`. */
export function titleSays(labels: Labels, key: string, title: string): boolean {
  return says(labels, key, plainText(title).replace(SECTION_NUMBER, ""));
}

/** The headings inside a chapter's section, below its own heading: all of them deeper than it. */
export function headingsBelow({ page, section, heading }: ChapterSection): Page["headings"] {
  return page.headings.filter(({ line }) => line > heading.line && contains(section, line));
}

/** A table's rows that hold any text. */
export function body(table: Table): Row[] {
  return table.rows.filter((row) => row.cells.some(({ text }) => text.trim() !== ""));
}

/**
 * The ids a cell lists: stakeholder links (`sh-<id>` anchors) or bare ids. A link in the
 * forms `` [`guest`](#sh-guest), `operator` `` and `` <<sh-guest,`guest`>>, operator `` give
 * `guest` and `operator`.
 */
export function listedIds(text: string): string[] {
  const ids: string[] = [];
  const rest = replaceLinks(text, ({ target, label }) => {
    ids.push(stakeholderAnchorIds(target)[0] ?? stripMarkup(label === "" ? target : label));
    return ",";
  });
  ids.push(...rest.split(",").map(stripMarkup));
  return ids.filter((id) => id !== "");
}

/** A field table: a table whose header row is empty, the field name in its first column. */
function isFieldTable(table: Table): boolean {
  return table.header.cells.every(({ text }) => text.trim() === "");
}

/**
 * The fields of the block in the lines from `start` up to `end` (exclusive): a row of a field
 * table (Markdown) or a description list entry `Name:: value` (AsciiDoc). Keys
 * are the field names in `labelForm`; a name written twice keeps its first line.
 */
export function fieldsBetween(page: Page, start: number, end: number): Map<string, Field> {
  const found = new Map<string, Field>();
  for (const table of page.tables) {
    const header = headerLine(table);
    if (header < start || header >= end || !isFieldTable(table)) continue;
    for (const row of table.rows) {
      const [name, value] = row.cells;
      const key = labelForm(name?.text ?? "");
      if (value === undefined || key === "" || found.has(key)) continue;
      const line = rowLine(row);
      found.set(key, fieldOf(line, line, value.text.trim()));
    }
  }
  for (const { name, line, end: last, value } of descriptionEntries(page, start, end)) {
    const key = labelForm(name);
    if (!found.has(key)) found.set(key, fieldOf(line, last, value));
  }
  return found;
}

/**
 * The fields of a block written as Label lines: `Name: value` (`- **Name:** value` in Markdown)
 * or `Name:: value` (AsciiDoc), never the rows of a table.
 */
export function labelLinesBetween(page: Page, start: number, end: number): Map<string, Field> {
  const tableLines = new Set(page.tables.flatMap(({ rows }) => rows.map(rowLine)));
  const found = new Map<string, Field>();
  for (const { name, line, value } of page.fieldNames) {
    const key = labelForm(name);
    if (line < start || line >= end || tableLines.has(line) || found.has(key)) continue;
    found.set(key, fieldOf(line, line, value));
  }
  return found;
}
