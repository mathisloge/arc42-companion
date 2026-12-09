/**
 * CR-CON-03 Every Shapes id exists. An ADR id a summary row's Shapes cell cites must be
 * defined in chapter 9, a QG id in 1.2 or chapter 10 (for a subsystem, also its System
 * documentation's); `—` cites nothing. Not decided for an id whose chapter is written but
 * not in plugin form, or a goal of an unreached System documentation. Skipped while chapter 2
 * is Not yet written.
 */
import { constraints, definesAdr, definesGoal } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-CON-03",
  severity: "error",
  title: "Every Shapes id exists",
  owner: "arc42-constraints",
  skipsOn: ["2"],
  check({ unit, finding }) {
    const chapter = constraints(unit);
    if (chapter === null) return [];
    return chapter.constraints.flatMap(({ id, row }) => {
      if (row === null) return [];
      const at = { file: chapter.file, line: row.line };
      return [
        ...row.adrs
          .filter((adr) => definesAdr(unit, adr.key) === false)
          .map((adr) =>
            finding(`${id}'s Shapes cites ${adr.id}, which chapter 9 does not define`, at),
          ),
        ...row.goals
          .filter((goal) => definesGoal(unit, goal.number) === false)
          .map((goal) =>
            finding(
              `${id}'s Shapes cites ${goal.id}, which neither 1.2 nor chapter 10 defines`,
              at,
            ),
          ),
      ];
    });
  },
});
