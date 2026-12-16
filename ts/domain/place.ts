/**
 * The place of a line in a page (ADR 0026): the page's title, the innermost section heading
 * holding the line and, inside an Entry, the Entry's name, each as its text without markup.
 * `placeLine` is the one place line: `place` prints it, and a Change summary header is it. It
 * is a lookup in the page's decorated outline. `shownOf` is how a version of a page shows a
 * heading, cell or value as text, for the place line and the Change summary alike.
 */
import path from "node:path";

import {
  plainText,
  replaceLinks,
  sectionsAt,
  withAttributeValues,
  withoutPresentation,
  withoutWrappers,
} from "../document/index.js";
import type { DocumentationUnit, Page } from "../workspace/index.js";
import { outlineOf, titleOf, type Entry } from "./outline.js";

const CODE_SPAN = /`([^`]*)`/gu;

/** Where a line sits in its page; a part is null where the line has none. */
interface Place {
  /** The page's title; null for a page without one. */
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

/** An Entry's name: a row's first cell, a heading's text. */
function entryName({ row, heading }: Entry): string {
  if (row?.kind === "row") return row.row.cells[0]?.text ?? "";
  return heading?.text ?? "";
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
function attributesOf({ unit, name, page }: PageAt): AttributeValue {
  if (unit !== undefined && unit.page(name) !== null) return unit.attributesAt(name);
  return (attribute) => {
    const value = page?.headerAttributes.get(attribute);
    return typeof value === "string" ? value : null;
  };
}

/**
 * How a version of a page shows a text of its own as text: attribute references as their
 * values, links as their text (a link without a text of its own as its target), without
 * markup. The place line and the Change summary both show texts through it.
 */
export function shownOf(at: PageAt, page: Page): (text: string) => string {
  const attribute = attributesOf(at);
  return (text) =>
    readable(
      replaceLinks(withAttributeValues(text, page.format, attribute), ({ target, label }) =>
        label === "" ? target : label,
      ),
    );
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
  const name = at.page === null ? untitled : placeName(at, at.page, line, { untitled, entry });
  return `${name} — ${shown}:${line}`;
}

/** The place of `line` as a place line names it, `Page › section › Entry`. */
function placeName(
  at: PageAt,
  page: Page,
  line: number,
  { untitled, entry }: { untitled: string; entry: string | undefined },
): string {
  const place = placeOf(at, page, line);
  const parts = [place.page ?? untitled, place.section, entry ?? place.entry];
  return parts.filter((part) => part !== null).join(" › ");
}

/** The place of `line` in a version of a page, from its decorated outline. */
function placeOf(at: PageAt, page: Page, line: number): Place {
  const show = shownOf(at, page);
  const outline = outlineOf({ ...at, page });
  const held = outline === null ? [] : sectionsAt(outline, line);
  const title = outline === null ? null : titleOf(outline);
  const section = held.find((found) => found.heading !== null && !found.title && !found.entry);
  const [innermost] = held;
  // The Entry that holds the line: its block's holder, a detail block's constraint among them.
  const block = innermost?.blocks.find(({ start, end }) => start <= line && line <= end);
  const holder = block?.holder ?? held.find((found) => found.entry !== null)?.entry ?? null;
  // An ADR page's title is its Entry, and the place names it once, as the page.
  const entry = holder === null || holder.section?.title === true ? null : entryName(holder);
  return {
    page: title?.heading == null ? null : show(title.heading.text),
    section: section?.heading == null ? null : show(section.heading.text),
    entry: entry === null ? null : show(entry),
  };
}
