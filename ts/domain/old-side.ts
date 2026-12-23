/**
 * Which unit reads the old version of a page in a write that also changes the unit's setup (its
 * Setup record, its Antora files, its System documentation's). When page and setup change
 * together, the old page fits the old setup. When the setup only catches up with what the page
 * already was (a Label or a `diagram_style` recorded late, a record repaired, or added over an
 * adopted document), the old page fits the new one, and reading it under the old would report
 * text that nobody touched as changed.
 */
import type { DocumentationUnit } from "../workspace/index.js";
import { chapters } from "./chapters.js";
import type { PageAt } from "./text.js";

/** What a unit recognises of one of its pages. */
interface Recognised {
  /** One for each chapter the page holds, and one more where it is not `not-in-form`. */
  readonly chapters: number;
  /** The D2 blocks whose include is the style file's. */
  readonly styled: number;
}

function recognisedBy(unit: DocumentationUnit, name: string): Recognised {
  const isAdrPage = unit.adrPages.some(({ file }) => file === name);
  const held = chapters(unit).filter(
    ({ key, located }) => located?.pageName === name || (key === "9" && isAdrPage),
  );
  return {
    chapters: held.reduce((n, { availability }) => n + (availability === "not-in-form" ? 1 : 2), 0),
    styled: unit.diagrams.filter(({ page, styleInclude }) => page === name && styleInclude !== null)
      .length,
  };
}

/**
 * The old page as the unit that fits it reads it: `own`, its unit before the write, unless that
 * has no valid Setup record, or `caughtUp`, the unit with the pages before the write and its
 * setup after it, recognises more of the page and nothing less.
 */
export function oldSide(own: PageAt, caughtUp: PageAt): PageAt {
  if (caughtUp.unit === undefined) return own;
  if (own.unit === undefined || own.unit.detected) return caughtUp;
  const [was, now] = [recognisedBy(own.unit, own.name), recognisedBy(caughtUp.unit, caughtUp.name)];
  const less = now.chapters < was.chapters || now.styled < was.styled;
  const more = now.chapters > was.chapters || now.styled > was.styled;
  return more && !less ? caughtUp : own;
}
