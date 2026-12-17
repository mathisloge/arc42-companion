/**
 * CR-STY-33 AsciiDoc unit has no style file (ADR 0029). An AsciiDoc diagram takes its style
 * only through an include, so an AsciiDoc unit whose style file does not exist publishes its
 * diagrams unstyled. Reported once for the unit: in a plain setup at `arc42.yml:1` (a unit on
 * detected values at its chapter 1 heading), under Antora at the `diagram_style` line. A
 * recorded `none` names no partial and gets a message of its own. It reports the state the
 * workspace calls not decided; it does not make it.
 */
import { diagrams } from "../../domain/index.js";
import { defineRule, RECORD_NAME } from "../rule.js";

export default defineRule({
  id: "CR-STY-33",
  severity: "warning",
  title: "AsciiDoc unit has no style file",
  owner: "arc42-setup",
  check({ unit, finding }) {
    const { unread } = diagrams(unit).style;
    const recorded = {
      file: RECORD_NAME,
      line: unit.recordFile?.lineOf("diagram_style") ?? 1,
    };
    if (unread?.kind === "recorded-none") {
      return [
        finding(
          "diagram_style: none is no longer a value; run arc42-setup Revise to record the style partial.",
          recorded,
        ),
      ];
    }
    if (unread?.kind !== "no-file") return [];
    if (unit.record.site.kind === "antora") {
      const name = unit.record.diagram_style ?? "";
      return [
        finding(`No style file: no partial ${name} in this component; run arc42-setup.`, recorded),
      ];
    }
    const at = unit.recordFile === null ? unit.location : { file: RECORD_NAME, line: 1 };
    return [
      finding(`No style file: ${unread.file} does not exist; run arc42-setup to write it.`, at),
    ];
  },
});
