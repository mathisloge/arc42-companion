/**
 * CR-STY-04 Avoid-list words.
 *
 * Each occurrence of an avoided word in prose, as the conventions view finds it: the Writing
 * guide's avoid list without its qualified rows and the Avoid cells of chapter 12 term
 * tables, each word with its replacement, one occurrence per place for the longest match.
 */
import { conventions } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

export default defineRule({
  id: "CR-STY-04",
  severity: "warning",
  title: "Avoid-list words",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return conventions(unit).occurrences.map(({ file, line, word, replacement }) =>
      finding(`"${word}" is on the avoid list; replacement: ${replacement}`, { file, line }),
    );
  },
});
