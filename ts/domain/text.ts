/**
 * Id and text facts the domain readers share: the slug form of an id, the ids a text names
 * through `sh-` anchors or backticks, the id a cited id is a likely typo of, a Withdrawn
 * tombstone, text as a literal pattern, and where two texts first differ.
 */

/** A Withdrawn tombstone: `Withdrawn: <reason>`, the reason captured. */
export const WITHDRAWN = /^withdrawn\s*:\s*(.*)$/iu;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const STAKEHOLDER_ANCHOR = /(?<![\p{L}\p{N}_-])sh-([a-z0-9]+(?:-[a-z0-9]+)*)/gu;
const BACKTICKED = /`([^`]+)`/gu;

/** Whether an id is a lowercase kebab-case slug. */
export function isSlug(id: string): boolean {
  return SLUG.test(id);
}

/** The stakeholder ids of the `sh-<id>` anchors in a text, in order. */
export function stakeholderAnchorIds(text: string): string[] {
  return [...text.matchAll(STAKEHOLDER_ANCHOR)].map((match) => match[1] ?? "");
}

/** The backticked parts of a text, in order. */
export function backticked(text: string): string[] {
  return [...text.matchAll(BACKTICKED)].map((match) => match[1] ?? "");
}

/** The 0-based index of the first line where two texts differ; null when they are equal. */
export function firstDifference(a: readonly string[], b: readonly string[]): number | null {
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    if (a[index] !== b[index]) return index;
  }
  return null;
}

/** An id with case and the difference between `-` and `_` taken out. */
function looseForm(id: string): string {
  return id.toLowerCase().replaceAll("_", "-");
}

/** Whether `a` becomes `b` by one inserted, deleted or replaced character. */
function oneEditApart(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  let start = 0;
  while (start < short.length && short[start] === long[start]) start += 1;
  const skip = short.length === long.length ? 1 : 0;
  return short.slice(start + skip) === long.slice(start + 1);
}

/**
 * The id of `ids` that `cited` is a likely typo of: equal apart from case, `-` and `_`, or one
 * inserted, deleted or replaced character beyond that. The closest wins (equal apart from
 * case, `-` and `_` before one character apart), then the first in `ids`; null when none.
 */
export function likelyTypoOf(cited: string, ids: readonly string[]): string | null {
  const loose = looseForm(cited);
  return (
    ids.find((id) => looseForm(id) === loose) ??
    ids.find((id) => oneEditApart(looseForm(id), loose)) ??
    null
  );
}
