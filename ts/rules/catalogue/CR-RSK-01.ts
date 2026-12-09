/**
 * CR-RSK-01 RISK ids unique and never reused. Two Risk items of the unit, counting `closed`
 * ones, share an id (compared by number). A new item that takes the id of a closed
 * tombstone is reported at the new item; otherwise every item after the first with that id.
 * The rule sees only the current document. Skipped while chapter 11 is Not yet written.
 */
import { risks, type RiskItem } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-RSK-01",
  severity: "error",
  title: "RISK ids unique and never reused",
  owner: "arc42-risks",
  skipsOn: ["11"],
  check({ unit, finding }) {
    const chapter = risks(unit);
    if (chapter === null) return [];
    const byNumber = new Map<number, RiskItem[]>();
    for (const item of chapter.items)
      byNumber.set(item.number, [...(byNumber.get(item.number) ?? []), item]);
    return [...byNumber.values()].flatMap((items) => {
      const [first, ...rest] = items;
      if (first === undefined || rest.length === 0) return [];
      const closed = items.find((item) => item.status === "closed");
      const open = items.filter((item) => item.status !== "closed");
      const reported =
        closed !== undefined && open.length > 0
          ? open.map((item) => ({ item, message: `reuses the id of the closed ${closed.id}` }))
          : rest.map((item) => ({ item, message: `has the same id as ${first.id}` }));
      return reported.map(({ item, message }) =>
        finding(`${item.id} ${message}`, { file: chapter.file, line: item.line }),
      );
    });
  },
});
