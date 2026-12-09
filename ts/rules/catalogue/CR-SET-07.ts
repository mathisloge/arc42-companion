/**
 * CR-SET-07 Chapters Not yet written, one line per unit.
 *
 * A finding about the unit as a whole, so it sits where those do: the heading of chapter 1,
 * or, without one, the heading of the first chapter it lists.
 */
import { chapters } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-SET-07",
  severity: "info",
  title: "Chapters Not yet written",
  owner: null,
  check({ unit, finding }) {
    const listed = chapters(unit).filter((entry) => entry.availability === "not-yet-written");
    const first = listed[0]?.located;
    if (first == null) return [];
    const at =
      unit.location.file === null
        ? { file: first.pageName, line: first.heading.line }
        : unit.location;
    return [finding(`not yet written: ${listed.map((entry) => entry.key).join(", ")}`, at)];
  },
});
