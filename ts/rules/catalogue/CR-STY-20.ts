/**
 * CR-STY-20 No duplicate edge: D2 draws both. Two edges are the same when they have the same
 * source, target and label, so `a -> b` and `b <- a` with one label are a duplicate. An end at
 * a port is that port, not the shape it sits on.
 */
import { diagrams, drawnEnds, edgeName } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE, repeats } from "../rule.js";

export default defineRule({
  id: "CR-STY-20",
  severity: "warning",
  title: "No duplicate edge",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return diagrams(unit).drawn.flatMap(({ diagram, board }) =>
      repeats(board.edges, (edge) => JSON.stringify([drawnEnds(edge), edge.label])).map(
        ({ item, first }) =>
          finding(
            `edge "${edgeName(item)}"${item.label === "" ? "" : ` "${item.label}"`} is drawn twice, first at line ${first.line}`,
            diagram.source.at(item.line),
          ),
      ),
    );
  },
});
