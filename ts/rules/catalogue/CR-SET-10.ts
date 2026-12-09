/**
 * CR-SET-10 Custom ADR template file exists and holds the chapter 9 fields. Applies only
 * when the unit's effective `adr_template` is a path. Its own path is reported at the
 * `adr_template` line; an inherited one only when the System documentation is not a unit
 * of this run (its own check reports it otherwise), at `arc42.yml:1`. Not decided while the
 * System documentation is out of reach, nor for a unit running on detected values. A path
 * to a file that is no page (neither Markdown nor AsciiDoc) is reported as such, with no
 * field list.
 */
import { adrTemplate } from "../../domain/index.js";
import { defineRule, RECORD_NAME } from "../rule.js";

export default defineRule({
  id: "CR-SET-10",
  severity: "error",
  title: "Custom ADR template file exists and holds the chapter 9 fields",
  owner: "arc42-setup",
  check({ unit, finding }) {
    const custom = adrTemplate(unit).custom;
    if (unit.detected || custom === null || (custom.from === "system" && custom.inRun)) return [];
    const own = custom.from === "own";
    const name = `the custom ADR template ${custom.path}${own ? "" : " inherited from the System documentation"}`;
    const at = {
      file: RECORD_NAME,
      line: own ? (unit.recordFile?.lineOf("adr_template") ?? 1) : 1,
    };
    if (!custom.exists) return [finding(`${name} does not exist`, at)];
    if (custom.page === null) {
      return [finding(`${name} is not a Markdown or AsciiDoc file`, at)];
    }
    if (custom.missingFields.length === 0) return [];
    return [finding(`${name} lacks the fields ${custom.missingFields.join(", ")}`, at)];
  },
});
