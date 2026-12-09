/**
 * CR-GLO-03 Terms in alphabetical order (arc42 Tip 12-2). Each term table is reported once, at
 * its first row whose term sorts before the term of the row above it. Terms are compared as
 * CR-GLO-01 compares them (without case and markup), in the alphabetical order of the unit's
 * language.
 */
import { glossary } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-GLO-03",
  severity: "warning",
  title: "Terms in alphabetical order",
  owner: "arc42-glossary",
  skipsOn: ["12"],
  check({ unit, finding }) {
    const own = glossary(unit);
    if (own === null) return [];
    const { compare } = new Intl.Collator(unit.record.language);
    return own.tables.flatMap(({ first, last }) => {
      const rows = own.terms.filter(({ line }) => first <= line && line <= last);
      const index = rows.findIndex(
        (row, at) => at > 0 && compare(row.word.key, rows[at - 1]?.word.key ?? "") < 0,
      );
      const row = rows[index];
      const above = rows[index - 1];
      if (row === undefined || above === undefined) return [];
      const message = `term \`${row.word.text}\` sorts before \`${above.word.text}\` in the row above; the rows are not in alphabetical order`;
      return [finding(message, { file: own.file, line: row.line })];
    });
  },
});
