/**
 * The prose of a unit as the Boilerplate rules read it (check-rules.md, BP): the page
 * outline's paragraphs and field lines and the cells of table bodies, split into sentences and words by Unicode
 * rules (`Intl.Segmenter` in the unit's language). Code, comments, headings, anchors, the
 * official template's help blocks, link targets, the 1.4 avoid table, chapter 12 term
 * tables and the visible lines of the gap forms ("Open point: …") are not prose; a link reads
 * as its text. A list item starts a paragraph of its own.
 */
import { blocksIn, listItemText, type Page } from "../document/index.js";
import { chapterAt, type ChapterKey, type DocumentationUnit } from "../workspace/index.js";
import { notProse } from "./conventions.js";
import { markersIn } from "./gaps.js";
import { perUnit } from "./memo.js";
import type { LineRange } from "./readers.js";
import { proseWords } from "./text.js";

/** A line of a paragraph, or a table cell, as read: links as their text, no inline code. */
export interface ProseText {
  /** The page, relative to the unit folder. */
  readonly page: string;
  readonly line: number;
  readonly text: string;
  /** The chapter that holds the line (`chapterAt`: an ADR page is chapter 9); null outside every one. */
  readonly section: ChapterKey | null;
}

/** A sentence of the prose, at the line it starts on. */
export interface Sentence extends ProseText {
  /** Its words, in lower case, without punctuation. */
  readonly words: readonly string[];
}

/** A paragraph of the prose (a run of adjacent lines, a list item or a table cell), at its first line. */
export interface Paragraph extends ProseText {
  /** Its words, in lower case, without punctuation. */
  readonly words: readonly string[];
}

/** The prose of a unit, in page and line order. */
export interface Prose {
  readonly texts: readonly ProseText[];
  readonly sentences: readonly Sentence[];
  readonly paragraphs: readonly Paragraph[];
}

interface Part {
  readonly line: number;
  readonly text: string;
}

/**
 * The paragraphs of a page, read from its outline's blocks: each paragraph, each field line
 * with the lines it continues on, and each cell of a table row; a line the conventions or the
 * gap forms take is none.
 */
function paragraphsOf(page: Page, skip: readonly LineRange[], gapLines: Set<number>): Part[][] {
  const prose = (line: number): boolean =>
    !gapLines.has(line) && !skip.some(({ first, last }) => first <= line && line <= last);
  const paragraphs: Part[][] = [];
  /** The lines of a block as runs of prose lines, each run a paragraph. */
  const linesOf = (start: number, end: number): void => {
    let current: Part[] | null = null;
    for (let line = start; line <= end; line += 1) {
      if (!prose(line)) {
        current = null;
        continue;
      }
      const written = page.lines[line - 1] ?? "";
      if (current === null) {
        current = [];
        paragraphs.push(current);
      }
      current.push({ line, text: proseWords(listItemText(written) ?? written) });
    }
  };
  const fieldLines = new Set<number>();
  for (const block of blocksIn(page.outline)) {
    if (block.kind === "paragraph") linesOf(block.start, block.end);
    // A field line that holds several fields is one paragraph.
    else if (block.kind === "field" && block.row === null && !fieldLines.has(block.start)) {
      fieldLines.add(block.start);
      linesOf(block.start, block.end);
    } else if (block.kind === "row" || (block.kind === "field" && block.row !== null)) {
      const cells = block.kind === "row" ? block.row.cells : (block.row?.cells ?? []);
      for (const { text, line } of cells) {
        if (prose(line) && proseWords(text) !== "")
          paragraphs.push([{ line, text: proseWords(text) }]);
      }
    }
  }
  return paragraphs.toSorted((a, b) => (a[0]?.line ?? 0) - (b[0]?.line ?? 0));
}

/**
 * The stop words the Boilerplate rules leave out when they compare a sentence's words with
 * a heading Label or a diagram edge (CR-BP-01, CR-BP-06). English only, used in every language.
 */
export const STOP_WORDS: ReadonlySet<string> = new Set(
  (
    "a an the and or but nor of to in on at by for from with without into onto as is are was " +
    "were be been being it its this that these those our your their there here we you they " +
    "all any each every some no not so than then also only"
  ).split(" "),
);

const segmenters = new Map<string, Intl.Segmenter>();

/** The Unicode rules for a language's words or sentences, made once: making them takes longer than a text. */
export function segmenterOf(language: string, granularity: "word" | "sentence"): Intl.Segmenter {
  const key = `${granularity} ${language}`;
  const segmenter = segmenters.get(key) ?? new Intl.Segmenter(language, { granularity });
  segmenters.set(key, segmenter);
  return segmenter;
}

/** The words of a text by Unicode rules, in lower case, without punctuation. */
export function wordsIn(text: string, language: string): string[] {
  const segmenter = segmenterOf(language, "word");
  return [...segmenter.segment(text)]
    .filter(({ isWordLike }) => isWordLike === true)
    .map(({ segment }) => segment.toLowerCase());
}

/** Every run of `size` consecutive words, joined by spaces. */
export function wordRuns(words: readonly string[], size: number): Set<string> {
  const found = new Set<string>();
  for (let start = 0; start + size <= words.length; start += 1) {
    found.add(words.slice(start, start + size).join(" "));
  }
  return found;
}

/** The sentences of a paragraph, each at the line it starts on. */
function sentencesOf(parts: readonly Part[], language: string): { line: number; text: string }[] {
  const starts: number[] = [];
  let joined = "";
  for (const { text } of parts) {
    if (joined !== "") joined += " ";
    starts.push(joined.length);
    joined += text;
  }
  const segmenter = segmenterOf(language, "sentence");
  return [...segmenter.segment(joined)].flatMap(({ segment, index }) => {
    const text = segment.trim();
    if (text === "") return [];
    const at = index + segment.length - segment.trimStart().length;
    const part = starts.findLastIndex((start) => start <= at);
    return [{ line: parts[part]?.line ?? 0, text }];
  });
}

/** The prose of a unit's pages. */
export const prose = perUnit((unit: DocumentationUnit): Prose => {
  const { language } = unit.labels;
  const skip = notProse(unit);
  const texts: ProseText[] = [];
  const sentences: Sentence[] = [];
  const paragraphs: Paragraph[] = [];
  for (const [name, page] of unit.pages) {
    const gapLines = new Set(
      markersIn(unit, name, page).flatMap(({ visible }) =>
        visible === null ? [] : [visible.line],
      ),
    );
    for (const parts of paragraphsOf(page, skip.get(name) ?? [], gapLines)) {
      for (const { line, text } of parts) {
        texts.push({ page: name, line, text, section: chapterAt(unit, name, line) });
      }
      const first = parts[0];
      if (first !== undefined) {
        const text = parts.map((part) => part.text).join(" ");
        const words = wordsIn(text, language);
        if (words.length > 0) {
          paragraphs.push({
            page: name,
            line: first.line,
            text,
            words,
            section: chapterAt(unit, name, first.line),
          });
        }
      }
      for (const { line, text } of sentencesOf(parts, language)) {
        const words = wordsIn(text, language);
        if (words.length > 0) {
          sentences.push({ page: name, line, text, words, section: chapterAt(unit, name, line) });
        }
      }
    }
  }
  return { texts, sentences, paragraphs };
});
