/**
 * Reading the strict forms: table columns by Label, field blocks, id lists, and a cell
 * written as text. A column or field name is a Label of the unit, so a form written in
 * another language parses once its Labels are recorded (documentation-structure.md
 * section 10).
 */
import {
  blocksIn,
  plainText,
  replaceLinks,
  type OutlineBlock,
  type Section,
  type Row,
  type Table,
} from "../document/index.js";
import type { Labels } from "../labels/index.js";
import { compared, labelForm, stakeholderAnchorIds, unmarked } from "./text.js";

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
  /** The value in the *compared* form. Empty when the field says nothing. */
  readonly text: string;
}

/** A field at `line` to `end` holding `value`, with its text. */
function fieldOf(line: number, end: number, value: string): Field {
  return { line, end, value, text: compared(value) };
}

/** The line of a table's header row. */
export function headerLine(table: Table): number {
  return table.header.cells[0]?.line ?? 0;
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
    ids.push(stakeholderAnchorIds(target)[0] ?? unmarked(label === "" ? target : label));
    return ",";
  });
  ids.push(...rest.split(",").map(unmarked));
  return ids.filter((id) => id !== "");
}

/**
 * How a block writes its fields: `block`, a field table's rows or description-list entries
 * `Name:: value`; `line`, Label lines `Name: value` or description-list entries.
 */
export type FieldSyntax = "block" | "line";

/** The ways of writing a field each syntax reads. */
const WRITTEN: Readonly<Record<FieldSyntax, readonly string[]>> = {
  block: ["table", "description"],
  line: ["label", "description"],
};

/**
 * What a field reader reads: an Entry of the decorated outline, its blocks by the one span
 * rule (`outline.ts`), or a section, every block in it. Never a line range: no reader works
 * out where an Entry ends.
 */
export type Span = Section | { readonly line: number; readonly blocks: readonly OutlineBlock[] };

/** The blocks of a span, in page order. */
export function blocksOf(span: Span): readonly OutlineBlock[] {
  return "level" in span ? blocksIn(span) : span.blocks;
}

/** Whether one of a span's blocks covers `line`. */
export function covers(span: Span, line: number): boolean {
  return blocksOf(span).some(({ start, end }) => start <= line && line <= end);
}

/**
 * The fields of an Entry or a section written in a syntax: the outline's field blocks there.
 * Keys are the field names in `labelForm`; a name written twice keeps its first. A field
 * table's value is its second cell; any other field's value is its text with the lines it
 * continues on.
 */
export function fieldsBetween(span: Span, syntax: FieldSyntax): Map<string, Field> {
  const found = new Map<string, Field>();
  for (const block of blocksOf(span)) {
    if (block.kind !== "field") continue;
    if (!WRITTEN[syntax].includes(block.written)) continue;
    const key = labelForm(block.name);
    const [first] = block.values;
    if (key === "" || found.has(key) || first === undefined) continue;
    const value = block.row === null ? block.values.join(" ").trim() : first.trim();
    found.set(key, fieldOf(block.start, block.end, value));
  }
  return found;
}
