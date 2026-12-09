/**
 * CR-STY-32 Subsystem stylesheet copy matches (ADR 0025). A Subsystem documentation that
 * holds `arc42-entries.css` or `arc42-entries.js` where its style file sits has each
 * compared, LF-normalised, with its System documentation's file of that name; a file the
 * System documentation does not hold is no copy of it. Reported at the first line that
 * differs. Not decided while the System documentation is out of reach (CR-LNK-08).
 */
import { entryStylesheet, firstDifference } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-STY-32",
  severity: "error",
  title: "Subsystem stylesheet copy matches",
  owner: "arc42-setup",
  check({ unit, finding }) {
    if (unit.record.mode !== "subsystem") return [];
    return entryStylesheet(unit).copies.flatMap(({ file, name, lines, system }) => {
      if (system === null) {
        return [finding(`the System documentation holds no ${name} to copy`, { file, line: 1 })];
      }
      const index = firstDifference(lines, system.lines);
      if (index === null) return [];
      return [
        finding(`the copy differs from the system's ${name} at its line ${index + 1}`, {
          file,
          line: Math.min(index + 1, lines.length),
        }),
      ];
    });
  },
});
