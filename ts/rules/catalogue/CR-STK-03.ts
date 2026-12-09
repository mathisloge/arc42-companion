/** CR-STK-03 No email address in a row. */
import { stakeholders } from "../../domain/index.js";
import { defineRule } from "../rule.js";

/** A team handle such as `@shop/ops-team` has no domain, so it is not an address. */
const EMAIL = /[\p{L}\p{N}_.%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/u;

export default defineRule({
  id: "CR-STK-03",
  severity: "warning",
  title: "No email address in a row",
  owner: "arc42-stakeholders",
  skipsOn: ["1.3"],
  check({ unit, finding }) {
    const { section, rows, systemRows } = stakeholders(unit);
    if (section === null) return [];
    const contact = unit.labels.text("stakeholders.contact");
    const defined = rows
      .filter(({ cells }) => EMAIL.test(cells.join(" ")))
      .map((row) => {
        const who = row.id === "" ? "stakeholder row" : `stakeholder \`${row.id}\``;
        const message = `${who} contains an email address; write a team handle in ${contact} instead`;
        return finding(message, { file: section.file, line: row.line });
      });
    const referred = systemRows
      .filter(({ cells }) => EMAIL.test(cells.join(" ")))
      .map((row) => {
        const message = `${unit.labels.text("stakeholders.system")} row \`${row.stakeholder}\` contains an email address`;
        return finding(message, { file: section.file, line: row.line });
      });
    return [...defined, ...referred];
  },
});
