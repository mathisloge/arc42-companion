/**
 * CR-STY-17 No inline style: a look set outside the style file has no legend entry. Allowed
 * are `shape: port`, which says what the element is; in a sequence diagram, `shape: page`
 * on a note (never on an actor) and `shape: edge-group` on a message group, which D2 otherwise draws as an
 * actor; and an annotation's own `shape`, which CR-STY-10 reads. `shape: sequence-diagram`
 * on a board is CR-STY-05's finding.
 */
import { diagrams, type DrawnDiagram } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

type Setting = DrawnDiagram["settings"][number];

function inline({ key, value, inSequence, onNote }: Setting): boolean {
  if (key === "annotation.shape") return false;
  const last = key.split(".").at(-1);
  if (last === "shape") {
    if (value === "sequence-diagram" || value === "port") return false;
    return !(value === "page" ? onNote : inSequence && value === "edge-group");
  }
  return last === "icon" || key.split(".").includes("style");
}

export default defineRule({
  id: "CR-STY-17",
  severity: "error",
  title: "No inline style",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return diagrams(unit).drawn.flatMap(({ diagram, settings }) =>
      settings
        .filter(inline)
        .map(({ line, key, element }) =>
          finding(
            `inline "${key}" on "${element}": its look has no legend entry; use a class of the style file`,
            diagram.source.at(line),
          ),
        ),
    );
  },
});
