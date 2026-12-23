/**
 * CR-SOL-08 Ranked goal served by no Approach (ADR 0013). One Finding per ranked goal of 1.2
 * that no Approach's *Serves* cites, at chapter 4's heading. A Subsystem documentation defines
 * no goals and is not checked. Skipped while chapter 4 or 1.2 is Not yet written.
 */
import { approaches, qualityGoals } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-SOL-08",
  severity: "info",
  title: "Ranked goal served by no Approach",
  owner: "arc42-decisions",
  skipsOn: ["4", "1.2"],
  check({ unit, finding }) {
    const found = approaches(unit);
    const goals = qualityGoals(unit);
    if (unit.record.mode === "subsystem" || found === null || goals === null) return [];
    const served = new Set(
      found.approaches.flatMap(({ servesIds }) =>
        servesIds.filter(({ kind }) => kind === "goal").map(({ number }) => number),
      ),
    );
    return goals.ranked
      .filter(({ number }) => !served.has(number))
      .map(({ id }) =>
        finding(`ranked goal ${id} is served by no Approach`, {
          file: found.file,
          line: found.line,
        }),
      );
  },
});
