/**
 * Description-list entries `Name:: value` as written in a page's prose, with the lines a
 * value continues on. The strict forms of the plugin write a block's fields this way in
 * AsciiDoc (documentation-structure.md section 10).
 */
import type { Page } from "./page.js";

const ENTRY = /^([^\s:|[<`][^:|[<>`]*?)::(?:\s+(.*))?$/u;

/** One `Name:: value` entry: the line it starts on, the last line its value continues on, and its value. */
export interface DescriptionEntry {
  readonly name: string;
  readonly line: number;
  readonly end: number;
  readonly value: string;
}

/**
 * The description-list entries in the prose lines from `start` up to `end` (exclusive), in
 * line order. A value continues on the following non-empty lines that are no table row or
 * block attribute, until the next entry.
 */
export function descriptionEntries(page: Page, start: number, end: number): DescriptionEntry[] {
  const found: DescriptionEntry[] = [];
  let current: { name: string; line: number; end: number; value: string } | null = null;
  for (const number of page.prose) {
    if (number < start || number >= end) continue;
    const line = (page.lines[number - 1] ?? "").trim();
    const entry = ENTRY.exec(line);
    if (entry !== null) {
      current = {
        name: (entry[1] ?? "").trim(),
        line: number,
        end: number,
        value: (entry[2] ?? "").trim(),
      };
      found.push(current);
    } else if (current !== null && line !== "" && !line.startsWith("|") && !line.startsWith("[")) {
      current.end = number;
      current.value = `${current.value} ${line}`.trim();
    } else {
      current = null;
    }
  }
  return found;
}
