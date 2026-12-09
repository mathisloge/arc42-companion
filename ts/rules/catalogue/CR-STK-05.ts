/**
 * CR-STK-05 Subsystem row references a system role. Without the System documentation the
 * rule is not decided.
 */
import { stakeholders, systemOf } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-STK-05",
  severity: "warning",
  title: "Subsystem row references a system role",
  owner: "arc42-stakeholders",
  skipsOn: ["1.3"],
  check({ unit, finding }) {
    const system = systemOf(unit);
    if (system === null) return [];
    const own = stakeholders(unit);
    const shared = stakeholders(system);
    if (own.section === null || shared.section === null) return [];
    const definedBySystem = new Set(shared.rows.map(({ id }) => id).filter((id) => id !== ""));
    const { file } = own.section;
    return own.rows
      .filter(({ id }) => definedBySystem.has(id))
      .map(({ id, line }) => {
        const message =
          `stakeholder \`${id}\` is defined in the System documentation's 1.3; ` +
          `reference it in ${unit.labels.text("stakeholders.system")} instead`;
        return finding(message, { file, line });
      });
  },
});
