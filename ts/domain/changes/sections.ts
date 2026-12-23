/**
 * The sections of a page added, removed or moved: matched by anchor, else by title. A removed
 * section says all it held, so every other concept leaves out what only stood in one (`isGone`).
 */
import { onNew, type SectionItem } from "./model.js";
import type { PageModel, Pages, SectionNode } from "./pages.js";
import { common } from "./sequences.js";

/** Whether a piece of the old side stood in a removed section, whose own item says it. */
export const isGone = (
  { within }: { readonly within: readonly string[] },
  removed: ReadonlySet<string>,
): boolean => within.some((key) => removed.has(key));

/** The section items, and the keys of the removed sections, nested ones included. */
export function sectionChanges({ old, now, onOld }: Pages): {
  items: SectionItem[];
  removed: ReadonlySet<string>;
} {
  const removed = new Set([...old.sections.keys()].filter((key) => !now.sections.has(key)));
  const items: SectionItem[] = [];
  for (const section of old.sections.values()) {
    if (!removed.has(section.key) || isGone(section, removed)) continue;
    const { title, lines } = section;
    items.push({ kind: "section_removed", ...onOld(section.line), title, lines });
  }
  const moved = movedSections(old, now);
  for (const section of now.sections.values()) {
    const was = old.sections.get(section.key);
    const placed = { ...onNew(section.line), title: section.title };
    if (was === undefined) items.push({ kind: "section_added", ...placed });
    else if (moved.has(section.key)) {
      const from = was.parent?.title ?? old.title ?? "";
      const to = section.parent?.title ?? now.title ?? "";
      items.push({ kind: "section_moved", ...placed, moved: { from, to } });
    }
  }
  return { items, removed };
}

/**
 * The sections on both sides that moved: under a different parent section, or to another
 * place among their sibling sections.
 */
function movedSections({ sections: old }: PageModel, { sections: now }: PageModel): Set<string> {
  const moved = new Set<string>();
  const siblings = new Map<string, { old: string[]; now: string[] }>();
  const group = (parent: SectionNode | null) => {
    const key = parent?.key ?? "";
    const found = siblings.get(key) ?? { old: [], now: [] };
    siblings.set(key, found);
    return found;
  };
  for (const section of now.values()) {
    const was = old.get(section.key);
    if (was === undefined) continue;
    if (was.parent?.key !== section.parent?.key) moved.add(section.key);
    else group(section.parent).now.push(section.key);
  }
  for (const section of old.values()) {
    if (now.has(section.key) && !moved.has(section.key)) {
      const kept = group(section.parent);
      if (kept.now.includes(section.key)) kept.old.push(section.key);
    }
  }
  for (const { old: a, now: b } of siblings.values()) {
    const same = new Set(common(a.length, b.length, (i, j) => a[i] === b[j]).map(([, j]) => j));
    for (const [index, key] of b.entries()) if (!same.has(index)) moved.add(key);
  }
  return moved;
}
