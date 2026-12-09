/**
 * CR-BP-09 Open points, counted per unit.
 *
 * Counts the list `arc42-companion todos` prints, per chapter-map key in chapter-map order (an
 * Open point outside every chapter-map section as "no chapter", last). A
 * finding about the unit as a whole, so it sits at the heading of chapter 1, or, without one,
 * at the first chapter's heading.
 */
import { openPoints } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-BP-09",
  severity: "info",
  title: "Open points, counted per unit",
  owner: null,
  check({ unit, finding }) {
    const found = openPoints(unit);
    if (found.length === 0) return [];
    const perChapter = new Map<string, number>();
    for (const { chapter } of found) {
      const key = chapter === "" ? "no chapter" : chapter;
      perChapter.set(key, (perChapter.get(key) ?? 0) + 1);
    }
    const counts = [...perChapter].map(([key, count]) => `${key} (${count})`).join(", ");
    const noun = found.length === 1 ? "Open point" : "Open points";
    return [
      finding(`${found.length} ${noun}: ${counts}; see \`arc42-companion todos\``, unit.location),
    ];
  },
});
