/**
 * CR-BP-01 Template echo: a sentence that only repeats its section's heading Label, or that
 * shares a run of words with that section's help text. The section is the innermost
 * chapter-map section the sentence sits in; it is skipped while Not yet written or Not
 * applicable. The help text is compared as written and with its parenthesised asides left
 * out, so a sentence copied from the help without them still matches.
 */
import { chapter, prose, STOP_WORDS, wordRuns, wordsIn } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

/** The shortest run of words shared with the help text that makes a sentence an echo. */
const HELP_RUN = 8;

const ASIDE = /\([^()]*\)/gu;

/** The Label key of a chapter-map key's heading: `chapter.3`, `section.1.4`. */
function headingKey(key: string): string {
  return key.includes(".") ? `section.${key}` : `chapter.${key}`;
}

export default defineRule({
  id: "CR-BP-01",
  severity: "warning",
  title: "Template echo",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    const { language } = unit.labels;
    const helpRuns = new Map<string, Set<string>>();
    const helpRunsOf = (key: string): Set<string> => {
      const known = helpRuns.get(key);
      if (known !== undefined) return known;
      const help = unit.labels.help(key);
      const found = new Set([
        ...wordRuns(wordsIn(help, language), HELP_RUN),
        ...wordRuns(wordsIn(help.replace(ASIDE, " "), language), HELP_RUN),
      ]);
      helpRuns.set(key, found);
      return found;
    };
    return prose(unit).sentences.flatMap(({ page, line, text, words, section }) => {
      if (section === null) return [];
      const { availability } = chapter(unit, section);
      if (availability === "not-yet-written" || availability === "not-applicable") return [];
      const where = { file: page, line };
      const heading = unit.labels.text(headingKey(section));
      const headingWords = new Set(wordsIn(heading, language));
      const own = words.filter((word) => !STOP_WORDS.has(word));
      if (own.length > 0 && own.every((word) => headingWords.has(word))) {
        return [
          finding(`template echo, only the words of the heading "${heading}": "${text}"`, where),
        ];
      }
      const help = helpRunsOf(section);
      if ([...wordRuns(words, HELP_RUN)].some((run) => help.has(run))) {
        return [
          finding(`template echo, copied from the help text of ${section}: "${text}"`, where),
        ];
      }
      return [];
    });
  },
});
