/**
 * CR-BP-02 Meta-sentence: a sentence that describes the document instead of the system.
 * The patterns are English (ADR 0019); a unit in another language skips the rule and
 * CR-BP-10 says so. A pattern matches at the start of a sentence, so "This section of the
 * code base is owned by …" is prose about the system.
 */
import { isEnglish, prose } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

/** A part of the document, as a meta-sentence names it. */
const PART = String.raw`(?:chapter|section|sub-?section|document|documentation|page|part)`;

/** The package's meta-sentence patterns, tuned on the eval Fixtures. */
const META_SENTENCE_PATTERNS: readonly RegExp[] = [
  // "This chapter describes …", "This section gives an overview of …"
  new RegExp(
    String.raw`^(?:this|the present|the following) ${PART} (?:briefly |mainly )?(?:describes|gives|provides|contains|lists|explains|documents|presents|shows|outlines|summari[sz]es|introduces|covers|discusses|defines|focuses|deals|is about|will)\b`,
    "iu",
  ),
  // "In the following, we …", "In this section, we …"
  new RegExp(String.raw`^in (?:the following|this ${PART})\b`, "iu"),
  // "The purpose of this section is …"
  new RegExp(String.raw`^the (?:purpose|aim|goal|objective|intent) of this ${PART}\b`, "iu"),
];

export default defineRule({
  id: "CR-BP-02",
  severity: "warning",
  title: "Meta-sentence",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    if (!isEnglish(unit)) return [];
    return prose(unit).sentences.flatMap(({ page, line, text }) =>
      META_SENTENCE_PATTERNS.some((pattern) => pattern.test(text))
        ? [
            finding(`meta-sentence describes the document, not the system: "${text}"`, {
              file: page,
              line,
            }),
          ]
        : [],
    );
  },
});
