/**
 * CR-QS-06 Quality tree equals the tool's output. The D2 source of the block in 10.1 must be
 * the D2 `arc42-companion tree` prints for the unit, which keeps the subsystem nodes 10.1
 * already holds, so a tree that differs only in those nodes is not stale. A Subsystem
 * documentation has no quality tree (its System documentation holds it), so the rule does not
 * apply to it. While the unit's style is not decided (ADR 0029) it decides nothing.
 */
import { diagrams, qualityTree } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-QS-06",
  severity: "error",
  title: "Quality tree equals the tool's output",
  owner: "arc42-quality-scenarios",
  skipsOn: ["10"],
  check({ unit, finding }) {
    const tree = qualityTree(unit);
    if (unit.record.mode === "subsystem" || tree === null) return [];
    // `tree` takes the classes and the style line from the unit's style, and stops without it.
    if (diagrams(unit).style.effective === null) return [];
    const { block, staleAt } = tree;
    const title = `10.1 ${unit.labels.text("section.10.1")}`;
    const write = `arc42-companion tree ${unit.name} --write`;
    if (block === null) {
      const chapter = unit.chapter("10");
      return [
        finding(`chapter 10 has no ${title}, which holds the quality tree`, {
          file: chapter?.pageName ?? null,
          line: chapter?.heading.line ?? null,
        }),
      ];
    }
    if (block.diagram === null) {
      return [
        finding(`${title} holds no quality tree; write it with \`${write}\``, {
          file: block.file,
          line: block.line,
        }),
      ];
    }
    if (staleAt === null) return [];
    return [
      finding(
        `the quality tree in 10.1 differs from the output of \`arc42-companion tree ${unit.name}\`` +
          ` at line ${staleAt.sourceLine} of its D2 source; regenerate it with \`${write}\``,
        { file: staleAt.file, line: staleAt.line },
      ),
    ];
  },
});
