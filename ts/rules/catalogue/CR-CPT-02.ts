/**
 * CR-CPT-02 *Applies to* present and names known blocks. A concept without the field, or
 * whose field holds an entry that is neither a link to a `bb-` anchor of the unit nor the
 * Label `concept.whole-system`, is reported, listing those entries. Skipped while chapter 8
 * is Not yet written. It runs while chapter 5 is Not yet written; while chapter 5 is not in
 * plugin form only a missing field is decided.
 */
import { chapter, concepts } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-CPT-02",
  severity: "warning",
  title: "*Applies to* present and names known blocks",
  owner: "arc42-concepts",
  skipsOn: ["8"],
  check({ unit, finding }) {
    const found = concepts(unit);
    if (found === null) return [];
    const blocksDecided = chapter(unit, "5").availability !== "not-in-form";
    const field = unit.labels.text("concept.applies-to");
    const wholeSystem = unit.labels.text("concept.whole-system");
    return found.concepts.flatMap((concept) => {
      const { appliesTo } = concept;
      if (appliesTo === null)
        return [
          finding(`concept ${concept.name} has no ${field} field`, {
            file: found.file,
            line: concept.line,
          }),
        ];
      const unknown = appliesTo.entries.filter(
        (entry) => !entry.wholeSystem && entry.block === null,
      );
      if (!blocksDecided || unknown.length === 0) return [];
      const names = unknown.map(({ text }) => text).join(", ");
      return [
        finding(
          `concept ${concept.name}: ${field} names ${names}, which are neither links to a block of chapter 5 nor \`${wholeSystem}\``,
          { file: found.file, line: appliesTo.line },
        ),
      ];
    });
  },
});
