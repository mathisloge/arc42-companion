/**
 * CR-STY-08 `d2 validate` passes.
 *
 * D2.js validates each diagram with its style expanded when the workspace opens; a D2.js
 * that could not load decides nothing here, CR-STY-15 reports it.
 */
import { diagrams } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

export default defineRule({
  id: "CR-STY-08",
  severity: "error",
  title: "`d2 validate` passes",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return diagrams(unit).d2.flatMap(({ diagram, check }) =>
      check.kind === "validated"
        ? check.problems.map(({ line, message }) =>
            finding(`d2 validate: ${message}`, diagram.source.at(line)),
          )
        : [],
    );
  },
});
