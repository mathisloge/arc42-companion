/** CR-SET-09 Marker left on a written chapter. Found on the marker's line. */
import { chapters } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

export default defineRule({
  id: "CR-SET-09",
  severity: "warning",
  title: "Marker left on a written chapter",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return chapters(unit).flatMap(({ key, located, markerLeft, markerLine }) => {
      if (located === null || !markerLeft) return [];
      const message =
        `chapter ${key} has content and still carries the arc42:not-yet-written marker; ` +
        "it counts as written";
      return [finding(message, { file: located.pageName, line: markerLine })];
    });
  },
});
