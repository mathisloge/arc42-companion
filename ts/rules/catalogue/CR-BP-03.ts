/**
 * CR-BP-03 Placeholder instead of a marker (ADR 0019): a placeholder word in the prose, or a
 * chapter-map section with neither content (its sub-sections count) nor a gap marker. The
 * visible line of an Open point is not prose, so it may name what is left in any words. A
 * placeholder is found at its line, an empty section at its heading.
 */
import { chapters, prose } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

/** `TODO`, `TBD` and `FIXME` in upper case only, `N/A` in any case, each as a whole word. */
const PLACEHOLDERS: readonly RegExp[] = [
  /(?<![\p{L}\p{N}_/])(?:TODO|TBD|FIXME)(?![\p{L}\p{N}_/])/gu,
  /(?<![\p{L}\p{N}_/])n\/a(?![\p{L}\p{N}_/])/giu,
];

const MARKERS =
  "arc42:todo for an Open point, arc42:not-applicable for a section left empty on purpose";

export default defineRule({
  id: "CR-BP-03",
  severity: "warning",
  title: "Placeholder instead of a marker",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    const placeholders = prose(unit).texts.flatMap(({ page, line, text }) =>
      PLACEHOLDERS.flatMap((pattern) => [...text.matchAll(pattern)]).map(([word]) =>
        finding(`placeholder "${word}": ${MARKERS}`, { file: page, line }),
      ),
    );
    const empty = chapters(unit).flatMap(
      ({ key, located, hasContent, markerLine, notApplicableLine }) =>
        located === null || hasContent || markerLine !== null || notApplicableLine !== null
          ? []
          : [
              finding(
                `section ${key} is empty and has no marker: arc42:not-applicable with a reason ` +
                  "when it stays empty on purpose, arc42:todo for an Open point",
                { file: located.pageName, line: located.heading.line },
              ),
            ],
    );
    return [...placeholders, ...empty];
  },
});
