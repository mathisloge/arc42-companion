/** CR-STK-04 No published influence/interest grid, in a table or a diagram. */
import { stakeholders } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-STK-04",
  severity: "warning",
  title: "No published influence/interest grid",
  owner: "arc42-stakeholders",
  check({ unit, finding }) {
    const influence = unit.labels.text("stakeholders.influence").trim();
    const interest = unit.labels.text("stakeholders.interest").trim();
    const advice = "an influence/interest grid is for the interview and is not published";
    return stakeholders(unit).grids.map(({ kind, file, line }) =>
      finding(
        kind === "table"
          ? `table with ${influence} and ${interest} columns: ${advice}`
          : `diagram with ${influence} and ${interest} axes: ${advice}`,
        { file, line },
      ),
    );
  },
});
