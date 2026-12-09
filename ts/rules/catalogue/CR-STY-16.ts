/**
 * CR-STY-16 Antora style partial not decided. Once per unit under Antora with no
 * `diagram_style`, when its D2 diagrams include more than one different `.d2` partial, or
 * none; the rules that compare with the style file then decide nothing for the unit.
 */
import { diagrams } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-STY-16",
  severity: "info",
  title: "Antora style partial not decided",
  owner: "arc42-setup",
  check({ unit, finding }) {
    const { sharing } = diagrams(unit).style;
    const undecided = sharing.kind === "partial" ? sharing.undecided : null;
    if (undecided === null) return [];
    const found =
      undecided.length === 0 ? "the D2 diagrams include no .d2 partial" : undecided.join(", ");
    return [finding(`Style partial not decided: ${found}`)];
  },
});
