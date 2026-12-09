/**
 * CR-GLO-01 One row per term. Terms are compared as CR-LNK-06 compares them: without case,
 * markup and repeated spaces. Reported once per repeated row, at that row.
 */
import { glossary } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-GLO-01",
  severity: "error",
  title: "One row per term",
  owner: "arc42-glossary",
  skipsOn: ["12"],
  check({ unit, finding }) {
    const own = glossary(unit);
    if (own === null) return [];
    return own.terms.flatMap(({ word, line }) => {
      const first = own.firstRow.get(word.key);
      if (first === undefined || first === line) return [];
      return [
        finding(`term \`${word.text}\` is defined in more than one row; first at line ${first}`, {
          file: own.file,
          line,
        }),
      ];
    });
  },
});
