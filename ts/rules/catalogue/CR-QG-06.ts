/**
 * CR-QG-06 Every Major stakeholder served or has a reason (ADR 0013). A subsystem has no goals
 * and records no Major stakeholders; without a record of them CR-STK-06 reports why. While 1.2
 * is Not yet written the rule is skipped, so an early document passes with no warnings (ADR
 * 0013); written but not in plugin form, its goals cannot be read and the rule is skipped too.
 */
import { qualityGoals, stakeholders } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-QG-06",
  severity: "warning",
  title: "Every Major stakeholder served or has a reason",
  owner: "arc42-quality-goals",
  skipsOn: ["1.3", "1.2"],
  check({ unit, finding }) {
    const roles = stakeholders(unit);
    const goals = qualityGoals(unit);
    if (unit.record.mode === "subsystem" || roles === null || goals === null) return [];
    if (!roles.majorRecorded) return [];
    const { file, line, ranked, reasons } = goals;
    const served = new Set(ranked.flatMap((goal) => goal.serves));
    const explained = new Set(reasons.flatMap((reason) => reason.ids));
    return [...new Set(roles.majorIds)]
      .filter((major) => !served.has(major) && !explained.has(major))
      .map((major) =>
        finding(
          `Major stakeholder \`${major}\` is served by no ranked goal and has no reason line under the 1.2 overview`,
          { file, line },
        ),
      );
  },
});
