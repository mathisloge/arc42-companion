/** CR-STY-07 Non-D2 and unstyled D2 diagrams. */
import { diagrams, type D2Diagram } from "../../domain/index.js";
import { defineRule } from "../rule.js";

/** Why a D2 diagram follows no style, or null when it does. */
function unstyled(
  { diagram, classUses }: D2Diagram,
  style: { classes: ReadonlyMap<string, number>; file: string | null } | null,
): string | null {
  if (style !== null) {
    return classUses.some(({ name }) => style.classes.has(name))
      ? null
      : `D2 diagram uses no class of ${style.file}`;
  }
  return diagram.styleBlock !== null || diagram.styleInclude !== null
    ? null
    : "D2 diagram without the Diagram guide's style";
}

export default defineRule({
  id: "CR-STY-07",
  severity: "info",
  title: "Non-D2 and unstyled D2 diagrams",
  owner: null,
  check({ unit, finding }) {
    const view = diagrams(unit);
    return view.all.flatMap((diagram) => {
      let message: string | null;
      if (diagram.kind === "image") message = `image diagram ${diagram.target}, not D2`;
      else if (diagram.kind === "other") message = `${diagram.type} diagram, not D2`;
      else if (diagram.kind === "unresolved")
        message = `D2 file ${diagram.target} cannot be resolved: ${diagram.reason}`;
      // While the Antora style partial is undecided (CR-STY-16), no D2 diagram counts as unstyled.
      else if (view.style.sharing.kind === "partial" && view.style.sharing.undecided !== null)
        message = null;
      else {
        const facts = view.read(diagram);
        message = facts === undefined ? null : unstyled(facts, view.style.style);
      }
      return message === null ? [] : [finding(message, diagram.source.at(diagram.source.line))];
    });
  },
});
