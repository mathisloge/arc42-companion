/** The diagrams of a page added, removed or changed, paired as `d2 preview` pairs them. */
import { diagramKey, matchBefore, type Diagram } from "../../diagrams/index.js";
import { onNew, type DiagramItem, type DiagramSides } from "./model.js";
import type { DiagramPiece, Pages } from "./pages.js";
import { isGone } from "./sections.js";

/** A diagram's versions as one change; null where neither side has it. */
export function diagramSides(before: Diagram | null, after: Diagram | null): DiagramSides | null {
  if (after !== null)
    return before === null
      ? { change: "added", before, after }
      : { change: "changed", before, after };
  return before === null ? null : { change: "removed", before, after };
}

/** The diagram items; one drawn from a file of `reviewedElsewhere` is left out. */
export function diagramChanges(
  { old, now, onOld }: Pages,
  removed: ReadonlySet<string>,
  reviewedElsewhere: ReadonlySet<string>,
): DiagramItem[] {
  const elsewhere = ({ file }: DiagramPiece): boolean =>
    file !== null && reviewedElsewhere.has(file);
  const matched = matchBefore(now.drawn, old.drawn);
  const kept = new Set(matched.values());
  const items: DiagramItem[] = [];
  for (const piece of old.diagrams.values()) {
    const { diagram: before, line } = piece;
    if (kept.has(before) || isGone(piece, removed) || elsewhere(piece)) continue;
    const key = diagramKey(old.drawn, before);
    items.push({ kind: "diagram", ...onOld(line), key, change: "removed", before, after: null });
  }
  for (const piece of now.diagrams.values()) {
    const { diagram: after, line } = piece;
    const match = matched.get(after) ?? null;
    const was = match === null ? undefined : old.diagrams.get(match);
    if (was?.key === piece.key || elsewhere(piece)) continue;
    const sides: DiagramSides =
      was === undefined
        ? { change: "added", before: null, after }
        : { change: "changed", before: was.diagram, after };
    items.push({ kind: "diagram", ...onNew(line), key: diagramKey(now.drawn, after), ...sides });
  }
  return items;
}
