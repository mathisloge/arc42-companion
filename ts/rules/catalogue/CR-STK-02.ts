/** CR-STK-02 Row has role, concerns and expectations. */
import { stakeholders } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-STK-02",
  severity: "warning",
  title: "Row has role, concerns and expectations",
  owner: "arc42-stakeholders",
  skipsOn: ["1.3"],
  check({ unit, finding }) {
    const { section, rows, systemRows } = stakeholders(unit);
    if (section === null) return [];
    const label = (key: string): string => unit.labels.text(key);
    const defined = rows.flatMap((row) => {
      const missing = [
        [label("stakeholders.role"), row.role],
        [label("stakeholders.concerns"), row.concerns],
        [label("stakeholders.expectations"), row.expectations],
      ].flatMap(([name, text]) => (text === "" ? [name] : []));
      if (missing.length === 0) return [];
      const who = row.id === "" ? "stakeholder row" : `stakeholder \`${row.id}\``;
      return [
        finding(`${who} has no ${missing.join(", ")}`, { file: section.file, line: row.line }),
      ];
    });
    const referred = systemRows.flatMap((row) => {
      if (row.concernsHere !== "" || row.expectationsHere !== "") return [];
      const message =
        `${label("stakeholders.system")} row \`${row.stakeholder}\` has neither ` +
        `${label("stakeholders.concerns-here")} nor ${label("stakeholders.expectations-here")}`;
      return [finding(message, { file: section.file, line: row.line })];
    });
    return [...defined, ...referred];
  },
});
