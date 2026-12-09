/**
 * CR-STY-03 Subsystem style copy matches, or partial resolves (ADR 0006).
 *
 * A subsystem that keeps a copy of its system's style file has it compared with the
 * system's. A subsystem whose diagrams include the system component's partial has each
 * include's target checked, when its component is one the playbook's content sources lead
 * to. A system that cannot be reached is not decided here.
 */
import { diagrams, firstDifference, stripCopyHeader } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-STY-03",
  severity: "error",
  title: "Subsystem style copy matches, or partial resolves",
  owner: "arc42-setup",
  check({ unit, finding }) {
    if (unit.record.mode !== "subsystem") return [];
    const { sharing } = diagrams(unit).style;
    if (sharing.kind === "partial") {
      return sharing.missingPartials.map(({ diagram, target }) =>
        finding(
          `the style partial ${target} does not exist`,
          diagram.source.at(diagram.styleInclude?.number ?? diagram.source.line),
        ),
      );
    }
    const { own, system } = sharing;
    // No copy to compare, or no system reached.
    if (own?.file == null || system === null) return [];
    const copy = stripCopyHeader(own.lines);
    const index = firstDifference(copy, system.lines);
    if (index === null) return [];
    const line = Math.min(
      own.lines.length - copy.length + index + 1,
      Math.max(own.lines.length, 1),
    );
    return [
      finding(`the copy differs from the system's ${system.file} at its line ${index + 1}`, {
        file: own.file,
        line,
      }),
    ];
  },
});
