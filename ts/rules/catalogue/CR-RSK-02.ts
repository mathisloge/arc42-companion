/**
 * CR-RSK-02 Kind, Priority and Status hold allowed values. One Finding per Risk item, listing
 * every field that is missing or holds a value outside its vocabulary. Values go through the
 * field normaliser and are compared without case; the status is the text before the first
 * `:`. Skipped while chapter 11 is Not yet written.
 */
import { risks, RISK_VALUES } from "../../domain/index.js";
import { defineRule } from "../rule.js";

/** `a, b or c`. */
function either(values: readonly string[]): string {
  return `${values.slice(0, -1).join(", ")} or ${values.at(-1) ?? ""}`;
}

export default defineRule({
  id: "CR-RSK-02",
  severity: "error",
  title: "Kind, Priority and Status hold allowed values",
  owner: "arc42-risks",
  skipsOn: ["11"],
  check({ unit, finding }) {
    const chapter = risks(unit);
    if (chapter === null) return [];
    const fields = ["kind", "priority", "status"] as const;
    return chapter.items.flatMap((item) => {
      const problems = fields.flatMap((name) => {
        const label = unit.labels.text(`risk.${name}`);
        const value = item[name];
        const allowed: readonly string[] = RISK_VALUES[name];
        if (value === null) return [`no ${label}`];
        if (allowed.includes(value)) return [];
        return [`${label} "${value}" is not ${either(allowed)}`];
      });
      if (problems.length === 0) return [];
      return [
        finding(`${item.id}: ${problems.join("; ")}`, { file: chapter.file, line: item.line }),
      ];
    });
  },
});
