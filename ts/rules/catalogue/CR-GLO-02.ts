/**
 * CR-GLO-02 An avoided word is not a term. A word of an Avoid cell must be no term of the
 * same chapter 12 and must not be avoided for a second term. Words are compared as terms
 * are (CR-LNK-06). A word avoided for two terms is reported at the later row. A casing
 * variant of the row's own term (`ISOBus` for `ISOBUS`) is no other term.
 */
import { glossary } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-GLO-02",
  severity: "error",
  title: "An avoided word is not a term",
  owner: "arc42-glossary",
  skipsOn: ["12"],
  check({ unit, finding }) {
    const own = glossary(unit);
    if (own === null) return [];
    const avoidedFor = new Map<string, { term: string; key: string; line: number }>();
    const location = { file: own.file };
    return own.terms.flatMap(({ word: term, line, avoid }) =>
      avoid.flatMap((word) => {
        const termLine = word.casingVariant ? undefined : own.firstRow.get(word.key);
        if (termLine !== undefined) {
          const message = `avoided word \`${word.text}\` of \`${term.text}\` is also a term, at line ${termLine}`;
          return [finding(message, { ...location, line })];
        }
        const earlier = avoidedFor.get(word.key);
        if (earlier === undefined) {
          avoidedFor.set(word.key, { term: term.text, key: term.key, line });
          return [];
        }
        if (earlier.key === term.key) return [];
        const message = `avoided word \`${word.text}\` of \`${term.text}\` is also avoided for \`${earlier.term}\`, at line ${earlier.line}`;
        return [finding(message, { ...location, line })];
      }),
    );
  },
});
