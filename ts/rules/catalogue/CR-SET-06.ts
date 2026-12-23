/**
 * CR-SET-06 Chapter not in plugin form. Once per written chapter that a Check rule parses
 * and whose section lacks the elements of its strict form; the rules that parse the chapter
 * skip it (`chapterReader`). Found on the chapter's heading, naming the skill whose Sharpen mode
 * converts it, or the user. An ADR page not in plugin form is reported at its title
 * (documentation-structure.md section 12, ADR pages).
 */
import { notInForm } from "../../domain/index.js";
import { defineRule, ownerOfChapter, OWNING_SKILL } from "../rule.js";

export default defineRule({
  id: "CR-SET-06",
  severity: "info",
  title: "Chapter not in plugin form",
  owner: OWNING_SKILL,
  check({ unit, finding }) {
    return notInForm(unit).map((place) => {
      const owner = ownerOfChapter(place.key);
      const sharpen = "user" in owner ? "" : "; its Sharpen mode converts it";
      const what =
        place.kind === "chapter"
          ? `chapter ${place.key} is not in plugin form`
          : `ADR page ${place.file} is not in plugin form: ${place.problem}`;
      return finding(`${what}${sharpen}`, { file: place.file, line: place.line, owner });
    });
  },
});
