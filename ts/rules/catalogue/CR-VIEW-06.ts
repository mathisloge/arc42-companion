/**
 * CR-VIEW-06 Every level-1 block runs on a node: some *Runs* cell of some environment links
 * the level-1 block, or a block inside it, by its fixed anchor or an alias.
 */
import { buildingBlocks, deployment } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-VIEW-06",
  severity: "warning",
  title: "Every level-1 block runs on a node",
  owner: "arc42-views",
  check({ unit, finding }) {
    const view = buildingBlocks(unit);
    const nodes = deployment(unit);
    if (view === null || nodes === null) return [];
    const linked = new Set(
      nodes.nodes.flatMap(({ runs }) => runs.flatMap(({ anchor }) => anchor ?? [])),
    );
    const running = new Set(
      view.blocks
        .filter(({ anchors }) => anchors.some((anchor) => linked.has(anchor)))
        .map(({ levelOneAnchor }) => levelOneAnchor),
    );
    return view.blocks
      .filter(({ levelOne, anchor }) => levelOne && !running.has(anchor))
      .map(({ anchor, line }) =>
        finding(`level-1 block "${anchor}" runs on no node`, { file: view.file, line }),
      );
  },
});
