/**
 * CR-LNK-06 Subsystem glossary does not redefine a system term. Terms are compared without
 * case, markup and repeated spaces. Skipped while the subsystem's chapter 12 is Not yet
 * written, and not decided while the System documentation is out of reach (CR-LNK-08).
 */
import { glossary, systemOf } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-LNK-06",
  severity: "warning",
  title: "Subsystem glossary does not redefine a system term",
  owner: "arc42-glossary",
  skipsOn: ["12"],
  check({ unit, finding }) {
    const own = glossary(unit);
    const system = systemOf(unit);
    if (own === null || system === null) return [];
    const defined = glossary(system)?.firstRow ?? new Map<string, number>();
    return own.terms
      .filter(({ word }) => defined.has(word.key))
      .map(({ word, line }) =>
        finding(`term \`${word.text}\` is also defined in the System documentation's chapter 12`, {
          file: own.file,
          line,
        }),
      );
  },
});
