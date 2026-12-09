/**
 * The lists and single-column tables of a unit's pages, with each item read as CR-BP-08
 * reads it: only a code identifier or a path (a code span, or one token with `/`, `.`,
 * `::` or camel case), or anything else.
 */
import { isCodeSpan, listItemText, plainText } from "../document/index.js";
import type { Page } from "../workspace/index.js";
import type { DocumentationUnit } from "../workspace/index.js";
import { perUnit } from "./memo.js";

/** An item of a list or a single-column table. */
interface ListingItem {
  readonly line: number;
  /** Whether the item is only a code identifier or a path, with no other word. */
  readonly identifier: boolean;
}

/** A list, or a table of one column (its header row left out). */
export interface Listing {
  readonly kind: "list" | "table";
  /** The page, relative to the unit folder. */
  readonly page: string;
  /** The line of its first item. */
  readonly line: number;
  readonly items: readonly ListingItem[];
}

const TRAILING_PUNCTUATION = /[.,;:]+$/u;
/** A numbered list item: Markdown `1.` or `1)`, AsciiDoc `.` (one or more dots). */
const ORDERED_ITEM = /^\s*(?:\d+[.)]|\.+)\s+(.*)$/u;

/** The text of a bulleted or numbered list item, or null for any other line. */
function itemText(written: string): string | null {
  return listItemText(written) ?? ORDERED_ITEM.exec(written)?.[1] ?? null;
}
const CAMEL_CASE = /\p{Ll}\p{Lu}/u;

/** Whether an item is only a code identifier or a path. */
function isIdentifier(written: string): boolean {
  const text = written.trim().replace(TRAILING_PUNCTUATION, "");
  if (isCodeSpan(text)) return true;
  const token = plainText(text);
  if (token === "" || /\s/u.test(token)) return false;
  return (
    token.includes("/") || token.includes(".") || token.includes("::") || CAMEL_CASE.test(token)
  );
}

function item(line: number, written: string): ListingItem {
  return { line, identifier: isIdentifier(written) };
}

/** The lists of a page, bulleted or numbered: runs of list items, blank lines between them allowed. */
function listsOf(name: string, page: Page): Listing[] {
  const lists: Listing[] = [];
  let current: ListingItem[] = [];
  const close = (): void => {
    const first = current[0];
    if (first !== undefined)
      lists.push({ kind: "list", page: name, line: first.line, items: current });
    current = [];
  };
  let previous = 0;
  for (const line of page.prose) {
    if (line !== previous + 1) close();
    previous = line;
    const written = page.lines[line - 1] ?? "";
    const text = itemText(written);
    if (text !== null) current.push(item(line, text));
    else if (written.trim() !== "") close();
  }
  close();
  return lists;
}

/** The single-column tables of a page. */
function tablesOf(name: string, page: Page): Listing[] {
  return page.tables.flatMap(({ header, rows }) => {
    if (header.cells.length !== 1 || rows.some((row) => row.cells.length !== 1)) return [];
    const items = rows.flatMap(({ cells }) => cells.map((cell) => item(cell.line, cell.text)));
    const first = items[0];
    return first === undefined
      ? []
      : [{ kind: "table" as const, page: name, line: first.line, items }];
  });
}

/** The lists and single-column tables of a unit, in page and line order. */
export const listings = perUnit((unit: DocumentationUnit): readonly Listing[] =>
  [...unit.pages].flatMap(([name, page]) =>
    [...listsOf(name, page), ...tablesOf(name, page)].toSorted((a, b) => a.line - b.line),
  ),
);
