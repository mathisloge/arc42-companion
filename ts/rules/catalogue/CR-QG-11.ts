/** CR-QG-11 Fewer than three ranked goals (ADR 0013). */
import { qualityGoals } from "../../domain/index.js";
import { defineRule } from "../rule.js";

const FEWEST = 3;

export default defineRule({
  id: "CR-QG-11",
  severity: "info",
  title: "Fewer than three ranked goals",
  owner: "arc42-quality-goals",
  skipsOn: ["1.2"],
  check({ unit, finding }) {
    const { section, ranked } = qualityGoals(unit);
    const count = ranked.length;
    if (section === null || unit.record.mode === "subsystem" || count === 0 || count >= FEWEST) {
      return [];
    }
    const noun = count === 1 ? "ranked goal" : "ranked goals";
    const message = `${count} ${noun}; the aim is ${FEWEST} to 5`;
    return [finding(message, { file: section.file, line: section.line })];
  },
});
