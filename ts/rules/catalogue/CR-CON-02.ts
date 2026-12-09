/**
 * CR-CON-02 Constraint has its row and a complete detail block. A summary row and a detail
 * block of one category pair up by CON id; a row's Imposed by starts with `fixed` or
 * `negotiable`; a block has a non-empty Background and Consequence. Lifted constraints have
 * neither. Skipped while chapter 2 is Not yet written.
 */
import { constraints } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-CON-02",
  severity: "warning",
  title: "Constraint has its row and a complete detail block",
  owner: "arc42-constraints",
  skipsOn: ["2"],
  check({ unit, finding }) {
    const chapter = constraints(unit);
    if (chapter === null) return [];
    const at = (line: number) => ({ file: chapter.file, line });
    return chapter.constraints.flatMap(({ id, lifted, row, block }) => {
      if (lifted) return [];
      const found = [];
      if (row?.imposition === null) {
        const message = `${id}'s Imposed by does not start with \`fixed\` or \`negotiable\``;
        found.push(finding(message, at(row.line)));
      }
      if (row !== null && block === null) {
        found.push(
          finding(`${id} has a summary row but no detail block in its category`, at(row.line)),
        );
      }
      if (block !== null) {
        if (row === null) {
          const message = `${id} has a detail block but no summary row in its category`;
          found.push(finding(message, at(block.line)));
        }
        for (const [name, field] of [
          ["Background", block.background],
          ["Consequence", block.consequence],
        ] as const) {
          if (field === null || field.text === "") {
            found.push(finding(`${id}'s detail block has no ${name}`, at(block.line)));
          }
        }
      }
      return found;
    });
  },
});
