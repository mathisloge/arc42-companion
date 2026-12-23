/**
 * Which unit reads the old version of a page in a write that also changes the unit's setup (its
 * Setup record, its Antora files, its System documentation's). When page and setup change
 * together, the old page fits the old setup. When the setup only catches up with what the page
 * already was (a Label or a `diagram_style` recorded late, a record repaired, or added over an
 * adopted document), the old page fits the new one, and reading it under the old would report
 * text that nobody touched as changed.
 */
import { withAttributeValues } from "../document/index.js";
import type { DocumentationUnit } from "../workspace/index.js";
import { chapters } from "./chapters.js";
import type { PageAt } from "./text.js";

/**
 * What a unit recognises of one of its pages, each a count:
 *
 * - its chapters, one for each the page holds and one more where it is not `not-in-form`;
 * - the D2 blocks whose include is the style file's;
 * - the `d2::` macros whose file is read;
 * - the attribute references that have a value.
 */
function recognisedBy(unit: DocumentationUnit, name: string): readonly number[] {
  const isAdrPage = unit.adrPages.some(({ file }) => file === name);
  const held = chapters(unit).filter(
    ({ key, located }) => located?.pageName === name || (key === "9" && isAdrPage),
  );
  const page = unit.page(name);
  const valueOf = unit.attributesAt(name);
  let valued = 0;
  if (page !== null) {
    withAttributeValues(page.lines.join("\n"), page.format, (attribute) => {
      const value = valueOf(attribute);
      if (value !== null) valued += 1;
      return value;
    });
  }
  return [
    held.reduce((n, { availability }) => n + (availability === "not-in-form" ? 1 : 2), 0),
    unit.diagrams.filter((each) => each.page === name && each.styleInclude !== null).length,
    unit.diagramSources.filter((each) => each.page === name && "file" in each.read).length,
    valued,
  ];
}

/**
 * The old page as the unit that fits it reads it: `own`, its unit before the write, or
 * `caughtUp`, the unit with the pages before the write and its setup after it. `caughtUp` fits
 * where it recognises more in one count and less in none; on a tie, only where `own` has no
 * valid Setup record. The page is read whole under one of them, so where one chapter of a page
 * changed with the setup and another was only caught up with, one of the two reads wrong.
 */
export function oldSide(own: PageAt, caughtUp: PageAt): PageAt {
  if (caughtUp.unit === undefined) return own;
  if (own.unit === undefined) return caughtUp;
  const was = recognisedBy(own.unit, own.name);
  const now = recognisedBy(caughtUp.unit, caughtUp.name);
  if (now.some((n, index) => n < (was[index] ?? 0))) return own;
  const more = now.some((n, index) => n > (was[index] ?? 0));
  return more || own.unit.detected ? caughtUp : own;
}
