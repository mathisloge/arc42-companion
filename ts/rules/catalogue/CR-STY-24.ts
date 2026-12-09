/**
 * CR-STY-24 One class per key across views. A key is a shape's own key, whatever container
 * it sits in, as for CR-STY-14; each is compared with its first appearance in another View
 * chapter. `subject` and `boundary` are not compared: which element a diagram is about
 * changes with its scope.
 */
import { diagrams, isScopeShape, ownKey } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE, repeats } from "../rule.js";

const VIEW_CHAPTERS = new Set(["3", "5", "6", "7"]);

export default defineRule({
  id: "CR-STY-24",
  severity: "warning",
  title: "One class per key across views",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    const classed = diagrams(unit).drawn.flatMap(({ diagram, board, chapter }) =>
      chapter === null || !VIEW_CHAPTERS.has(chapter)
        ? []
        : board.shapes
            .filter((shape) => shape.classes.length > 0 && !isScopeShape(shape))
            .map((shape) => ({
              key: ownKey(shape.key),
              classes: shape.classes.toSorted().join(", "),
              chapter,
              at: diagram.source.at(shape.line),
            })),
    );
    return repeats(classed, ({ key }) => key)
      .filter(({ item, first }) => item.chapter !== first.chapter && item.classes !== first.classes)
      .map(({ item: { key, classes, chapter, at }, first }) =>
        finding(
          `key "${key}" is "${classes}" in chapter ${chapter} and "${first.classes}" in chapter ${first.chapter} (${first.at.file}:${first.at.line})`,
          at,
        ),
      );
  },
});
