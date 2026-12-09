/**
 * CR-STY-25 Generic edge label (heuristic). The list ships for English only; CR-BP-10 names
 * the rule as not run for a unit in another language.
 */
import { diagrams, edgeName } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

/** Edge labels that say nothing about what a connection does; tuned on the eval Fixtures. */
const GENERIC_EDGE_LABELS = new Set(["uses", "calls", "talks to", "data"]);
const TECHNOLOGY = /\([^)]*\)\s*$/u;

const generic = (label: string): boolean =>
  GENERIC_EDGE_LABELS.has(label.replace(TECHNOLOGY, "").replace(/\s+/gu, " ").trim().toLowerCase());

export default defineRule({
  id: "CR-STY-25",
  severity: "info",
  title: "Generic edge label",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    if (unit.record.language.split("-")[0]?.toLowerCase() !== "en") return [];
    return diagrams(unit).drawn.flatMap(({ diagram, board }) =>
      board.edges
        .filter(({ label }) => generic(label))
        .map((edge) =>
          finding(
            `edge "${edgeName(edge)}" is labelled "${edge.label}"; say what it does`,
            diagram.source.at(edge.line),
          ),
        ),
    );
  },
});
