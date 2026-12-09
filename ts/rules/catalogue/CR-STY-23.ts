/** CR-STY-23 At most one `key` edge per board; reported once per board, at its second `key` edge. */
import { diagrams } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

export default defineRule({
  id: "CR-STY-23",
  severity: "warning",
  title: "At most one `key` edge per board",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return diagrams(unit).drawn.flatMap(({ diagram, board }) => {
      const keys = board.edges.filter(({ classes }) => classes.includes("key"));
      const second = keys[1];
      if (second === undefined) return [];
      return [
        finding(
          `${keys.length} edges with class key on one board; ` +
            "the legend's key is the one connection the diagram is about",
          diagram.source.at(second.line),
        ),
      ];
    });
  },
});
