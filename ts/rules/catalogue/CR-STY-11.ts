/** CR-STY-11 No theme or config other than `layout-engine`. */
import { diagrams } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

const ALLOWED = "layout-engine";

export default defineRule({
  id: "CR-STY-11",
  severity: "error",
  title: "No theme or config other than `layout-engine`",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return diagrams(unit).d2.flatMap(({ diagram, configKeys }) =>
      configKeys
        .filter(({ key }) => key !== ALLOWED)
        .map(({ line, key }) =>
          finding(
            `the diagram sets "${key}" in d2-config; only ${ALLOWED} may be set outside the style`,
            diagram.source.at(line),
          ),
        ),
    );
  },
});
