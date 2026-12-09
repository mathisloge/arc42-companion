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
  skipsOn: ["7", "5"],
  check({ unit, finding }) {
    const view = buildingBlocks(unit);
    const nodes = deployment(unit);
    const page = view === null ? null : unit.page(view.file);
    if (view === null || nodes === null || page === null) return [];
    const linked = new Set(
      nodes.nodes.flatMap(({ runs }) => runs.flatMap(({ anchor }) => anchor ?? [])),
    );
    const linkedLines = new Set(
      page.headings
        .filter(({ anchors }) => anchors.some((anchor) => linked.has(anchor)))
        .map(({ line }) => line),
    );
    // Blocks are in page order and level 1 is the shallowest level, so a block sits inside
    // the last level-1 block at or above it.
    const running = new Set<string>();
    let levelOne: string | null = null;
    for (const block of view.blocks) {
      if (block.levelOne) levelOne = block.anchor;
      if (levelOne !== null && linkedLines.has(block.line)) running.add(levelOne);
    }
    return view.blocks
      .filter(({ levelOne: isLevelOne, anchor }) => isLevelOne && !running.has(anchor))
      .map(({ anchor, line }) =>
        finding(`level-1 block "${anchor}" runs on no node`, { file: view.file, line }),
      );
  },
});
