/**
 * CR-STY-26 Orphan shape (heuristic): a chapter 3 or 5 shape with no edge, at one of its ports
 * either, that holds no shape. A shape that holds only ports is no container.
 */
import { diagrams } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

const CHAPTERS = new Set(["3", "5"]);

export default defineRule({
  id: "CR-STY-26",
  severity: "info",
  title: "Orphan shape",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return diagrams(unit).drawn.flatMap(({ diagram, board, chapter }) => {
      if (chapter === null || !CHAPTERS.has(chapter)) return [];
      const touched = new Set(board.edges.flatMap(({ from, to }) => [from, to]));
      return board.shapes
        .filter(({ key, container }) => !container && !touched.has(key))
        .map((shape) =>
          finding(
            `shape "${shape.key}" has no edge; was one forgotten?`,
            diagram.source.at(shape.line),
          ),
        );
    });
  },
});
