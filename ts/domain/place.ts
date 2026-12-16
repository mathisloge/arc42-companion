/**
 * The place of a line in a page (ADR 0026): the page's title, the innermost section heading
 * holding the line and, inside an Entry, the Entry's name, each in the *shown* form.
 * `placeLine` is the one place line: `place` prints it, and a Change summary header is it. It
 * is a lookup in the page's decorated outline.
 */
import path from "node:path";

import { sectionsAt, titleOf } from "../document/index.js";
import type { Page } from "../workspace/index.js";
import { modelEntry, outlineOf, type Entry } from "./outline.js";
import { shownIn, type PageAt } from "./text.js";

/** Where a line sits in its page; a part is null where the line has none. */
interface Place {
  /** The page's title; null for a page without one. */
  readonly page: string | null;
  /** The innermost heading holding the line that is neither the page's title nor an Entry. */
  readonly section: string | null;
  /** The name of the Entry holding the line: a table row's first cell, else an Entry heading's text. */
  readonly entry: string | null;
}

/** An Entry's name: a row's first cell, a heading's text. */
function entryName({ row, heading }: Entry): string {
  if (row?.kind === "row") return row.row.cells[0]?.text ?? "";
  return heading?.text ?? "";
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
  const show = shownIn(at, page);
  const outline = outlineOf({ ...at, page });
  const held = outline === null ? [] : sectionsAt(outline, line);
  const title = outline === null ? null : titleOf(outline);
  const section = held.find(
    (found) => found.heading !== null && !found.title && (found.entry?.idHeading ?? true),
  );
  const [innermost] = held;
  // The Entry that holds the line: its block's holder, a detail block's constraint among them.
  const block = innermost?.blocks.find(({ start, end }) => start <= line && line <= end);
  const holder = modelEntry(
    block?.holder ?? held.find((found) => found.entry !== null)?.entry ?? null,
  );
  // An ADR page's title is its Entry, and the place names it once, as the page.
  const entry = holder === null || holder.section?.title === true ? null : entryName(holder);
  return {
    page: title?.heading == null ? null : show(title.heading.text),
    section: section?.heading == null ? null : show(section.heading.text),
    entry: entry === null ? null : show(entry),
  };
}
