/**
 * CR-SOL-01 SA ids unique and never reused. Two Approaches of the unit share an SA id
 * (compared by number); every Approach after the first with that id is reported. The rule
 * sees only the current document. Skipped while chapter 4 is Not yet written.
 */
import { approaches } from "../../domain/index.js";
import { defineRule, repeats } from "../rule.js";

export default defineRule({
  id: "CR-SOL-01",
  severity: "error",
  title: "SA ids unique and never reused",
  owner: "arc42-decisions",
  skipsOn: ["4"],
  check({ unit, finding }) {
    const chapter = approaches(unit);
    if (chapter === null) return [];
    return repeats(chapter.approaches, ({ number }) => number).map(({ item, first }) =>
      finding(`${item.id} has the same id as ${first.id}`, { file: chapter.file, line: item.line }),
    );
  },
});
