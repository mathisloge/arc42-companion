/** CR-STY-12 Diagram ids unique in a unit. */
import { diagrams } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE, repeats } from "../rule.js";

export default defineRule({
  id: "CR-STY-12",
  severity: "error",
  title: "Diagram ids unique in a unit",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    const placed = diagrams(unit).d2.map(({ diagram }) => ({
      id: diagram.id,
      at: diagram.source.at(diagram.source.line),
    }));
    return repeats(placed, ({ id }) => id).map(({ item, first }) =>
      finding(`diagram id "${item.id}" is also used in ${first.at.file}:${first.at.line}`, item.at),
    );
  },
});
