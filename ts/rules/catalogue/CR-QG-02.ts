/**
 * CR-QG-02 QG ids unique and never reused. Counts ranked, further and withdrawn goals, of
 * each of 1.2 and chapter 10 that is readable (`QualityGoals.definitions`).
 */
import { qualityGoals } from "../../domain/index.js";
import { defineRule, repeats } from "../rule.js";

const KIND = { ranked: "ranked goal", further: "further goal", withdrawn: "withdrawn goal" };

export default defineRule({
  id: "CR-QG-02",
  severity: "error",
  title: "QG ids unique and never reused",
  owner: "arc42-quality-goals",
  check({ unit, finding }) {
    const { definitions } = qualityGoals(unit);
    return repeats(definitions, ({ number }) => number).map(({ item, first }) => {
      const message =
        `QG id \`${item.id}\` is already used by the ${KIND[first.kind]}` +
        ` \`${first.id}\` at ${first.file}:${first.line}`;
      return finding(message, { file: item.file, line: item.line });
    });
  },
});
