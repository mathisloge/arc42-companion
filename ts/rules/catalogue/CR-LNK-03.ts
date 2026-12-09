/**
 * CR-LNK-03 Subsystem chapter 5 links up to a system level-1 entry. Applies to the up-link
 * stub even while the subsystem's chapter 5 is Not yet written. It is decided only once the
 * System documentation is reached (CR-LNK-08 otherwise).
 */
import { upLink, upLinkProblem } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-LNK-03",
  severity: "error",
  title: "Subsystem chapter 5 links up to a system level-1 entry",
  owner: "arc42-setup",
  check({ unit, finding }) {
    const chapter = unit.chapter("5");
    if (unit.record.mode !== "subsystem" || chapter === null) return [];
    const link = upLink(unit);
    if (link === null) {
      const message = "chapter 5 has no up-link to a level-1 entry in the System documentation";
      return [finding(message, { file: chapter.pageName, line: chapter.heading.line })];
    }
    const problem = upLinkProblem(unit, link);
    if (problem === null) return [];
    const message =
      `up-link ${link.text} does not resolve to a level-1 entry in the System` +
      ` documentation's chapter 5: ${problem}`;
    return [finding(message, { file: link.file, line: link.line })];
  },
});
