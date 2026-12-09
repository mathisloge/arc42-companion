/** CR-STY-18 Every edge labelled. */
import { diagrams, edgeName } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

export default defineRule({
  id: "CR-STY-18",
  severity: "warning",
  title: "Every edge labelled",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return diagrams(unit).drawn.flatMap(({ diagram, board }) =>
      board.edges
        .filter(({ label }) => label.trim() === "")
        .map((edge) =>
          finding(`edge "${edgeName(edge)}" has no label`, diagram.source.at(edge.line)),
        ),
    );
  },
});
