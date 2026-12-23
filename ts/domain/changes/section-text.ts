/**
 * The text of a page outside every Entry, section by section: its paragraphs and table rows,
 * and the template text removed with it.
 */
import { onNew, type Placed, type Reworded, type SectionTextItem, type TextUnit } from "./model.js";
import type { Help, Loose, OldUnit, Pages } from "./pages.js";
import { isGone } from "./sections.js";
import { common } from "./sequences.js";
import { textKey } from "./words.js";

/** A unit and its line on the old side, null for an added one: what units on one line sort by. */
interface Landed {
  readonly unit: TextUnit;
  readonly oldLine: number | null;
}

/**
 * The section-text items, and the old units of a restructure in no Entry (`unfound`) that are
 * no section text either: removed or reworded.
 */
export function sectionTextChanges(
  pages: Pages,
  removed: ReadonlySet<string>,
  unfound: readonly OldUnit[],
): { items: SectionTextItem[]; reworded: Reworded[] } {
  const { old, now, name, onOld } = pages;
  const { kept, reworded } = keptIn(now.loose, unfound);
  const loose = [...old.loose.filter((item) => !isGone(item, removed)), ...kept];
  const units = textUnits(
    loose.toSorted((a, b) => a.line - b.line),
    now.loose,
    onOld,
  );
  const help = old.help.filter((item) => !isGone(item, removed));
  for (const [section, gone] of removedHelp(help, now.help)) {
    const [first] = gone;
    if (first === undefined) continue;
    const paragraphs = gone.map(({ text }) => text);
    const unit: TextUnit = { kind: "template", ...onOld(first.line), paragraphs };
    units.set(section, [...(units.get(section) ?? []), { unit, oldLine: first.line }]);
  }
  const items: SectionTextItem[] = [];
  for (const [section, found] of units) {
    const sorted = found.toSorted(byOrderOfUnits).map(({ unit }) => unit);
    const [first] = sorted;
    if (first === undefined) continue;
    const [heading, was] = [now.sections.get(section), old.sections.get(section)];
    // Its place: its first unit on the new side, else its heading there, else on the old side.
    const line = sorted.find((unit) => !unit.old)?.line ?? heading?.line;
    const placed = line === undefined ? onOld(was?.line ?? first.line) : onNew(line);
    const title = heading?.title ?? was?.title ?? name;
    items.push({ kind: "section_text", ...placed, order: first.order, title, units: sorted });
  }
  return { items, reworded };
}

/** The old units the new side holds as text of the same section, and those it does not. */
function keptIn(now: readonly Loose[], unfound: readonly OldUnit[]) {
  const free = [...now];
  const kept: Loose[] = [];
  const reworded: Reworded[] = [];
  for (const unit of unfound) {
    const index = free.findIndex(
      (item) => item.section === unit.section && textKey(item.text) === textKey(unit.text),
    );
    if (index === -1) reworded.push({ id: unit.id, text: unit.text, line: unit.line });
    else {
      free.splice(index, 1);
      kept.push(unit);
    }
  }
  return { kept, reworded };
}

/** The paragraphs of help text the new side no longer has, by section. */
function removedHelp(old: readonly Help[], now: readonly Help[]): Map<string, Help[]> {
  const left = Map.groupBy(now, ({ section }) => section);
  const gone = old.filter((item) => {
    const same = left.get(item.section) ?? [];
    const index = same.findIndex(({ text }) => text === item.text);
    if (index !== -1) same.splice(index, 1);
    return index === -1;
  });
  return Map.groupBy(gone, ({ section }) => section);
}

/**
 * Units in the new side's page order; units that land on the same line in their old order,
 * and a unit with no old line (an added one) after those that have one.
 */
function byOrderOfUnits(a: Landed, b: Landed): number {
  if (a.unit.order !== b.unit.order) return a.unit.order - b.unit.order;
  if (a.oldLine !== null && b.oldLine !== null) return a.oldLine - b.oldLine;
  return a.oldLine === b.oldLine ? 0 : a.oldLine === null ? 1 : -1;
}

/**
 * The paragraphs and table rows outside Entries, section by section: matched in order, and a
 * removed one next to an added one is a changed one. A section that moved keeps its text.
 */
function textUnits(
  old: readonly Loose[],
  now: readonly Loose[],
  onOld: (line: number) => Placed,
): Map<string, Landed[]> {
  const units = new Map<string, Landed[]>();
  for (const section of new Set([...old, ...now].map((item) => item.section))) {
    const a = old.filter((item) => item.section === section);
    const b = now.filter((item) => item.section === section);
    const found: Landed[] = [];
    let i = 0;
    let j = 0;
    const pairs = common(a.length, b.length, (x, y) => a[x]?.key === b[y]?.key);
    for (const [mi, mj] of [...pairs, [a.length, b.length] as const]) {
      const gone = a.slice(i, mi);
      const come = b.slice(j, mj);
      for (const item of gone) {
        // The first one left of its kind: a header row is never the other version of a text.
        const at = come.findIndex(({ header }) => header === item.header);
        const [partner] = at === -1 ? [] : come.splice(at, 1);
        const oldLine = item.line;
        const unit: TextUnit =
          partner === undefined
            ? { kind: "removed", ...onOld(oldLine), text: item.text }
            : { kind: "changed", ...onNew(partner.line), before: item.text, after: partner.text };
        found.push({ unit, oldLine });
      }
      for (const item of come) {
        found.push({
          unit: { kind: "added", ...onNew(item.line), text: item.text },
          oldLine: null,
        });
      }
      i = mi + 1;
      j = mj + 1;
    }
    if (found.length > 0) units.set(section, found);
  }
  return units;
}
