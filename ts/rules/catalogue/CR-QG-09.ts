/**
 * CR-QG-09 Subsystem 1.2 cites existing system goals. Without the System documentation the
 * rule is not decided (CR-LNK-08 reports it), nor for a goal its goal chapters cannot be read
 * for (`definesGoal`).
 */
import { definesGoal, qualityGoals, systemOf } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-QG-09",
  severity: "error",
  title: "Subsystem 1.2 cites existing system goals",
  owner: "arc42-quality-goals",
  check({ unit, finding }) {
    const system = systemOf(unit);
    const goals = qualityGoals(unit);
    if (system === null || goals === null) return [];
    return goals.helpsMeet
      .filter((cited) => definesGoal(system, cited.number) === false)
      .map(({ id, line }) =>
        finding(`${id} is not defined as a ranked or further goal in the System documentation`, {
          file: goals.file,
          line,
        }),
      );
  },
});
