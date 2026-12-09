/**
 * CR-STY-29 No presentation markup in Markdown (ADR 0025): no `<span class>`, no attribute
 * list with a class, no `arc42-` class. The forges show it as text or strip it, and a
 * `styled` site derives the classes itself. One Finding per line.
 */
import { presentation } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

export default defineRule({
  id: "CR-STY-29",
  severity: "warning",
  title: "No presentation markup in Markdown",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return presentation(unit)
      .marks.filter((mark) => !mark.format.presentationRoles)
      .map(({ file, line, roles }) => {
        const classes = roles.length === 0 ? "" : ` (class ${roles.join(" ")})`;
        return finding(`presentation markup in Markdown${classes}; write the plain value`, {
          file,
          line,
        });
      });
  },
});
