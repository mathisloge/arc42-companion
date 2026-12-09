/**
 * CR-CON-01 CON ids unique and never reused. Counts every constraint of chapter 2, the
 * Lifted constraints list included; ids are compared by number. Skipped while chapter 2 is
 * Not yet written.
 */
import { constraints } from "../../domain/index.js";
import { defineRule, repeats } from "../rule.js";

export default defineRule({
  id: "CR-CON-01",
  severity: "error",
  title: "CON ids unique and never reused",
  owner: "arc42-constraints",
  skipsOn: ["2"],
  check({ unit, finding }) {
    const chapter = constraints(unit);
    if (chapter === null) return [];
    return repeats(chapter.constraints, ({ number }) => number).map(({ item, first }) => {
      const which = item.lifted ? " of a lifted constraint" : "";
      const message =
        `CON id \`${item.id}\`${which} is already used by \`${first.id}\`` +
        ` at ${chapter.file}:${first.line}`;
      return finding(message, { file: chapter.file, line: item.line });
    });
  },
});
