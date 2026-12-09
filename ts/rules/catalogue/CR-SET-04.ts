/**
 * CR-SET-04 Subsystem has chapters 1, 3 and 5.
 *
 * A chapter that is Not yet written passes: it needs its page, not content. A unit without
 * a valid Setup record runs on detected values, whose mode is a guess, so the rule leaves
 * it out.
 */
import { defineRule, RECORD_NAME } from "../rule.js";

const REQUIRED = ["1", "3", "5"] as const;

export default defineRule({
  id: "CR-SET-04",
  severity: "error",
  title: "Subsystem has chapters 1, 3, 5",
  owner: "arc42-setup",
  check({ unit, finding }) {
    const file = unit.recordFile;
    const record = file?.valid;
    if (file === null || record?.mode !== "subsystem") return [];
    return REQUIRED.flatMap((key) => {
      const entry = record.chapters[key];
      let problem: string;
      if (entry === "absent") problem = "which is absent";
      else if (unit.page(unit.chapterPageName(entry)) === null) {
        problem = `but page ${entry.page} does not exist`;
      } else return [];
      const message = `a Subsystem documentation requires chapter ${key}, ${problem}`;
      return [finding(message, { file: RECORD_NAME, line: file.lineOf("chapters", key) })];
    });
  },
});
