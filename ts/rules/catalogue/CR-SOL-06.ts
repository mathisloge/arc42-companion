/**
 * CR-SOL-06 *Details* links no superseded, deprecated or rejected ADR. Found at the
 * *Details* field, naming the successor when the ADR's Superseded by gives one. Skipped while
 * chapter 4 or 9 is Not yet written.
 */
import { approaches } from "../../domain/index.js";
import { defineRule } from "../rule.js";

const ENDED: ReadonlySet<string | null> = new Set(["superseded", "deprecated", "rejected"]);

export default defineRule({
  id: "CR-SOL-06",
  severity: "warning",
  title: "*Details* links no superseded, deprecated or rejected ADR",
  owner: "arc42-decisions",
  skipsOn: ["4", "9"],
  check({ unit, finding }) {
    const found = approaches(unit);
    if (found === null) return [];
    return found.approaches.flatMap(({ id, details, detailLinks }) =>
      detailLinks.flatMap(({ adr }) => {
        if (adr === null || !ENDED.has(adr.status)) return [];
        const successor = adr.supersededByIds[0];
        const by =
          adr.status === "superseded" && successor !== undefined ? ` by ${successor.id}` : "";
        return [
          finding(`${id}'s Details links ${adr.id}, which is ${adr.status ?? ""}${by}`, {
            file: found.file,
            line: details?.line ?? found.line,
          }),
        ];
      }),
    );
  },
});
