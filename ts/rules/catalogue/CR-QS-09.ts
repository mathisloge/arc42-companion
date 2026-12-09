/**
 * CR-QS-09 Open scenario under any other goal: a ranked goal of rank 3 or lower, or a further
 * goal. A rank 1 to 2 goal's open scenario is CR-QS-08's. In a Subsystem documentation the goal
 * is the system's, found in its System documentation; without it the rule decides nothing.
 */
import { goalKind, scenarios, TOP_RANKS } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-QS-09",
  severity: "info",
  title: "Open scenario under any other goal",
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
      if (goal === null || (goal.kind === "ranked" && (goal.rank ?? 0) <= TOP_RANKS)) return [];
      const under = goal.kind === "ranked" ? `${id} (rank ${goal.rank})` : `the further goal ${id}`;
      const waits = state.detail === "" ? "it names nothing it waits on" : state.detail;
      return [
        finding(`${scenario.id} is open under ${under}: ${waits}`, {
          file: chapter.file,
          line: scenario.fields.state?.line ?? scenario.line,
        }),
      ];
    });
  },
});
