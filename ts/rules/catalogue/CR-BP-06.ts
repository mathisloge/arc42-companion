/**
 * CR-BP-06 Prose only restates a diagram edge: a sentence in the section of a D2 diagram
 * whose words, apart from stop words, all come from one edge's source label, label (without
 * its parenthesised technology) and target label. The edges are read from D2.js's compiled
 * graph; a diagram D2.js did not compile decides nothing. A table row that writes out a
 * diagram's edges by design (`edgeRows`: partner, *Interfaces* and node rows) is no
 * restatement here.
 */
import { diagrams, edgeRows, prose, STOP_WORDS, wordsIn } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";
const TECHNOLOGY = /\([^()]*\)/gu;

export default defineRule({
  id: "CR-BP-06",
  severity: "info",
  title: "Prose only restates a diagram edge",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    const { language } = unit.labels;
    const edges = diagrams(unit).d2.flatMap((diagram) =>
      (diagram.edges ?? []).map((edge) => {
        const label = edge.label.replace(TECHNOLOGY, " ").replace(/\s+/gu, " ").trim();
        return {
          diagram,
          from: edge.from,
          to: edge.to,
          label,
          words: new Set(wordsIn(`${edge.from} ${label} ${edge.to}`, language)),
        };
      }),
    );
    const rows = edgeRows(unit);
    return prose(unit).sentences.flatMap(({ page, line, text, words }) => {
      if (rows.get(page)?.has(line) === true) return [];
      const own = words.filter((word) => !STOP_WORDS.has(word));
      if (own.length === 0) return [];
      const edge = edges.find(
        (candidate) =>
          candidate.diagram.inSection(page, line) && own.every((word) => candidate.words.has(word)),
      );
      if (edge === undefined) return [];
      const named = edge.label === "" ? "" : ` "${edge.label}"`;
      return [
        finding(
          `the sentence only restates the edge ${edge.from} -> ${edge.to}${named}, which the diagram already says: "${text}"`,
          { file: page, line },
        ),
      ];
    });
  },
});
