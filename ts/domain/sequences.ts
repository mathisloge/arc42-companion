/**
 * Generic sequence comparison for the Change summary: a longest common subsequence, the
 * words around a changed value, and where each line of a page lands in its next version.
 */
import type { Page } from "../document/index.js";

/** Lines `from` to `to`, both included. */
export function span(from: number, to: number): number[] {
  return Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => from + index);
}

/**
 * The pairs of indices of a longest common subsequence of a sequence of `a` and one of `b`
 * items, in order; `same(i, j)` says whether the `i`-th of the first equals the `j`-th of the
 * second.
 */
export function common(
  a: number,
  b: number,
  same: (i: number, j: number) => boolean,
): [number, number][] {
  let head = 0;
  while (head < a && head < b && same(head, head)) head += 1;
  let tail = 0;
  while (tail < a - head && tail < b - head && same(a - 1 - tail, b - 1 - tail)) tail += 1;
  const n = a - head - tail;
  const m = b - head - tail;
  const width = m + 1;
  const lengths = new Uint32Array((n + 1) * width);
  const at = (i: number, j: number): number => lengths[i * width + j] ?? 0;
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      lengths[i * width + j] = same(head + i, head + j)
        ? at(i + 1, j + 1) + 1
        : Math.max(at(i + 1, j), at(i, j + 1));
    }
  }
  const pairs: [number, number][] = span(0, head - 1).map((index) => [index, index]);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (same(head + i, head + j)) {
      pairs.push([head + i, head + j]);
      i += 1;
      j += 1;
    } else if (at(i + 1, j) >= at(i, j + 1)) {
      i += 1;
    } else {
      j += 1;
    }
  }
  for (let k = tail; k > 0; k -= 1) pairs.push([a - k, b - k]);
  return pairs;
}

/** What a run of words is: the same on both sides, added, or deleted. */
type Op = "same" | "add" | "del";

/**
 * A field's old and new value as word segments, by the longest common subsequence over
 * their words, two words the same when their `key`s are; neighbouring words of one op form
 * one segment.
 */
export function segmentsOf<T>(
  a: readonly T[],
  b: readonly T[],
  key: (word: T) => string,
): { op: Op; words: T[] }[] {
  const words: { op: Op; word: T }[] = [];
  let i = 0;
  let j = 0;
  const pairs = common(a.length, b.length, (x, y) => {
    const [left, right] = [a[x], b[y]];
    return left !== undefined && right !== undefined && key(left) === key(right);
  });
  for (const [mi, mj] of [...pairs, [a.length, b.length] as const]) {
    for (const word of a.slice(i, mi)) words.push({ op: "del", word });
    for (const word of b.slice(j, mj)) words.push({ op: "add", word });
    const same = a[mi];
    if (same !== undefined) words.push({ op: "same", word: same });
    i = mi + 1;
    j = mj + 1;
  }
  const segments: { op: Op; words: T[] }[] = [];
  for (const { op, word } of words) {
    const last = segments.at(-1);
    if (last?.op === op) last.words.push(word);
    else segments.push({ op, words: [word] });
  }
  return segments;
}

/** A page's lines, trimmed at the end; the empty text after a final line break is no line. */
function linesOf(page: Page): string[] {
  const lines = page.lines.map((line) => line.trimEnd());
  return lines.at(-1) === "" ? lines.slice(0, -1) : lines;
}

/** Where each line of the page before lands in the page after: its own line, or where it was removed. */
export function lineMap(before: Page | null, after: Page | null): (line: number) => number {
  if (before === null || after === null) return (line) => line;
  const old = linesOf(before);
  const now = linesOf(after);
  const pairs = common(old.length, now.length, (i, j) => old[i] === now[j]);
  const { length } = now;
  // A removed line keeps its offset into the run of changed lines it sits in, up to the
  // first line after that run.
  return (line) => {
    const index = line - 1;
    const kept = pairs.find(([i]) => i === index);
    if (kept !== undefined) return kept[1] + 1;
    const [i0, j0] = pairs.findLast(([i]) => i < index) ?? [-1, -1];
    const next = pairs.find(([i]) => i > index)?.[1] ?? length;
    return Math.max(1, Math.min(j0 + 1 + (index - i0), next + 1, length));
  };
}
