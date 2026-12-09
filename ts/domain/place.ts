/**
 * The place of a line in a page (ADR 0026): the page's title, the innermost section heading
 * holding the line and, inside an Entry, the Entry's name, each as its text without markup.
 * `placeLine` is the one place line: `place` prints it, and a Change summary header is it.
 */
import path from "node:path";

import {
  plainText,
  withAttributeValues,
  withoutPresentation,
  withoutWrappers,
  type Heading,
  type Page,
  type Row,
  type Table,
} from "../document/index.js";
import type { DocumentationUnit } from "../workspace/index.js";
import { rowLine } from "./readers.js";

/** Chapters and sections carry this anchor prefix; an Entry's anchor never does. */
const SECTION_ANCHOR = /^section-/u;
const CODE_SPAN = /`([^`]*)`/gu;

/** Where a line sits in its page; a part is null where the line has none. */
interface Place {
  /** The page's title: its first heading; null for a page without one. */
  readonly page: string | null;
  /** The innermost heading holding the line that is neither the page's title nor an Entry. */
  readonly section: string | null;
  /** The name of the Entry holding the line: a table row's first cell, else an Entry heading's text. */
  readonly entry: string | null;
}

/** A heading or cell as it reads: links as their text, no anchors, wrappers or code marks. */
export function readable(text: string): string {
  return withoutWrappers(withoutPresentation(plainText(text)), () => true)
    .replace(CODE_SPAN, "$1")
    .replace(/\s+/gu, " ")
    .trim();
}

/** An Entry heading: it carries an anchor, and none of its anchors is a section's. */
export function isEntry(heading: Heading): boolean {
  return heading.anchors.length > 0 && !heading.anchors.some((id) => SECTION_ANCHOR.test(id));
}

/** The headings holding `line`, outermost first. */
function enclosing(page: Page, line: number): Heading[] {
  const open: Heading[] = [];
  for (const heading of page.headings) {
    if (heading.line > line) break;
    while ((open.at(-1)?.level ?? 0) >= heading.level) open.pop();
    open.push(heading);
  }
  return open;
}

/**
 * The first cell of the table row holding `line`, in a table with a header (a headerless
 * table is a field block, not a list of Entries); null outside every such row.
 */
function rowName(tables: readonly Table[], line: number): string | null {
  for (const { header, rows } of tables) {
    if (header.cells.every(({ text }) => text.trim() === "")) continue;
    for (const [index, row] of rows.entries()) {
      if (rowLine(row) <= line && line <= rowEnd(rows, index)) return row.cells[0]?.text ?? "";
    }
  }
  return null;
}

/** The last line of the `index`-th row: the line before the next row, else its last cell's. */
export function rowEnd(rows: readonly Row[], index: number): number {
  const next = rows[index + 1];
  const cells = rows[index]?.cells ?? [];
  return next === undefined ? Math.max(...cells.map((c) => c.line)) : rowLine(next) - 1;
}

/** The value of a document attribute where a page is rendered; null where unknown. */
export type AttributeValue = (name: string) => string | null;

/**
 * A version of a file: the unit that holds it, if any, its name there (relative to the unit
 * folder; outside a unit, its file name) and its page, null where this version has none (a
 * new or a deleted file, or a file that is no page).
 */
export interface PageAt {
  readonly unit?: DocumentationUnit | undefined;
  readonly name: string;
  readonly page: Page | null;
}

/**
 * The attribute values a version of a page is rendered with: as its unit resolves them for
 * one of its pages, else as the page's header sets them.
 */
export function attributesOf({ unit, name, page }: PageAt): AttributeValue {
  if (unit !== undefined && unit.page(name) !== null) return unit.attributesAt(name);
  return (attribute) => {
    const value = page?.headerAttributes.get(attribute);
    return typeof value === "string" ? value : null;
  };
}

/**
 * The place line of `line` in a version of a page (ADR 0026), `<Page> › <section> —
 * <shown>:<line>`, inside an Entry with the Entry's name after the section: `shown` is the
 * file's path as the line prints it, and `entry`, where given, stands for the Entry's name. A
 * page without a title, and a file that is no page, are named by their file name.
 */
export function placeLine(
  at: PageAt,
  line: number,
  { shown, entry }: { shown: string; entry?: string | undefined },
): string {
  const untitled = path.posix.basename(at.name);
  const name =
    at.page === null ? untitled : placeName(at.page, line, untitled, entry, attributesOf(at));
  return `${name} — ${shown}:${line}`;
}

/** The place of `line` as a place line names it, `Page › section › Entry`. */
function placeName(
  page: Page,
  line: number,
  untitled: string,
  entry: string | undefined,
  attribute: AttributeValue,
): string {
  const place = placeOf(page, line, attribute);
  const parts = [place.page ?? untitled, place.section, entry ?? place.entry];
  return parts.filter((part) => part !== null).join(" › ");
}

/** The place of `line` in `page`. */
function placeOf(page: Page, line: number, attribute: AttributeValue): Place {
  const show = (text: string): string =>
    readable(withAttributeValues(text, page.format, attribute));
  const title = page.headings[0];
  const held = enclosing(page, line).filter((heading) => heading !== title);
  const section = held.findLast((heading) => !isEntry(heading));
  const entry = rowName(page.tables, line) ?? held.findLast(isEntry)?.text ?? null;
  return {
    page: title === undefined ? null : show(title.text),
    section: section === undefined ? null : show(section.text),
    entry: entry === null ? null : show(entry),
  };
}
