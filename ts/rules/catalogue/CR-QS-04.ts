/**
 * CR-QS-04 Every goal has a scenario (ADR 0013). A ranked or further goal that is not
 * withdrawn needs a scenario that is not withdrawn. The rule applies while chapter 10 is Not
 * yet written (every goal then lacks one) and is skipped while 1.2 is. A Subsystem
 * documentation defines no goals and lists the ones it helps meet, so it has nothing to cover.
 */
import { goalDefinitions, scenarios, undecided } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-QS-04",
  severity: "warning",
  title: "Every goal has a scenario",
  owner: "arc42-quality-scenarios",
  skipsOn: ["1.2"],
  check({ unit, finding }) {
    if (unit.record.mode === "subsystem" || undecided(unit, "10")) return [];
    // A Not yet written chapter 10 is still where the scenario belongs.
    const chapter10 = scenarios.asWritten(unit);
    const covered = new Set(
      (chapter10?.scenarios ?? [])
        .filter((scenario) => !scenario.withdrawn)
        .map((scenario) => scenario.goalNumber),
    );
    const seen = new Set<number>();
    return goalDefinitions(unit).flatMap((goal) => {
      if (goal.kind === "withdrawn" || covered.has(goal.number) || seen.has(goal.number)) return [];
      seen.add(goal.number);
      // Where chapter 10 would hold the scenario; else the goal in 1.2.
      const place =
        chapter10 === null
          ? { file: goal.file, line: goal.line }
          : { file: chapter10.file, line: chapter10.goalLine(goal.number) };
      return [finding(`${goal.kind} goal ${goal.id} has no scenario`, place)];
    });
  },
});
