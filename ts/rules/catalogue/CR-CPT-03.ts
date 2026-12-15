/**
 * CR-CPT-03 Domain model labels are glossary terms. Every shape of the diagrams of the
 * concept anchored `concept-domain-model` (its fixed anchor or an alias) needs the first line
 * of its label to be a chapter 12 term of the unit, or, in a Subsystem documentation, of its
 * System documentation; compared as glossary terms are, without case and repeated spaces.
 * Skipped while chapter 8 is Not yet written. It runs while chapter 12 is Not yet written,
 * and decides nothing while chapter 12 is not in plugin form. A label that is no term of the
 * subsystem is not decided while its System documentation is out of reach (CR-LNK-08).
 */
import { chapter, concepts, ENTRY, glossary, keyOf, systemOf } from "../../domain/index.js";
import { defineRule } from "../rule.js";

/** The key of the domain model's concept anchor, `concept-domain-model`. */
const DOMAIN_MODEL = "domain-model";

/** A label's first line as glossary terms are compared. */
function termKey(label: string): string {
  const [first = ""] = label.split("\n");
  return first.trim().toLowerCase().replace(/\s+/gu, " ");
}

export default defineRule({
  id: "CR-CPT-03",
  severity: "warning",
  title: "Domain model labels are glossary terms",
  owner: "arc42-concepts",
  skipsOn: ["8"],
  check({ unit, finding }) {
    const found = concepts(unit);
    const model = found?.concepts.find(({ anchors }) =>
      anchors.some((anchor) => keyOf(ENTRY.concept, anchor) === DOMAIN_MODEL),
    );
    if (found === null || model === undefined) return [];
    if (chapter(unit, "12").availability === "not-in-form") return [];
    const subsystem = unit.record.mode === "subsystem";
    const system = subsystem ? systemOf(unit) : null;
    if (subsystem && system === null) return [];
    const terms = new Set([
      ...(glossary(unit)?.firstRow.keys() ?? []),
      ...(system === null ? [] : (glossary(system)?.firstRow.keys() ?? [])),
    ]);
    return model.diagrams.flatMap(({ diagram, board }) =>
      board.shapes
        .filter(({ label }) => !terms.has(termKey(label)))
        .map(({ label, line }) =>
          finding(
            `domain model shape \`${label.split("\n")[0] ?? ""}\` is no term of chapter 12`,
            diagram.source.at(line),
          ),
        ),
    );
  },
});
