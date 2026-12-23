/**
 * CR-BP-05 Near-duplicate across sections: two paragraphs in different sections of a unit
 * share most of their 5-word shingles (stop words kept). A section is the innermost
 * chapter-map section a paragraph sits in; a page of no chapter is a section of its own.
 * The later paragraph in chapter order is reported, naming the first earlier one it repeats.
 */
import { prose, wordRuns } from "../../domain/index.js";
import { CHAPTER_KEYS, defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

/** A pair counts only when one of its paragraphs has at least this many words. */
const MIN_WORDS = 20;
/** Words per shingle. */
const SHINGLE = 5;
/** The Jaccard similarity of two paragraphs' shingles from which they are near-duplicates. */
const MIN_SIMILARITY = 0.5;

/** A section's place in chapter order; a page of no chapter comes after every chapter. */
function rank(section: string | null): number {
  return section === null ? CHAPTER_KEYS.length : CHAPTER_KEYS.findIndex((key) => key === section);
}

export default defineRule({
  id: "CR-BP-05",
  severity: "info",
  title: "Near-duplicate across sections",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    const paragraphs = prose(unit)
      .paragraphs.map((paragraph) => ({
        ...paragraph,
        home: paragraph.section ?? `page ${paragraph.page}`,
        shingles: wordRuns(paragraph.words, SHINGLE),
      }))
      .filter(({ shingles: found }) => found.size > 0)
      .toSorted(
        (a, b) =>
          rank(a.section) - rank(b.section) ||
          (a.page < b.page ? -1 : a.page > b.page ? 1 : 0) ||
          a.line - b.line,
      );
    // Only paragraphs that share a shingle can be near-duplicates: each shingle's paragraphs so far.
    const holding = new Map<string, number[]>();
    return paragraphs.flatMap((later, index) => {
      const shared = new Map<number, number>();
      for (const shingle of later.shingles) {
        const holders = holding.get(shingle) ?? [];
        for (const other of holders) shared.set(other, (shared.get(other) ?? 0) + 1);
        holding.set(shingle, [...holders, index]);
      }
      const earlier = paragraphs.find((other, at) => {
        const both = shared.get(at);
        return (
          both !== undefined &&
          other.home !== later.home &&
          Math.max(other.words.length, later.words.length) >= MIN_WORDS &&
          both / (other.shingles.size + later.shingles.size - both) >= MIN_SIMILARITY
        );
      });
      if (earlier === undefined) return [];
      return [
        finding(
          `near-duplicate of the paragraph at ${earlier.page}:${earlier.line}: one fact should have one home, linked from the other`,
          { file: later.page, line: later.line },
        ),
      ];
    });
  },
});
