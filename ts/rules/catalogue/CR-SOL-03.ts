/**
 * CR-SOL-03 Subsystem *Serves* only goals in its 1.2 (ADR 0002). An Approach of a Subsystem
 * documentation cites a QG id that the subsystem's 1.2 does not list. Skipped while chapter 4
 * is Not yet written; applies while 1.2 is Not yet written (it lists no goal then); not
 * decided while 1.2 is written but not in plugin form.
 */
import { approaches, chapter, qualityGoals } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-SOL-03",
  severity: "error",
  title: "Subsystem *Serves* only goals in its 1.2",
  owner: "arc42-decisions",
  skipsOn: ["4"],
  check({ unit, finding }) {
    if (unit.record.mode !== "subsystem") return [];
    if (chapter(unit, "1.2").availability === "not-in-form") return [];
    const found = approaches(unit);
    if (found === null) return [];
    const listed = new Set(qualityGoals(unit).helpsMeet.map(({ number }) => number));
    return found.approaches.flatMap(({ id, serves, servesIds }) =>
      servesIds
        .filter((served) => served.kind === "goal" && !listed.has(served.number))
        .map((served) =>
          finding(`${id} serves ${served.id}, which the subsystem's 1.2 does not list`, {
            file: found.file,
            line: serves?.line ?? found.line,
          }),
        ),
    );
  },
});
