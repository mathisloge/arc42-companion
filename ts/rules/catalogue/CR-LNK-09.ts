/**
 * CR-LNK-09 A superseded ADR names its successor. An ADR with no Superseded by field counts as
 * one with an empty field. Skipped while chapter 9 is Not yet written. A field with text that
 * names no ADR id, or an id that does not resolve, is CR-LNK-07's.
 */
import { decisions } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-LNK-09",
  severity: "error",
  title: "A superseded ADR names its successor",
  owner: "arc42-decisions",
  skipsOn: ["9"],
  check({ unit, finding }) {
    const chapter = decisions(unit);
    if (chapter === null) return [];
    return chapter.adrs
      .filter(
        ({ status, supersededBy }) => status === "superseded" && (supersededBy?.value ?? "") === "",
      )
      .map(({ id, file, line, supersededBy }) =>
        finding(`${id} is superseded but its Superseded by field names no successor`, {
          file,
          line: supersededBy?.line ?? line,
        }),
      );
  },
});
