/**
 * CR-SOL-05 Approach has *Serves* and *Details* into 5, 8 or 9. One Finding per Approach,
 * at its heading, listing what is wrong: no *Serves* link, no *Details* link, or a *Details*
 * link that lands on a page or anchor of the unit outside chapters 5, 8 and 9. A link to a
 * page or anchor that does not exist is CR-LNK-01's; a link out of the unit is not decided.
 * Skipped while chapter 4 is Not yet written.
 */
import { approaches } from "../../domain/index.js";
import { defineRule } from "../rule.js";

const DETAIL_CHAPTERS: ReadonlySet<string | null> = new Set(["5", "8", "9"]);

export default defineRule({
  id: "CR-SOL-05",
  severity: "warning",
  title: "Approach has *Serves* and *Details* into 5, 8 or 9",
  owner: "arc42-decisions",
  skipsOn: ["4"],
  check({ unit, finding }) {
    const found = approaches(unit);
    if (found === null) return [];
    return found.approaches.flatMap(({ id, line, servesLinks, detailLinks }) => {
      const problems = [
        ...(servesLinks === 0 ? ["no Serves link"] : []),
        ...(detailLinks.length === 0 ? ["no Details link"] : []),
        ...detailLinks
          .filter(({ landing }) => landing.kind === "chapter" && !DETAIL_CHAPTERS.has(landing.key))
          .map(({ target }) => `Details link ${target} leads outside chapters 5, 8 and 9`),
      ];
      return problems.length === 0
        ? []
        : [finding(`${id}: ${problems.join("; ")}`, { file: found.file, line })];
    });
  },
});
