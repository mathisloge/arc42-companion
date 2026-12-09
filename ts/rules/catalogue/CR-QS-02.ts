/**
 * CR-QS-02 QS ids unique and never reused. Counts withdrawn scenarios too, and compares ids
 * by number (`QS-2` and `QS-02` are the same id). The rule sees only the current document.
 */
import { scenarios } from "../../domain/index.js";
import { defineRule, repeats } from "../rule.js";

export default defineRule({
  id: "CR-QS-02",
  severity: "error",
  title: "QS ids unique and never reused",
  owner: "arc42-quality-scenarios",
  skipsOn: ["10"],
  check({ unit, finding }) {
    const chapter = scenarios(unit);
    if (chapter === null) return [];
    const { file } = chapter;
    return repeats(chapter.scenarios, ({ number }) => number).map(({ item, first }) => {
      const kind = first.withdrawn ? "withdrawn scenario" : "scenario";
      const message =
        `QS id \`${item.id}\` is already used by the ${kind}` +
        ` \`${first.id}\` at ${file}:${first.line}`;
      return finding(message, { file, line: item.line });
    });
  },
});
