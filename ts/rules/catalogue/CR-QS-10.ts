/**
 * CR-QS-10 Title number differs from the Target. Only number and unit are compared, never
 * the operator; a title without a value, or a Target that does not read as operator, number
 * and unit, is not compared. A withdrawn scenario is a tombstone and has no Target to match.
 * The unit is the rest of the Target cell, so a trailing reason (`≤ 500 ms (the Station's
 * reply timeout)`) is part of it and a title saying `500 ms` is reported.
 */
import { sameQuantity, scenarios } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-QS-10",
  severity: "warning",
  title: "Title number differs from the Target",
  owner: "arc42-quality-scenarios",
  skipsOn: ["10"],
  check({ unit, finding }) {
    const chapter = scenarios(unit);
    if (chapter === null) return [];
    return chapter.scenarios.flatMap(({ id, line, withdrawn, target, titleValues }) => {
      if (withdrawn || target === null || titleValues.length === 0) return [];
      if (titleValues.some((value) => sameQuantity(value, target))) return [];
      const values = titleValues.map(({ text }) => text).join(", ");
      const label = unit.labels.text("scenario.target");
      return [
        finding(`${id} title says ${values}, but its ${label} is ${target.text}`, {
          file: chapter.file,
          line,
        }),
      ];
    });
  },
});
