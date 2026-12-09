import type { Heading, Page } from "./page.js";

/** The lines from a heading to the next heading of the same or a higher level. */
export interface Section {
  start: number;
  /** Exclusive; `Infinity` when the section runs to the end of the page. */
  end: number;
  /** The first anchor of the innermost enclosing heading that has one. */
  anchor: string | null;
}

/** Whether `line` lies in `section`. */
export function contains(section: Section, line: number): boolean {
  return section.start <= line && line < section.end;
}

/** The section holding `line`; before any heading, the whole page. */
export function sectionAt(page: Page, line: number): Section {
  const enclosing: Heading[] = []; // open headings, outermost first
  for (const heading of page.headings) {
    if (heading.line > line) break;
    while ((enclosing.at(-1)?.level ?? 0) >= heading.level) enclosing.pop();
    enclosing.push(heading);
  }
  const own = enclosing.at(-1);
  if (own === undefined) return { start: 1, end: Infinity, anchor: null };
  const next = page.headings.find((h) => h.line > own.line && h.level <= own.level);
  const anchor = enclosing.findLast((h) => h.anchor !== null)?.anchor ?? null;
  return { start: own.line, end: next?.line ?? Infinity, anchor };
}
