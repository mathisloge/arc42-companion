/**
 * CR-SOL-09 *Why* repeats ADR text (heuristic). An Approach's *Why* paragraph shares a run of
 * at least `RUN` words with a paragraph of the body of an ADR its *Details* links, words
 * compared as in CR-BP-01. One Finding per Approach and ADR, at the *Why*. Skipped while
 * chapter 4 or 9 is Not yet written.
 */
import { approaches, wordRuns } from "../../domain/index.js";
import { defineRule } from "../rule.js";

/** The shortest run of shared words that makes a *Why* a restatement. */
const RUN = 8;

export default defineRule({
  id: "CR-SOL-09",
  severity: "info",
  title: "*Why* repeats ADR text",
  owner: "arc42-decisions",
  skipsOn: ["4", "9"],
  check({ unit, finding }) {
    const found = approaches(unit);
    if (found === null) return [];
    return found.approaches.flatMap(({ id, why, detailLinks }) => {
      if (why === null) return [];
      const own = wordRuns(why.words, RUN);
      return detailLinks.flatMap(({ adr, adrParagraphs }) => {
        const repeats = adrParagraphs.some((words) =>
          [...wordRuns(words, RUN)].some((run) => own.has(run)),
        );
        if (adr === null || !repeats) return [];
        const message = `${id}'s Why repeats the text of ${adr.id}; link the detail instead of restating it`;
        return [finding(message, { file: found.file, line: why.line })];
      });
    });
  },
});
