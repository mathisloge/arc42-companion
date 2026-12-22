/**
 * CR-STY-31 `styled` but the stylesheet is not referenced (ADR 0025). Applies only when the
 * unit's own Setup record says `site.presentation: styled` and its build file is readable:
 * the Antora playbook its `site.playbook` names (`ui.supplemental_files`), or the nearest
 * `mkdocs.yml` from the unit folder up to the repository root (`extra_css`). Other
 * generators are not decided. Not run for a Subsystem documentation under Antora: the
 * system's playbook publishes it and carries the stylesheet, so the rule checks that playbook on
 * the System documentation. Reported at the `site.presentation` line.
 */
import { entryStylesheet } from "../../domain/index.js";
import { defineRule, RECORD_NAME } from "../rule.js";

export default defineRule({
  id: "CR-STY-31",
  severity: "info",
  title: "`styled` but the stylesheet is not referenced",
  owner: "arc42-setup",
  check({ unit, finding }) {
    const { record } = unit;
    if (record.mode === "subsystem" && record.site.kind === "antora") return [];
    const { styled, line, buildFile } = entryStylesheet(unit);
    if (!styled || buildFile === null || buildFile.references) return [];
    return [
      finding(
        `site.presentation is styled, but ${buildFile.shown} lists no arc42-entries.css in ${buildFile.field}: the site shows Entries plain`,
        { file: RECORD_NAME, line },
      ),
    ];
  },
});
