/**
 * CR-QG-10 ADR Winning goal cites an existing QG id. Skipped while chapter 9 is Not yet
 * written; applies while the goals' chapter is Not yet written (no goal is defined then). An
 * empty field is CR-QG-12's; a field that names no QG id cites none that exists. Not decided
 * for a goal the unit's goal chapters cannot be read for (`definesGoal`).
 */
import { decisions, definesGoal } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-QG-10",
  severity: "error",
  title: "ADR Winning goal cites an existing QG id",
  owner: "arc42-decisions",
  skipsOn: ["9"],
  check({ unit, finding }) {
    const chapter = decisions(unit);
    if (chapter === null) return [];
    const where =
      unit.record.mode === "subsystem" ? "the unit or in its System documentation" : "the unit";
    return chapter.adrs.flatMap(({ id, file, winningGoal, goals }) => {
      if (winningGoal === null || winningGoal.value === "") return [];
      const at = { file, line: winningGoal.line };
      if (goals.length === 0) return [finding(`${id}'s Winning goal names no QG id`, at)];
      return goals
        .filter(({ number }) => definesGoal(unit, number) === false)
        .map((goal) =>
          finding(
            `${id} names ${goal.id} as its Winning goal, which is not defined in ${where}`,
            at,
          ),
        );
    });
  },
});
