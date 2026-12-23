/**
 * The Entries of a page added, removed, changed, renamed, moved or restructured, each under
 * the nearest changed Entry around it.
 */
import {
  byOrder,
  onNew,
  type EntryChange,
  type EntryFacts,
  type FieldChange,
  type FieldName,
  type FieldValue,
  type Segment,
  type Words,
} from "./model.js";
import type { Entry, OldUnit, PageModel, Pages, SectionNode } from "./pages.js";
import { restructure } from "./restructure.js";
import { isGone } from "./sections.js";
import { segmentsOf } from "./sequences.js";
import { cut, keyOf, sentencesOf, textKey, wordsOf } from "./words.js";

/** The field of a heading Entry's title. */
const TITLE: FieldName = { kind: "title" };

/**
 * The Entry items, nested, and the old units of a restructure that no Entry holds. An Entry
 * removed with a section of `removed` is left out.
 */
export function entryChanges(
  pages: Pages,
  removed: ReadonlySet<string>,
): { items: EntryChange[]; unfound: readonly OldUnit[] } {
  const { old, now, onOld, language } = pages;
  const { wasOf, isNow } = pairsOf(old.entries, now.entries);
  const { taken, unmatched } = restructure(
    old.units,
    now.entries.filter((entry) => !wasOf.has(entry)),
  );
  const facts = new Map<Entry, EntryFacts>();
  for (const entry of old.entries) {
    if (isNow.has(entry) || isGone(entry, removed)) continue;
    facts.set(entry, {
      kind: "removed",
      ...onOld(entry.line),
      ...named(entry),
      values: valuesOf(entry),
    });
  }
  for (const entry of now.entries) {
    const at = { ...onNew(entry.line), ...named(entry) };
    const was = wasOf.get(entry);
    const took = taken.get(entry);
    if (was !== undefined) {
      const sameParent = isSame(was.parent, entry.parent, isNow);
      const moved = sameParent
        ? null
        : { from: titleOf(was.parent, old), to: titleOf(entry.parent, now) };
      const fields = changedFields(was, entry, language);
      if (entry.id !== null && was.id !== null && entry.id !== was.id)
        facts.set(entry, { kind: "renamed", ...at, was: was.id, moved, fields });
      else if (moved !== null) facts.set(entry, { kind: "moved", ...at, moved, fields });
      else if (fields.length > 0) facts.set(entry, { kind: "changed", ...at, fields });
    } else if (took !== undefined) facts.set(entry, { kind: "restructured", ...at, ...took });
    else facts.set(entry, { kind: "added", ...at, values: valuesOf(entry) });
  }
  return { items: nested(facts, isNow), unfound: unmatched };
}

/** The Entries on both sides, by a shared key: each new one's old one, and the other way round. */
function pairsOf(
  old: readonly Entry[],
  now: readonly Entry[],
): { wasOf: ReadonlyMap<Entry, Entry>; isNow: ReadonlyMap<Entry, Entry> } {
  const wasOf = new Map<Entry, Entry>();
  const isNow = new Map<Entry, Entry>();
  for (const entry of now) {
    const was = old.find(
      (candidate) =>
        !isNow.has(candidate) && candidate.keys.some((key) => entry.keys.includes(key)),
    );
    if (was === undefined) continue;
    wasOf.set(entry, was);
    isNow.set(was, entry);
  }
  return { wasOf, isNow };
}

/** Whether two parents are one: the same section, or an Entry and its version. */
function isSame(
  was: Entry | SectionNode | null,
  node: Entry | SectionNode | null,
  isNow: ReadonlyMap<Entry, Entry>,
): boolean {
  if (was === null || node === null) return was === node;
  if ("title" in was) return "title" in node && was.key === node.key;
  return isNow.get(was) === node;
}

const titleOf = (node: Entry | SectionNode | null, page: PageModel): string =>
  node === null ? (page.title ?? "") : "title" in node ? node.title : node.name;

const named = (entry: Entry) => ({ entryKind: entry.kind, name: entry.name });

/** Each changed Entry under the nearest changed one around it on its own side, in page order. */
function nested(
  facts: ReadonlyMap<Entry, EntryFacts>,
  isNow: ReadonlyMap<Entry, Entry>,
): EntryChange[] {
  const holderOf = (entry: Entry): Entry | null => {
    for (let { owner } = entry; owner !== null; { owner } = owner) {
      if (facts.has(owner)) return owner;
      const version = isNow.get(owner);
      if (version !== undefined && facts.has(version)) return version;
    }
    return null;
  };
  const held = Map.groupBy(facts.keys(), holderOf);
  const under = (holder: Entry | null): EntryChange[] =>
    (held.get(holder) ?? [])
      .flatMap((entry) => {
        const found = facts.get(entry);
        return found === undefined ? [] : [{ ...found, children: under(entry) }];
      })
      .toSorted(byOrder);
  return under(null);
}

/** An Entry's fields beside its name (a row's cells but the one that names it) that hold a value. */
const valuesOf = (entry: Entry): FieldValue[] =>
  [...entry.fields]
    .filter(([key, { value }]) => key !== entry.nameField && value.length > 0)
    .map(([, { name, value }]) => ({ field: name, value }));

/** The fields of an Entry that differ between its two versions, their sentences read in `language`. */
function changedFields(was: Entry, now: Entry, language: string): FieldChange[] {
  const compared = (a: Words, b: Words): Segment[] =>
    segmentsOf(sentencesOf(a, language), sentencesOf(b, language), keyOf);
  const changed: FieldChange[] = [];
  if (now.nameField === null && was.name !== now.name) {
    const segments = compared(wordsOf(was.name), wordsOf(now.name));
    changed.push({ field: TITLE, line: now.line, old: false, ...cut(segments) });
  }
  const keys = [
    ...now.fields.keys(),
    ...[...was.fields.keys()].filter((key) => !now.fields.has(key)),
  ];
  for (const key of keys) {
    const earlier = was.fields.get(key);
    const a = earlier?.value ?? [];
    const b = now.fields.get(key);
    if (textKey(a) === textKey(b?.value ?? [])) continue;
    const place = {
      field: b?.name ?? earlier?.name ?? key,
      // A field the new side no longer has is placed on the old side, where it was.
      line: b?.line ?? earlier?.line ?? now.line,
      old: b === undefined && earlier !== undefined,
    };
    changed.push({ ...place, ...cut(compared(a, b?.value ?? [])) });
  }
  return changed;
}
