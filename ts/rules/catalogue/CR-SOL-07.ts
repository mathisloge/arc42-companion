/**
 * CR-SOL-07 *Serves* includes a linked ADR's Winning goal. Every QG id of the Winning goal of
 * an ADR linked in *Details* must be cited by the Approach's *Serves*. Found at the *Serves*
 * field (the heading when there is none). Skipped while chapter 4 or 9 is Not yet written.
 */
import { approaches } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-SOL-07",
  severity: "warning",
  title: "*Serves* includes a linked ADR's Winning goal",
  owner: "arc42-decisions",
  skipsOn: ["4", "9"],
  check({ unit, finding }) {
    const found = approaches(unit);
    if (found === null) return [];
    return found.approaches.flatMap(({ id, line, serves, servesIds, detailLinks }) => {
      const served = new Set(servesIds.filter(({ kind }) => kind === "goal").map((s) => s.number));
      return detailLinks.flatMap(({ adr }) =>
        adr === null
          ? []
          : adr.goals
              .filter((goal) => !served.has(goal.number))
              .map((goal) =>
                finding(`${id}'s Serves lacks ${goal.id}, the Winning goal of ${adr.id}`, {
                  file: found.file,
                  line: serves?.line ?? line,
                }),
              ),
      );
    });
  },
});
