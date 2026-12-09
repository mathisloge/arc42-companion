/**
 * CR-RSK-04 Items ordered by Priority, then id. Items that are not `closed` go by Priority
 * (high, medium, low), then by id; every `closed` item comes after them. Reported once, at
 * the first item that is not where that order puts it. Items with an invalid Priority
 * (CR-RSK-02) are left out of the comparison. Skipped while chapter 11 is Not yet written.
 */
import { risks, RISK_VALUES, type RiskItem } from "../../domain/index.js";
import { defineRule } from "../rule.js";

const PRIORITIES: readonly string[] = RISK_VALUES.priority;

/** The rank of an item in the order: its Priority, closed items after every Priority. */
function rankOf(item: RiskItem): number {
  return item.status === "closed" ? PRIORITIES.length : PRIORITIES.indexOf(item.priority ?? "");
}

export default defineRule({
  id: "CR-RSK-04",
  severity: "warning",
  title: "Items ordered by Priority, then id",
  owner: "arc42-risks",
  skipsOn: ["11"],
  check({ unit, finding }) {
    const chapter = risks(unit);
    if (chapter === null) return [];
    const compared = chapter.items.filter((item) => rankOf(item) >= 0);
    const ordered = compared.toSorted((a, b) => {
      const rank = rankOf(a) - rankOf(b);
      return rank !== 0 || rankOf(a) === PRIORITIES.length ? rank : a.number - b.number;
    });
    const at = compared.findIndex((item, index) => item !== ordered[index]);
    const item = compared[at];
    const first = ordered[at];
    if (item === undefined || first === undefined) return [];
    const message =
      `${item.id} is out of order: ${first.id} comes first; ` +
      "items go by Priority (high, medium, low), then id, closed items last";
    return [finding(message, { file: chapter.file, line: item.line })];
  },
});
