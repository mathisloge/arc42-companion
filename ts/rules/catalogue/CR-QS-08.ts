/**
 * CR-QS-08 Open scenario under a rank 1 to 2 goal. A goal of rank 1 or 2 decides conflicts, so
 * a number that waits on a decision is a warning. Another goal's open scenario is CR-QS-09's.
 * In a Subsystem documentation the goal is the system's, ranked in its System documentation;
 * without it the rank is not known and the rule decides nothing.
 */
import { goalKind, scenarios, TOP_RANKS } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-QS-08",
  severity: "warning",
  title: "Open scenario under a rank 1-2 goal",
  owner: "arc42-quality-scenarios",
  skipsOn: ["10", "1.2"],
  check({ unit, finding }) {
    const chapter = scenarios(unit);
    if (chapter === null) return [];
    return chapter.scenarios.flatMap((scenario) => {
      const { goalNumber, goalId: id, state } = scenario;
      if (scenario.withdrawn || state?.kind !== "open" || goalNumber === null || id === null)
        return [];
      const goal = goalKind(unit, goalNumber);
      if (goal?.kind !== "ranked" || goal.rank === null || goal.rank > TOP_RANKS) return [];
      const waits = state.detail === "" ? "it names nothing it waits on" : state.detail;
      return [
        finding(`${scenario.id} is open under ${id} (rank ${goal.rank}): ${waits}`, {
          file: chapter.file,
          line: scenario.fields.state?.line ?? scenario.line,
        }),
      ];
    });
  },
});
