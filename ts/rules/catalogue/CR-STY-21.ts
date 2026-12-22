/**
 * CR-STY-21 Every shape has a class and a label, in a diagram that uses a class (one that
 * uses none is CR-STY-07). Inside a sequence diagram only the actors are held to it: spans,
 * notes and edge groups need no class, and the sequence board itself is no element. A port
 * needs a label, but no class.
 */
import { diagrams } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

export default defineRule({
  id: "CR-STY-21",
  severity: "warning",
  title: "Every shape has a class and a label",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return diagrams(unit).drawn.flatMap(({ diagram, board, classUses }) => {
      if (classUses.length === 0) return [];
      const shapes = board.shapes.flatMap((shape) => {
        if (shape.role !== null && shape.role !== "actor") return [];
        const missing = [
          ...(shape.classes.length === 0 ? ["no class"] : []),
          ...(shape.labelled ? [] : ["no label of its own"]),
        ];
        if (missing.length === 0) return [];
        return [
          finding(
            `shape "${shape.key}" has ${missing.join(" and ")}`,
            diagram.source.at(shape.line),
          ),
        ];
      });
      const ports = board.ports
        .filter(({ labelled }) => !labelled)
        .map(({ key, line }) =>
          finding(`port "${key}" has no label of its own`, diagram.source.at(line)),
        );
      return [...shapes, ...ports];
    });
  },
});
