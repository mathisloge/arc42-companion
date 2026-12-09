/**
 * CR-LNK-05 Deviation ADRs link an existing system item. A Subsystem documentation's ADR
 * with a Deviates from field must link a page or anchor of the System documentation; a field
 * with no such link counts as one that does not resolve. Skipped while chapter 9 is Not yet
 * written, and not decided while the System documentation is out of reach (CR-LNK-08).
 */
import { decisions, systemLinkProblem, systemOf } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-LNK-05",
  severity: "error",
  title: "Deviation ADRs link an existing system item",
  owner: "arc42-decisions",
  skipsOn: ["9"],
  check({ unit, finding }) {
    const chapter = decisions(unit);
    if (chapter === null || systemOf(unit) === null) return [];
    return chapter.adrs.flatMap(({ id, file, deviatesFrom, deviationLinks }) => {
      if (deviatesFrom === null || deviatesFrom.value === "") return [];
      const at = { file, line: deviatesFrom.line };
      if (deviationLinks.length === 0) {
        return [
          finding(
            `${id} has a Deviates from field with no link to an item of the System documentation`,
            at,
          ),
        ];
      }
      return deviationLinks.flatMap((link) => {
        const problem = systemLinkProblem(unit, link);
        if (problem === null) return [];
        const message = `${id} deviates from ${link.text}, which does not resolve in the System documentation: ${problem}`;
        return [finding(message, at)];
      });
    });
  },
});
