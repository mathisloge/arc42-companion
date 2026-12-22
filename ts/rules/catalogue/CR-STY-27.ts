/** CR-STY-27 Too many elements on one board (heuristic); a port is no shape and is not counted. */
import { diagrams } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

/** The soft limits per board; tuned on the eval Fixtures. */
const MAX_SHAPES = 25;
const MAX_ELEMENTS = 40;

export default defineRule({
  id: "CR-STY-27",
  severity: "info",
  title: "Too many elements on one board",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return diagrams(unit).drawn.flatMap(({ diagram, board }) => {
      const shapes = board.shapes.length;
      const edges = board.edges.length;
      if (shapes <= MAX_SHAPES && shapes + edges <= MAX_ELEMENTS) return [];
      return [
        finding(
          `${shapes} shapes and ${edges} edges on one board; ` +
            "draw a deeper diagram reached by link, never smaller labels",
          diagram.source.at(diagram.source.line),
        ),
      ];
    });
  },
});
