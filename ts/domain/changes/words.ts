/** A text as words: how it is split, compared, and cut into changed runs. */
import { segmenterOf } from "../prose.js";
import type { FieldName, Run, Segment, Word, Words } from "./model.js";

/** A text's words: separated by whitespace. */
export const wordsOf = (text: string): string[] => text.split(/\s+/u).filter(Boolean);

/** What a word is compared by: its prose, or its facts. */
export const keyOf = (word: Word): string =>
  typeof word === "string" ? word : `\u0000${JSON.stringify(word)}`;

/**
 * A text as its sentences, each a stretch of whole words: those the Unicode sentence rules find
 * in its words joined by single spaces (an end inside a word does not count), and each line
 * with no prose on its own.
 */
export function sentencesOf(text: Words, language: string): Words[] {
  const segmenter = segmenterOf(language, "sentence");
  const sentences: Words[] = [];
  let prose: string[] = [];
  const close = (): void => {
    const starts = new Set([...segmenter.segment(prose.join(" "))].map(({ index }) => index));
    let sentence: string[] = [];
    let at = 0;
    for (const word of prose) {
      if (starts.has(at)) {
        sentence = [];
        sentences.push(sentence);
      }
      sentence.push(word);
      at += word.length + 1;
    }
    prose = [];
  };
  for (const word of text) {
    if (typeof word === "string") {
      prose.push(word);
      continue;
    }
    close();
    sentences.push([word]);
  }
  close();
  return sentences;
}

/** What a text is compared by. */
export const textKey = (words: Words): string => words.map(keyOf).join(" ");

/** What a field is told apart by within its Entry. */
export const fieldKey = (name: FieldName): string =>
  typeof name === "string" ? name : `\u0000${JSON.stringify(name)}`;

/**
 * A changed field from its segments: each side's words, and each changed run as a span of
 * both sides. The one place a run is cut, so no reader of a run can mix the two sides.
 */
export function cut(segments: readonly Segment[]): {
  before: Words;
  after: Words;
  segments: readonly Segment[];
  runs: readonly Run[];
} {
  const before: Word[] = [];
  const after: Word[] = [];
  const runs: Run[] = [];
  let start: { before: number; after: number } | null = null;
  const close = (): void => {
    if (start === null) return;
    runs.push({
      before: { from: start.before, to: before.length },
      after: { from: start.after, to: after.length },
    });
    start = null;
  };
  for (const { op, words } of segments) {
    if (op === "same") close();
    else start ??= { before: before.length, after: after.length };
    if (op !== "add") before.push(...words);
    if (op !== "del") after.push(...words);
  }
  close();
  return { before, after, segments, runs };
}
