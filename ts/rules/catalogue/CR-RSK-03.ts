/**
 * CR-RSK-03 Source resolves and is no superseded ADR. Each link of a Risk item's Source
 * field must name a page and anchor of the unit in chapter 3, 9 or 10; a debt item may also
 * link the risk item it grew from (a `risk-` anchor in chapter 11). A link to an ADR whose
 * Status is `superseded` is reported too. A missing Source is no finding. Skipped while
 * chapter 11 is Not yet written; it runs while the source's chapter is Not yet written.
 */
import { ENTRY, entryKindOf, risks } from "../../domain/index.js";
import { defineRule } from "../rule.js";

const SOURCE_CHAPTERS = new Set(["3", "9", "10", "10.1", "10.2"]);

export default defineRule({
  id: "CR-RSK-03",
  severity: "warning",
  title: "Source resolves and is no superseded ADR",
  owner: "arc42-risks",
  skipsOn: ["11"],
  check({ unit, finding }) {
    const chapter = risks(unit);
    if (chapter === null) return [];
    return chapter.items.flatMap((item) => {
      const line = item.fields.source?.line ?? item.line;
      const label = unit.labels.text("risk.source");
      const lead = `${item.id} ${label}`;
      return item.sources.flatMap(({ target, landing, supersededAdr }) => {
        let problem: string | null = null;
        if (landing.kind === "missing") problem = `${target} does not resolve: ${landing.reason}`;
        else if (landing.kind === "outside") problem = `${target} links outside the unit`;
        else if (landing.key === null) problem = `${target} links a page of no chapter`;
        else if (supersededAdr !== null) problem = `links ${supersededAdr}, which is superseded`;
        else if (landing.key === "11") {
          const grewFrom = item.kind === "debt" && entryKindOf(landing.anchor ?? "") === ENTRY.risk;
          if (!grewFrom) {
            problem = `${target} links chapter 11, not chapter 3, 9 or 10; only a debt item links the risk item it grew from`;
          }
        } else if (!SOURCE_CHAPTERS.has(landing.key)) {
          problem = `${target} links chapter ${landing.key}, not chapter 3, 9 or 10`;
        }
        return problem === null
          ? []
          : [finding(`${lead} ${problem}`, { file: chapter.file, line })];
      });
    });
  },
});
