/** CR-STY-19 No undirected or two-way edge: the legend's `flow` entry gives every arrow one direction. */
import { diagrams, edgeName } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

const REMEDY = {
  "two-way": "is two-way; draw one edge per direction",
  undirected: "is undirected; give it the direction the legend's flow entry names",
} as const;

export default defineRule({
  id: "CR-STY-19",
  severity: "warning",
  title: "No undirected or two-way edge",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return diagrams(unit).drawn.flatMap(({ diagram, board }) =>
      board.edges.flatMap((edge) =>
        edge.kind === "directed"
          ? []
          : [
              finding(
                `edge "${edgeName(edge)}" ${REMEDY[edge.kind]}`,
                diagram.source.at(edge.line),
              ),
            ],
      ),
    );
  },
});
