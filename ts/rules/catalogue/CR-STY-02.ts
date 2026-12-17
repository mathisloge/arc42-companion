/**
 * CR-STY-02 Classes and legend entries match one to one.
 *
 * The legend is the Diagram guide's table in the unit's 1.4 section. A Subsystem
 * documentation has none of its own (its 1.4 links to the system's), so it is not checked;
 * nor is a unit with no legend: the Diagram guide is optional, and an AsciiDoc unit has a
 * style file without it (ADR 0029).
 */
import { conventions, diagrams } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-STY-02",
  severity: "error",
  title: "Classes and legend entries match one to one",
  owner: "arc42-setup",
  check({ unit, finding }) {
    const style = diagrams(unit).style.style;
    // No own style file, so nothing to match; no 1.4, so no Diagram guide.
    if (unit.record.mode === "subsystem" || style?.file == null) return [];
    const { guide, legend } = conventions(unit);
    if (!guide || legend === null) return [];
    const entries = new Map<string, number[]>(); // class → lines of its legend rows
    for (const { name, line } of legend.entries) {
      entries.set(name, [...(entries.get(name) ?? []), line]);
    }
    const file = style.file;
    const found = [...style.classes].flatMap(([name, line]) => {
      const rows = entries.get(name) ?? [];
      if (rows.length === 0)
        return [finding(`class "${name}" has no legend entry`, { file, line })];
      if (rows.length > 1) {
        return [
          finding(`class "${name}" has ${rows.length} legend entries`, {
            file: legend.page,
            line: rows[1] ?? 0,
          }),
        ];
      }
      return [];
    });
    for (const [name, rows] of entries) {
      if (!style.classes.has(name)) {
        found.push(
          finding(`legend entry "${name}" names no class of ${file}`, {
            file: legend.page,
            line: rows[0] ?? 0,
          }),
        );
      }
    }
    return found;
  },
});
