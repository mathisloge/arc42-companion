/**
 * CR-QG-09 Subsystem 1.2 cites existing system goals. Without the System documentation the
 * rule is not decided (CR-LNK-08 reports it).
 */
import { qualityGoals, systemOf } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-QG-09",
  severity: "error",
  title: "Subsystem 1.2 cites existing system goals",
  owner: "arc42-quality-goals",
  skipsOn: ["1.2"],
  check({ unit, finding }) {
    const system = systemOf(unit);
    const { section, helpsMeet } = qualityGoals(unit);
    if (system === null || section === null) {
      return [];
    }
    const { defined } = qualityGoals(system);
    return helpsMeet
      .filter((cited) => !defined.has(cited.number))
      .map(({ id, line }) =>
        finding(`${id} is not defined as a ranked or further goal in the System documentation`, {
          file: section.file,
          line,
        }),
      );
  },
});
