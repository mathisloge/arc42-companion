/**
 * CR-VIEW-05 Every *Runs* link names a block: each entry of a chapter 7 *Runs* cell is a link
 * to a `bb-` anchor that exists in the unit, fixed or alias. Runs while chapter 5 is Not yet
 * written, so every entry is reported then.
 */
import { anchorOf, deployment, ENTRY } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-VIEW-05",
  severity: "warning",
  title: "Every Runs link names a block",
  owner: "arc42-views",
  skipsOn: ["7"],
  check({ unit, finding }) {
    const view = deployment(unit);
    if (view === null) return [];
    return view.nodes.flatMap(({ key, line, runs }) => {
      const node = key === null ? "the node" : `node "${anchorOf(ENTRY.node, key)}"`;
      const where = { file: view.file, line };
      return runs.flatMap(({ text, anchor, namesBlock }) => {
        if (anchor === null)
          return [finding(`${node} runs "${text}", which is no link to a block`, where)];
        if (namesBlock) return [];
        const target = anchor === "" ? "no anchor" : anchor;
        return [
          finding(`${node} runs "${text}", whose link ${target} names no block of the unit`, where),
        ];
      });
    });
  },
});
