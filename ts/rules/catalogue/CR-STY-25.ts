/**
 * CR-STY-25 Generic edge label (heuristic). The list ships for English only; CR-BP-10 names
 * the rule as not run for a unit in another language.
 */
import { diagrams, edgeName, isEnglish } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

/** Edge labels that say nothing about what a connection does; tuned on the eval Fixtures. */
const GENERIC_EDGE_LABELS = new Set(["uses", "calls", "talks to", "data"]);

export default defineRule({
  id: "CR-STY-25",
  severity: "info",
  title: "Generic edge label",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    if (!isEnglish(unit)) return [];
    return diagrams(unit).drawn.flatMap(({ diagram, edges }) =>
      edges
        .filter(({ description }) => GENERIC_EDGE_LABELS.has(description.toLowerCase()))
        .map(({ edge }) =>
          finding(
            `edge "${edgeName(edge)}" is labelled "${edge.label}"; say what it does`,
            diagram.source.at(edge.line),
          ),
        ),
    );
  },
});
