/**
 * CR-CPT-01 Concept anchors unique. Two `concept-` anchors of chapter 8, aliases counted,
 * that are equal compared without case: reported at the heading of the second concept. An
 * anchor written twice on the same concept is no finding. Skipped while chapter 8 is Not yet
 * written.
 */
import { concepts, ENTRY, keyOf, type Concept } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-CPT-01",
  severity: "error",
  title: "Concept anchors unique",
  owner: "arc42-concepts",
  skipsOn: ["8"],
  check({ unit, finding }) {
    const chapter = concepts(unit);
    if (chapter === null) return [];
    const first = new Map<string, Concept>();
    return chapter.concepts.flatMap((concept) =>
      [...new Set(concept.anchors)].flatMap((anchor) => {
        // The keys are compared without case (check-rules.md, CR-CPT-01).
        const key = (keyOf(ENTRY.concept, anchor) ?? anchor).toLowerCase();
        const owner = first.get(key);
        if (owner === undefined) {
          first.set(key, concept);
          return [];
        }
        if (owner === concept) return [];
        return [
          finding(
            `concept anchor ${anchor} is already used by ${owner.name} (line ${owner.line})`,
            { file: chapter.file, line: concept.line },
          ),
        ];
      }),
    );
  },
});
