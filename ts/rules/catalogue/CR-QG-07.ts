/** CR-QG-07 Headline measure and Floor, or `open`. */
import { qualityGoals } from "../../domain/index.js";
import { defineRule } from "../rule.js";

/** `open` is the literal for undecided. */
const HINT = "write `open` if it is not decided yet";

/** Whether a Headline measure or a Floor says something, `open` included. */
function written(text: string | null | undefined): boolean {
  return text !== null && text !== undefined && text !== "";
}

export default defineRule({
  id: "CR-QG-07",
  severity: "warning",
  title: "Headline measure and Floor, or open",
  owner: "arc42-quality-goals",
  skipsOn: ["1.2"],
  check({ unit, finding }) {
    const { section, ranked } = qualityGoals(unit);
    if (section === null || unit.record.mode === "subsystem") return [];
    const { file } = section;
    return ranked.flatMap((goal) => {
      const found = [];
      if (!written(goal.headlineMeasure)) {
        const label = unit.labels.text("quality-goals.headline-measure");
        found.push(finding(`${goal.id} has no ${label}; ${HINT}`, { file, line: goal.line }));
      }
      if (!written(goal.floor?.text)) {
        // Point at the empty field, else at the block, else at the overview row.
        const line = goal.floor?.line ?? goal.block?.line ?? goal.line;
        const label = unit.labels.text("quality-goals.floor");
        found.push(finding(`${goal.id} has no ${label}; ${HINT}`, { file, line }));
      }
      return found;
    });
  },
});
