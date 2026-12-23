/** The matching of a restructure: the old side's units against the new Entries. */
import type { FieldAddition, Segment, Words } from "./model.js";
import { isIdToken, matchWords, type Entry, type OldUnit } from "./pages.js";
import { cut, keyOf, wordsOf } from "./words.js";

/** A new Entry that took old text in a restructure. */
interface Taken {
  /** The old line of its first matched long unit. */
  readonly from: number;
  /** The id token that opens that unit's paragraph or row. */
  readonly was: string | null;
  /** Its fields that hold text found nowhere on the old side, as `same` and `add` segments. */
  readonly fields: readonly FieldAddition[];
}

/** The fewest words of a long unit; a unit with fewer is short. */
const LONG_UNIT = 4;

/**
 * The words of an Entry's text in order, as keys, each with the field it stands in (by
 * `fieldKey`; null: its name).
 */
function entryWords(entry: Entry): { words: string[]; spots: [string | null, number][] } {
  const parts: [string | null, Words][] = [
    ...(entry.nameField !== null ? [] : [[null, wordsOf(entry.name)] as [null, Words]]),
    ...[...entry.fields].map(([key, { value }]): [string, Words] => [key, value]),
  ];
  const words: string[] = [];
  const spots: [string | null, number][] = [];
  for (const [field, value] of parts) {
    for (const [index, word] of value.entries()) {
      if (isIdToken(word)) continue;
      words.push(keyOf(word));
      spots.push([field, index]);
    }
  }
  return { words, spots };
}

/** Where `run` stands in `words` as a whole, unchanged and in order; -1 where it does not. */
function runAt(words: readonly string[], run: readonly string[]): number {
  for (let start = 0; start + run.length <= words.length; start += 1) {
    if (run.every((word, index) => words[start + index] === word)) return start;
  }
  return -1;
}

/**
 * A restructure (tool-package.md, *Chapters not in plugin form*): each long unit goes to the
 * first new Entry in page order whose text holds it; a short unit goes only to the Entry that
 * took a long unit of its row or paragraph, and only when it equals one of that Entry's whole
 * field values. The rest of the old units is found in no Entry.
 */
export function restructure(
  units: readonly OldUnit[],
  candidates: readonly Entry[],
): { taken: Map<Entry, Taken>; unmatched: OldUnit[] } {
  const texts = new Map(candidates.map((entry) => [entry, entryWords(entry)]));
  const covered = new Map<Entry, Set<string>>();
  const cover = (entry: Entry, field: string | null, index: number): void => {
    const found = covered.get(entry) ?? new Set();
    found.add(`${field}\u0000${index}`);
    covered.set(entry, found);
  };
  const first = new Map<Entry, OldUnit>();
  const byGroup = new Map<number, Entry>();
  const matched = new Set<OldUnit>();
  for (const unit of units) {
    if (unit.words.length < LONG_UNIT) continue;
    for (const entry of candidates) {
      const { words, spots } = texts.get(entry) ?? { words: [], spots: [] };
      const start = runAt(words, unit.words);
      if (start === -1) continue;
      for (const [field, index] of spots.slice(start, start + unit.words.length))
        cover(entry, field, index);
      if (!first.has(entry)) first.set(entry, unit);
      if (!byGroup.has(unit.group)) byGroup.set(unit.group, entry);
      matched.add(unit);
      break;
    }
  }
  for (const unit of units) {
    const entry = byGroup.get(unit.group);
    if (unit.words.length >= LONG_UNIT || entry === undefined) continue;
    const short = unit.words.join(" ");
    for (const [key, { value }] of entry.fields) {
      if (matchWords(value).join(" ") !== short) continue;
      for (const index of value.keys()) cover(entry, key, index);
      matched.add(unit);
      break;
    }
  }
  const taken = new Map<Entry, Taken>();
  for (const [entry, unit] of first) {
    const found = covered.get(entry) ?? new Set();
    const fields: FieldAddition[] = [];
    for (const [key, { name, value, line }] of entry.fields) {
      const ops = value.map((word, index) => ({
        word,
        op: isIdToken(word) || found.has(`${key}\u0000${index}`) ? "same" : "add",
      }));
      if (ops.every(({ op }) => op === "same")) continue;
      const segments: Segment[] = [];
      for (const { word, op } of ops) {
        const last = segments.at(-1);
        if (last?.op === op) segments[segments.length - 1] = { op, words: [...last.words, word] };
        else segments.push({ op: op === "add" ? "add" : "same", words: [word] });
      }
      const { after, runs } = cut(segments);
      fields.push({ field: name, line, after, segments, added: runs.map((run) => run.after) });
    }
    taken.set(entry, { from: unit.line, was: unit.id, fields });
  }
  return { taken, unmatched: units.filter((unit) => !matched.has(unit)) };
}
