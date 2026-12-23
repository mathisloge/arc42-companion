/**
 * CR-QG-01 No quality goals in a Subsystem documentation. A goal block in a 1.2 that is Not yet
 * written or not in plugin form is reported too, so both chapters are read as written.
 */
import { qualityGoals, scenarios } from "../../domain/index.js";
import { defineRule } from "../rule.js";

const LISTS_ONLY = "it only lists the goals it helps meet";

export default defineRule({
  id: "CR-QG-01",
  severity: "error",
  title: "No quality goals in a Subsystem documentation",
  owner: "arc42-quality-goals",
  check({ unit, finding }) {
    if (unit.record.mode !== "subsystem") return [];
    const goals = qualityGoals.asWritten(unit);
    const chapter10 = scenarios.asWritten(unit);
    return [
      ...(goals?.blocks ?? []).map(({ id, name, line }) =>
        finding(
          `Subsystem documentation holds a quality goal block (\`${id} ${name}\`); ${LISTS_ONLY}`,
          {
            file: goals?.file ?? null,
            line,
          },
        ),
      ),
      ...(chapter10?.goals ?? []).map(({ id, name, line }) =>
        finding(
          `Subsystem documentation holds a further quality goal block (\`${id} ${name}\`); ${LISTS_ONLY}`,
          { file: chapter10?.file ?? null, line },
        ),
      ),
    ];
  },
});
