import { sectionsAt } from "./outline.js";
import type { Heading, OutlineSection, Page } from "./page.js";

/** A section of a page: from its heading's line to its section end (docs/architecture.md, *Page outline*). */
export interface Section {
  start: number;
  /** Exclusive: the line after its last non-blank line. */
  end: number;
  /** The first anchor of the innermost enclosing heading that has one. */
  anchor: string | null;
  /** Its heading; null for the page itself. */
  heading: Heading | null;
  /** The sections around it, innermost first, the page last; empty for the page itself. */
  ancestors: readonly OutlineSection[];
}

/** Whether `line` lies in `section`. */
export function contains(section: Section, line: number): boolean {
  return section.start <= line && line < section.end;
}

/** The innermost section holding `line`, a lookup in the page's outline; outside every heading's section, the page. */
export function sectionAt(page: Page, line: number): Section {
  const [own = page.outline, ...ancestors] = sectionsAt(page.outline, line);
  const anchor = [own, ...ancestors].find((found) => found.heading?.anchor != null)?.heading
    ?.anchor;
  return {
    start: own.start,
    end: own.end + 1,
    anchor: anchor ?? null,
    heading: own.heading,
    ancestors,
  };
}
