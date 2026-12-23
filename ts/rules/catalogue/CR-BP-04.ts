/**
 * CR-BP-04 Not applicable without an anchored reason (ADR 0019). Every `arc42:not-applicable`
 * marker of the unit's pages, wherever it sits. A marker without its visible line is found at
 * the marker; a reason without an anchor at its line. An anchor is a link on that line, an
 * id (`CON-02`, `QG-01`, `ADR-03`, a brownfield `SYS-014`) or a term of the unit's chapter 12.
 * While chapter 12 is not in plugin form, a reason without a link or an id may name one of its
 * terms, so it is not decided.
 */
import { gapMarkers, glossary, namesId, undecided } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

/** Whether a text names the word as a whole word, without case. */
function names(text: string, word: string): boolean {
  return new RegExp(
    String.raw`(?<![\p{L}\p{N}_])${RegExp.escape(word)}(?![\p{L}\p{N}_])`,
    "iu",
  ).test(text);
}

export default defineRule({
  id: "CR-BP-04",
  severity: "warning",
  title: "Not applicable without an anchored reason",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    const terms = (glossary(unit)?.terms ?? []).map(({ word }) => word.text);
    const label = unit.labels.text("chapter.not-applicable");
    return gapMarkers(unit).flatMap(({ kind, page, line, visible }) => {
      if (kind !== "not-applicable") return [];
      if (visible === null) {
        const message = `arc42:not-applicable is not followed by its visible line "${label}: <reason>"`;
        return [finding(message, { file: page, line })];
      }
      const linked = unit.page(page)?.links.some((link) => link.line === visible.line) ?? false;
      const { reason } = visible;
      if (linked || namesId(reason) || terms.some((term) => names(reason, term))) return [];
      if (undecided(unit, "12")) return [];
      const message =
        `the reason "${reason}" holds no anchor: link a page, name an id (CON-02, ADR-03) ` +
        "or a chapter 12 term";
      return [finding(message, { file: page, line: visible.line })];
    });
  },
});
