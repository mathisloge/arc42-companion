/** CR-STK-06 Major stakeholders not recorded. */
import { stakeholders } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-STK-06",
  severity: "info",
  title: "Major stakeholders not recorded",
  owner: "arc42-stakeholders",
  skipsOn: ["1.3"],
  check({ unit, finding }) {
    const { section, rows, systemRows, majorRecorded } = stakeholders(unit);
    // Without a stakeholder table, 1.3 is not yet written or not in plugin form.
    if (section === null || rows.length === 0 || majorRecorded) return [];
    // A subsystem has no quality goals, so it records no Major stakeholders. A unit without a
    // Setup record is detected as single-repo, so its 1.3 form tells.
    if (unit.record.mode === "subsystem" || systemRows.length > 0) return [];
    const approval = unit.labels.text("stakeholders.approval-relevance");
    const major = unit.labels.text("stakeholders.major");
    const message = `no ${approval} column and no ${major} line: the Major stakeholders are not recorded`;
    return [finding(message, section)];
  },
});
