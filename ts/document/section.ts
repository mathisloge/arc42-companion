import { sectionsAt } from "./outline.js";
import type { Page, Section } from "./page.js";

/** Whether `line` lies in `section`: from its heading's line up to its end, exclusive. */
export function contains(section: Section, line: number): boolean {
  return section.start <= line && line < section.end;
}

/**
 * The innermost section holding `line`, a lookup in the page's outline: the outline's own
 * section; outside every heading's section, the page. Other modules ask this, and search no
 * headings for the section around a line; in `domain` a block's `holder` gives its Entry.
 */
export function sectionAt(page: Page, line: number): Section {
  const [own = page.outline] = sectionsAt(page.outline, line);
  return own;
}

/** The first anchor of the innermost heading around `line` that has one; null for none. */
export function anchorAt(page: Page, line: number): string | null {
  for (let section: Section | null = sectionAt(page, line); section !== null;) {
    const anchor = section.heading?.anchor;
    if (anchor != null) return anchor;
    section = section.parent;
  }
  return null;
}
