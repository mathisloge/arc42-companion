/**
 * CR-STY-16 Antora unit records no diagram style (ADR 0029). Once for a System or Single-repo
 * documentation under Antora whose Setup record has no `diagram_style`, whatever its diagrams
 * include, at `arc42.yml:1`. It reports the state the workspace calls not decided; it does not
 * make it. The message suggests the one `.d2` partial the diagrams include, when there is one.
 */
import { diagrams } from "../../domain/index.js";
import { defineRule, RECORD_NAME } from "../rule.js";

export default defineRule({
  id: "CR-STY-16",
  severity: "warning",
  title: "Antora unit records no diagram style",
  owner: "arc42-setup",
  check({ unit, finding }) {
    const { unread } = diagrams(unit).style;
    if (unread?.kind !== "unrecorded") return [];
    const message =
      unread.included === null
        ? "No diagram style recorded: run arc42-setup to record diagram_style."
        : `No diagram style recorded; the diagrams include ${unread.included}: run arc42-setup to record it as diagram_style.`;
    return [finding(message, { file: RECORD_NAME, line: 1 })];
  },
});
