/**
 * CR-SET-08 English Label fallback. Each English text is reported once per unit, at its
 * first occurrence, naming the Label keys that share it. The owner is the owner of the page
 * (check-rules.md section 1): the engine takes the chapter the text sits in, so a Label in
 * 1.2 to 1.4 on the page of chapter 1 goes to that section's skill.
 */
import { englishFallbacks } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

export default defineRule({
  id: "CR-SET-08",
  severity: "info",
  title: "Label written as English fallback in a non-English unit",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return englishFallbacks(unit).map(({ text, keys, file, line }) => {
      const noun = keys.length === 1 ? "Label" : "Labels";
      const message = `English text "${text}" of ${noun} ${keys.join(", ")}; labels: has no entry for it`;
      return finding(message, { file, line });
    });
  },
});
