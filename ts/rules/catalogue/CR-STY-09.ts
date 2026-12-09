/** CR-STY-09 Markdown style block equals the style file. */
import {
  diagrams,
  firstDifference,
  STYLE_BEGIN,
  STYLE_END,
  type D2Diagram,
} from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

/** What is wrong with the diagram's style block, at which line, if anything. */
function problem(
  { diagram, classUses }: D2Diagram,
  style: { lines: readonly string[]; described: string },
): { line: number; message: string } | null {
  const block = diagram.styleBlock;
  if (block === null) {
    return classUses.length === 0
      ? null
      : {
          line: diagram.source.line,
          message: `the diagram uses classes but has no style block (${STYLE_BEGIN} … end)`,
        };
  }
  if (block.end === null) {
    return { line: block.begin, message: `the style block has no ${STYLE_END} marker` };
  }
  const index = firstDifference(block.lines, style.lines);
  if (index === null) return null;
  return {
    line: index < block.lines.length ? block.begin + 1 + index : block.end,
    message: `the style block differs from ${style.described} at its line ${index + 1}`,
  };
}

export default defineRule({
  id: "CR-STY-09",
  severity: "error",
  title: "Markdown style block equals `diagram-style.d2`",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    const { d2, style } = diagrams(unit);
    if (style.style === null) return [];
    const wanted = style.style;
    return d2.flatMap((facts) => {
      if (facts.diagram.format.styleCarrier !== "pasted") return [];
      const found = problem(facts, wanted);
      return found === null ? [] : [finding(found.message, facts.diagram.source.at(found.line))];
    });
  },
});
