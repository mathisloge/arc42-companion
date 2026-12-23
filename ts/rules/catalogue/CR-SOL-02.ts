/**
 * CR-SOL-02 Every *Serves* id exists. A QG id must be a ranked goal of the unit's 1.2, a CON
 * id a constraint of its chapter 2 that is not lifted (in a Subsystem documentation, also one
 * of the System documentation's chapter 2). A subsystem's QG ids are CR-SOL-03's. Not decided
 * while 1.2 or chapter 2 is written but not in plugin form, nor for a CON id while the System
 * documentation is out of reach. Skipped while chapter 4 is Not yet written; applies while
 * 1.2 or chapter 2 is Not yet written (they define no id then).
 */
import { approaches, definesConstraint, qualityGoals, undecided } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-SOL-02",
  severity: "error",
  title: "Every *Serves* id exists",
  owner: "arc42-decisions",
  skipsOn: ["4"],
  check({ unit, finding }) {
    const found = approaches(unit);
    if (found === null) return [];
    const subsystem = unit.record.mode === "subsystem";
    const goalsDecided = !undecided(unit, "1.2");
    // A goal heading left in a Not yet written 1.2 still defines its goal.
    const ranked = new Set(
      (qualityGoals.asWritten(unit)?.ranked ?? []).map(({ number }) => number),
    );
    const conWhere = subsystem
      ? "neither chapter 2 nor the System documentation's chapter 2 defines"
      : "chapter 2 does not define";
    return found.approaches.flatMap(({ id, serves, servesIds }) =>
      servesIds.flatMap((served) => {
        const at = { file: found.file, line: serves?.line ?? found.line };
        if (served.kind === "goal") {
          if (subsystem || !goalsDecided || ranked.has(served.number)) return [];
          return [finding(`${id}'s Serves cites ${served.id}, which 1.2 does not define`, at)];
        }
        if (definesConstraint(unit, served.number) !== false) return [];
        return [finding(`${id}'s Serves cites ${served.id}, which ${conWhere}`, at)];
      }),
    );
  },
});
