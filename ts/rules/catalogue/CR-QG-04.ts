/** CR-QG-04 At most five ranked goals (ADR 0013). */
import { qualityGoals } from "../../domain/index.js";
import { defineRule } from "../rule.js";

const MOST = 5;

export default defineRule({
  id: "CR-QG-04",
  severity: "warning",
  title: "At most five ranked goals",
  owner: "arc42-quality-goals",
  skipsOn: ["1.2"],
  check({ unit, finding }) {
    const goals = qualityGoals(unit);
    const firstOver = goals?.ranked[MOST];
    if (goals === null || unit.record.mode === "subsystem" || firstOver === undefined) return [];
    const message = `${goals.ranked.length} ranked goals; the most is ${MOST}`;
    return [finding(message, { file: goals.file, line: firstOver.line })];
  },
});
