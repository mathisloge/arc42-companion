/**
 * CR-QG-12 ADR without a Winning goal. An ADR with no Winning goal field counts as one with
 * an empty field. Skipped while chapter 9 is Not yet written.
 */
import { decisions } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-QG-12",
  severity: "info",
  title: "ADR without a Winning goal",
  owner: "arc42-decisions",
  skipsOn: ["9"],
  check({ unit, finding }) {
    const chapter = decisions(unit);
    if (chapter === null) return [];
    return chapter.adrs
      .filter(({ winningGoal }) => (winningGoal?.value ?? "") === "")
      .map(({ id, file, line, winningGoal }) =>
        finding(`${id} has no Winning goal`, {
          file,
          line: winningGoal?.line ?? line,
        }),
      );
  },
});
