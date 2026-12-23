/**
 * CR-RSK-05 Open Headline scenario named by no risk item (ADR 0013). A ranked goal's
 * Headline scenario with State `open` is reported at its heading when no Risk item that is
 * not `closed` links that scenario (`qs-<n>`) or its goal (`qg-<n>`) anywhere in its block.
 * A Subsystem documentation has no ranked goals and is not checked. Skipped while chapter
 * 11, chapter 10 or 1.2 is Not yet written.
 */
import { qualityGoals, risks, scenarios } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-RSK-05",
  severity: "info",
  title: "Open Headline scenario named by no risk item",
  owner: "arc42-risks",
  skipsOn: ["11", "10", "1.2"],
  check({ unit, finding }) {
    const chapter10 = scenarios(unit);
    const chapter11 = risks(unit);
    const goals = qualityGoals(unit);
    if (chapter10 === null || chapter11 === null || goals === null) return [];
    if (unit.record.mode === "subsystem") return [];
    const live = chapter11.items.filter((item) => item.status !== "closed");
    const linksGoal = (number: number): boolean =>
      live.some(({ linkedGoals }) => linkedGoals.has(number));
    const linksScenario = (number: number): boolean =>
      live.some(({ linkedScenarios }) => linkedScenarios.has(number));
    const seen = new Set<number>();
    return goals.ranked.flatMap((goal) => {
      if (seen.has(goal.number)) return [];
      seen.add(goal.number);
      const headline = chapter10.scenarios.find(
        (scenario) =>
          !scenario.withdrawn && scenario.goalNumber === goal.number && scenario.headline,
      );
      if (headline?.state?.kind !== "open") return [];
      if (linksScenario(headline.number) || linksGoal(goal.number)) return [];
      const label = unit.labels.text("scenario.headline");
      const message = `${headline.id}, the ${label} scenario of ${goal.id}, is open, and no risk item links it or ${goal.id}`;
      return [finding(message, { file: chapter10.file, line: headline.line })];
    });
  },
});
