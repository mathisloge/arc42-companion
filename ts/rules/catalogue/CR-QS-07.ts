/**
 * CR-QS-07 Subsystem scenarios only under goals in its 1.2. A scenario of a Subsystem
 * documentation names a system goal in its Goal field; the subsystem's 1.2 lists the goals it
 * helps meet. A subsystem whose 1.2 is Not yet written or not in plugin form lists none that
 * can be read, so the rule is skipped then. That a listed goal exists is CR-QG-09's.
 */
import { qualityGoals, scenarios } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-QS-07",
  severity: "error",
  title: "Subsystem scenarios only under goals in its 1.2",
  owner: "arc42-quality-scenarios",
  skipsOn: ["10", "1.2"],
  check({ unit, finding }) {
    const chapter = scenarios(unit);
    if (unit.record.mode !== "subsystem" || chapter === null) return [];
    const listed = new Set((qualityGoals(unit)?.helpsMeet ?? []).map((goal) => goal.number));
    return chapter.scenarios.flatMap((scenario) => {
      const goal = scenario.fields.goal;
      if (scenario.withdrawn || goal === undefined) return [];
      return scenario.goals
        .filter(({ number }) => !listed.has(number))
        .map(({ id }) =>
          finding(`${scenario.id} cites ${id}, which the subsystem's 1.2 does not list`, {
            file: chapter.file,
            line: goal.line,
          }),
        );
    });
  },
});
