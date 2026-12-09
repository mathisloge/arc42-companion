/** CR-SET-03 Every chapter-map target exists, and the ADR folder `adr_pages` names. */
import { defineRule, RECORD_NAME } from "../rule.js";

export default defineRule({
  id: "CR-SET-03",
  severity: "error",
  title: "Every chapter-map target exists",
  owner: "arc42-setup",
  check({ unit, finding }) {
    const file = unit.recordFile;
    const record = file?.valid;
    // A detected chapter map points at what detection found.
    if (file === null || record == null) return [];
    const folder = unit.adrFolder;
    const missingFolder =
      folder === null || folder.exists
        ? []
        : [
            finding(`adr_pages: ${folder.shown} does not exist`, {
              file: RECORD_NAME,
              line: file.lineOf("adr_pages"),
            }),
          ];
    // The unit's chapter-map targets are the record's: the record is valid, so nothing was detected.
    const targets = unit.chapterTargets.flatMap(({ key, target: entry, pageName }) => {
      const page = unit.page(pageName);
      let problem: string;
      if (page === null) problem = `page ${entry.page} does not exist`;
      else if (!page.anchors.some((anchor) => anchor.id === entry.anchor)) {
        problem = `page ${entry.page} has no anchor ${entry.anchor}`;
      } else return [];
      const line = file.lineOf("chapters", key);
      return [finding(`chapter ${key}: ${problem}`, { file: RECORD_NAME, line })];
    });
    return [...targets, ...missingFolder];
  },
});
