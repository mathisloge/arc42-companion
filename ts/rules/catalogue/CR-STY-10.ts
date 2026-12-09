/** CR-STY-10 No interactive D2 features: a diagram is one static board. */
import { diagrams } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

export default defineRule({
  id: "CR-STY-10",
  severity: "error",
  title: "No interactive D2 features",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return diagrams(unit).d2.flatMap(({ diagram, interactiveKeys }) =>
      interactiveKeys.map(({ line, word }) =>
        finding(
          `"${word}" makes a diagram interactive; a diagram is one static board`,
          diagram.source.at(line),
        ),
      ),
    );
  },
});
