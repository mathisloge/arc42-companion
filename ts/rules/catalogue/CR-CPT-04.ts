/**
 * CR-CPT-04 Concept applies to one block only. A concept whose *Applies to* links exactly
 * one block (links to the same block counted once) and is not `whole system`. Skipped while
 * chapter 8 is Not yet written.
 */
import { concepts } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-CPT-04",
  severity: "info",
  title: "Concept applies to one block only",
  owner: "arc42-concepts",
  skipsOn: ["8"],
  check({ unit, finding }) {
    const found = concepts(unit);
    if (found === null) return [];
    return found.concepts.flatMap(({ name, appliesTo }) => {
      if (appliesTo === null || appliesTo.entries.some(({ wholeSystem }) => wholeSystem)) return [];
      const blocks = appliesTo.entries.filter(({ block }) => block !== null);
      const [first] = blocks;
      if (first === undefined || new Set(blocks.map(({ block }) => block)).size !== 1) return [];
      return [
        finding(
          `concept ${name} applies to one block only (${first.text}): it may belong in that block's entry, or be a decision`,
          { file: found.file, line: appliesTo.line },
        ),
      ];
    });
  },
});
