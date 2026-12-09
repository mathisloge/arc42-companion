/**
 * Generic sequence comparison for the Change summary: a longest common subsequence, the
 * words around a changed value, and where each line of a page lands in its next version.
 */
import type { Page } from "../document/index.js";

/** The text of an empty value. */
export const NONE = "—";
/** A value of at most this many words is shown whole; a longer one only around its changes. */
const SHORT = 12;
/** The words of context shown on each side of a change in a longer value. */
const CONTEXT = 3;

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

/** A value's old and new text: whole when both are short, else only around its changed words. */
export function wordChange(old: string, now: string): [string, string] {
  const a = old.split(" ").filter(Boolean);
  const b = now.split(" ").filter(Boolean);
  if (a.length <= SHORT && b.length <= SHORT) return [old || NONE, now || NONE];
  const pairs = common(a.length, b.length, (i, j) => a[i] === b[j]);
  const runs: { a0: number; a1: number; b0: number; b1: number }[] = [];
  let ai = 0;
  let bi = 0;
  for (const [i, j] of [...pairs, [a.length, b.length] as [number, number]]) {
    if (i > ai || j > bi) runs.push({ a0: ai, a1: i, b0: bi, b1: j });
    ai = i + 1;
    bi = j + 1;
  }
  const hunks: typeof runs = [];
  for (const run of runs) {
    const last = hunks.at(-1);
    if (last !== undefined && run.a0 - last.a1 <= 2 * CONTEXT) {
      hunks[hunks.length - 1] = { a0: last.a0, a1: run.a1, b0: last.b0, b1: run.b1 };
    } else {
      hunks.push(run);
    }
  }
  const side = (
    words: readonly string[],
    ranges: readonly (readonly [number, number])[],
  ): string => {
    const parts = ranges.map(([from, to]) => words.slice(from, to).join(" "));
    const first = ranges[0]?.[0] ?? 0;
    const end = ranges.at(-1)?.[1] ?? words.length;
    const text = `${first > 0 ? "… " : ""}${parts.join(" … ")}${end < words.length ? " …" : ""}`;
    return text.trim() === "" ? NONE : text;
  };
  // The words around a hunk are matched words, so each side has as many of them.
  const lead = ({ a0 }: (typeof hunks)[number]): number => Math.min(CONTEXT, a0);
  const trail = ({ a1 }: (typeof hunks)[number]): number => Math.min(CONTEXT, a.length - a1);
  const aRanges = hunks.map((hunk) => [hunk.a0 - lead(hunk), hunk.a1 + trail(hunk)] as const);
  const bRanges = hunks.map((hunk) => [hunk.b0 - lead(hunk), hunk.b1 + trail(hunk)] as const);
  return [side(a, aRanges), side(b, bRanges)];
}

/** Where each line of the page before lands in the page after: its own line, or where it was removed. */
export function lineMap(before: Page | null, after: Page | null): (line: number) => number {
  if (before === null || after === null) return (line) => line;
  const old = before.lines.map((line) => line.trimEnd());
  const now = after.lines.map((line) => line.trimEnd());
  const pairs = common(old.length, now.length, (i, j) => old[i] === now[j]);
  const length = now.at(-1) === "" ? now.length - 1 : now.length;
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
