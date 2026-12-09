/** CR-QG-01 No quality goals in a Subsystem documentation. */
import { qualityGoals } from "../../domain/index.js";
import { defineRule } from "../rule.js";

const LISTS_ONLY = "it only lists the goals it helps meet";

export default defineRule({
  id: "CR-QG-01",
  severity: "error",
  title: "No quality goals in a Subsystem documentation",
  owner: "arc42-quality-goals",
  check({ unit, finding }) {
    if (unit.record.mode !== "subsystem") return [];
    const { section, blocks, chapter10 } = qualityGoals(unit);
    return [
      ...blocks.map(({ id, name, line }) =>
        finding(
          `Subsystem documentation holds a quality goal block (\`${id} ${name}\`); ${LISTS_ONLY}`,
          {
            file: section?.file ?? null,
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
