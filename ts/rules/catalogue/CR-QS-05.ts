/**
 * CR-QS-05 Every scenario in a fitness function with a failure path. A scenario that is not
 * withdrawn must appear in a row of the Fitness functions table in its own goal's section,
 * and no row has an empty Failure path.
 */
import { scenarios } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-QS-05",
  severity: "warning",
  title: "Every scenario in a fitness function with a failure path",
  owner: "arc42-quality-scenarios",
  skipsOn: ["10"],
  check({ unit, finding }) {
    const chapter = scenarios(unit);
    if (chapter === null) return [];
    const { file, fitnessRows } = chapter;
    const functions = unit.labels.text("quality-scenarios.fitness-functions");
    const failurePath = unit.labels.text("quality-scenarios.failure-path");
    const unlisted = chapter.scenarios
      .filter(
        (scenario) =>
          !scenario.withdrawn &&
          !fitnessRows.some(
            (row) =>
              row.goalNumber === scenario.goalNumber && row.scenarios.includes(scenario.number),
          ),
      )
      .map((scenario) =>
        finding(`${scenario.id} is in no ${functions} row of its goal's section`, {
          file,
          line: scenario.line,
        }),
      );
    const noPath = fitnessRows
      .filter((row) => row.failurePath === "")
      .map((row) =>
        finding(`the ${functions} row "${row.fitnessFunction}" has no ${failurePath}`, {
          file,
          line: row.line,
        }),
      );
    return [...unlisted, ...noPath];
  },
});
