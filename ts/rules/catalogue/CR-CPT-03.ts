/**
 * CR-CPT-03 Domain model labels are glossary terms. Every shape of the diagrams of the
 * concept anchored `concept-domain-model` (its fixed anchor or an alias) needs the first line
 * of its label to be a chapter 12 term of the unit, or, in a Subsystem documentation, of its
 * System documentation; compared by *term key*, as glossary terms are. Skipped while chapter
 * 8 is Not yet written. It runs while chapter 12 is Not yet written. A label found in no chapter
 * 12 is not decided while one it could be in is not in plugin form, or while the System
 * documentation is out of reach (`definesTerm`).
 */
import { concepts, definesTerm, ENTRY, keyOf } from "../../domain/index.js";
import { defineRule } from "../rule.js";

/** The key of the domain model's concept anchor, `concept-domain-model`. */
const DOMAIN_MODEL = "domain-model";

export default defineRule({
  id: "CR-CPT-03",
  severity: "warning",
  title: "Domain model labels are glossary terms",
  owner: "arc42-concepts",
  check({ unit, finding }) {
    const found = concepts(unit);
    const model = found?.concepts.find(({ anchors }) =>
      anchors.some((anchor) => keyOf(ENTRY.concept, anchor) === DOMAIN_MODEL),
    );
    if (found === null || model === undefined) return [];
    return model.shapes
      .filter(({ term }) => definesTerm(unit, term) === false)
      .map(({ diagram, label, line }) =>
        finding(
          `domain model shape \`${label.split("\n")[0] ?? ""}\` is no term of chapter 12`,
          diagram.diagram.source.at(line),
        ),
      );
  },
});
