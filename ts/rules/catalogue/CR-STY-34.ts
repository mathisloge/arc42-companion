/**
 * CR-STY-34 Subsystem records a diagram style it ignores (ADR 0029). Under Antora a Subsystem
 * documentation's style file is its System documentation's, so a `diagram_style` in its own
 * record, which records written before ADR 0029 may hold, is ignored and reported at its
 * line. The schema still accepts it.
 */
import { defineRule, RECORD_NAME } from "../rule.js";

export default defineRule({
  id: "CR-STY-34",
  severity: "info",
  title: "Subsystem records a diagram style it ignores",
  owner: "arc42-setup",
  check({ unit, finding }) {
    const { record } = unit;
    if (record.mode !== "subsystem" || record.site.kind !== "antora") return [];
    if (record.diagram_style === undefined) return [];
    return [
      finding(
        "diagram_style is ignored in a Subsystem documentation: its style file is the system's. Run arc42-setup Revise to remove it.",
        { file: RECORD_NAME, line: unit.recordFile?.lineOf("diagram_style") ?? 1 },
      ),
    ];
  },
});
