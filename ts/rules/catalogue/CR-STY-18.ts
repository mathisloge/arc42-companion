/**
 * CR-STY-18 Every edge labelled, except between a port of a `boundary` shape and a shape inside
 * it: a label there would cover the port's name, so that edge has none.
 */
import { diagrams, edgeName, type DrawnDiagram } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

type Board = DrawnDiagram["board"];

/** Whether the edge joins a port of a boundary and a shape inside that boundary. */
function insideBoundary({ shapes }: Board, edge: Board["edges"][number]): boolean {
  const { from, to, fromPort, toPort } = edge;
  const joins = (port: string | null, holder: string, other: string): boolean =>
    port !== null &&
    other.startsWith(`${holder}.`) &&
    shapes.some(({ key, classes }) => key === holder && classes.includes("boundary"));
  return joins(fromPort, from, to) || joins(toPort, to, from);
}

export default defineRule({
  id: "CR-STY-18",
  severity: "warning",
  title: "Every edge labelled, except at the ports of a boundary",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return diagrams(unit).drawn.flatMap(({ diagram, board }) =>
      board.edges.flatMap((edge) => {
        const labelled = edge.label.trim() !== "";
        if (labelled !== insideBoundary(board, edge)) return [];
        const problem = labelled
          ? `has the label "${edge.label}", which covers the name of the port; the context diagram says what crosses the interface`
          : "has no label";
        return [finding(`edge "${edgeName(edge)}" ${problem}`, diagram.source.at(edge.line))];
      }),
    );
  },
});
