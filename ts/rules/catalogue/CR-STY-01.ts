/** CR-STY-01 D2 uses only style-file classes. */
import { diagrams } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

export default defineRule({
  id: "CR-STY-01",
  severity: "error",
  title: "D2 uses only style-file classes",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    const { d2, style } = diagrams(unit);
    // No style file, or the style of a subsystem's system cannot be read.
    if (style.style === null) return [];
    const { classes, described } = style.style;
    return d2.flatMap(({ diagram, classUses }) =>
      classUses
        .filter(({ name }) => !classes.has(name))
        .map(({ line, name }) =>
          finding(`class "${name}" is not defined in ${described}`, diagram.source.at(line)),
        ),
    );
  },
});
