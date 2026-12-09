/**
 * CR-LNK-07 Superseded by resolves and forms no cycle. Skipped while chapter 9 is Not yet
 * written. A field that names no ADR id resolves to none; a cycle is reported once, at the
 * Superseded by field of its first ADR.
 */
import { decisions } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-LNK-07",
  severity: "error",
  title: "Superseded by resolves and forms no cycle",
  owner: "arc42-decisions",
  skipsOn: ["9"],
  check({ unit, finding }) {
    const chapter = decisions(unit);
    if (chapter === null) return [];
    const known = new Set(chapter.adrs.map(({ key }) => key));
    const unresolved = chapter.adrs.flatMap(({ id, file, supersededBy, supersededByIds }) => {
      if (supersededBy === null || supersededBy.value === "") return [];
      const at = { file, line: supersededBy.line };
      if (supersededByIds.length === 0)
        return [finding(`${id}'s Superseded by names no ADR id`, at)];
      return supersededByIds
        .filter(({ key }) => !known.has(key))
        .map((cited) =>
          finding(`${id} is superseded by ${cited.id}, which is not an ADR of the unit`, at),
        );
    });
    const cycles = chapter.supersessionCycles.map((cycle) => {
      const [first] = cycle;
      const at = {
        file: first?.file ?? chapter.file,
        line: first?.supersededBy?.line ?? chapter.line,
      };
      const path = [...cycle, ...cycle.slice(0, 1)].map(({ id }) => id).join(" > ");
      return finding(`Superseded by forms a cycle: ${path}`, at);
    });
    return [...unresolved, ...cycles];
  },
});
