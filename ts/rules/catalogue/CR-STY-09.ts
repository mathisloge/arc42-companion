/**
 * CR-STY-09 Copied style block equals the effective style: a Markdown fence and an adopted D2
 * file carry the unit's effective style between `arc42:style` markers when they use a class of
 * it they do not define; an AsciiDoc block includes the style file instead. An adopted D2 file
 * is read once in the run (the diagrams view), and one that units with differing effective
 * styles reference is reported for that alone.
 */
import {
  diagrams,
  firstDifference,
  STYLE_BEGIN,
  STYLE_END,
  withoutTrailingBlanks,
  type D2Diagram,
} from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

/** The last part of a path or include target: a file's name. */
const nameOf = (target: string): string =>
  target.slice(Math.max(target.lastIndexOf("/"), target.lastIndexOf("$")) + 1);

/**
 * What is wrong with the style the diagram carries, at which line, if anything. `recorded`
 * says where the style file is named, for a block that includes another `.d2` file instead.
 */
function problem(
  { diagram, borrowed }: D2Diagram,
  effective: {
    readonly lines: readonly string[];
    readonly described: string;
    readonly file: string | null;
  },
  recorded: string,
): { line: number; message: string } | null {
  const [first] = borrowed;
  const uses = first === undefined ? "" : `class "${first.name}" of ${effective.described}`;
  if (diagram.styleCarrier === "include") {
    if (first === undefined || diagram.styleInclude !== null) return null;
    // The record disagrees with the diagram: it includes another style instead (ADR 0029).
    const other = diagram.includes.find(({ target }) => target.endsWith(".d2"));
    const style = nameOf(effective.file ?? "");
    // The style file's name in another place (`ops:partial$<name>`) is named by its target.
    const shown = other === undefined || nameOf(other.target) !== style ? null : other.target;
    return {
      line: diagram.source.line,
      message:
        other === undefined
          ? `the diagram uses ${uses} without defining it, and does not include the style file`
          : `Includes ${shown ?? nameOf(other.target)}, not the style file ${style}${recorded}.`,
    };
  }
  const block = diagram.styleBlock;
  if (block === null) {
    return first === undefined
      ? null
      : {
          line: diagram.source.line,
          message: `the diagram uses ${uses} without defining it, and has no style block (${STYLE_BEGIN} … end)`,
        };
  }
  const index = firstDifference(withoutTrailingBlanks(block.lines), effective.lines);
  if (index === null) return null;
  return {
    line: index < block.lines.length ? block.begin + 1 + index : block.end,
    message: `the style block differs from ${effective.described} at its line ${index + 1}`,
  };
}

/** Where the style file is named, as the message of a block that includes another says it. */
function recordedBy(record: {
  readonly mode: string;
  readonly site: { readonly kind: string };
}): string {
  if (record.site.kind !== "antora") return "";
  return record.mode === "subsystem"
    ? " that the System documentation's arc42.yml records"
    : " that arc42.yml records";
}

export default defineRule({
  id: "CR-STY-09",
  severity: "error",
  title: "Copied style block equals the effective style",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    const { d2, style } = diagrams(unit);
    const { effective } = style;
    return d2.flatMap((facts) => {
      const { source, unterminated } = facts.diagram;
      // A begin marker with no end is reported even while the effective style is not decided.
      if (unterminated !== null) {
        const message = `the style block has no ${STYLE_END} marker`;
        return [finding(message, source.at(unterminated))];
      }
      if (effective === null) return [];
      if (facts.differingStyles !== null) {
        const held = facts.differingStyles.map(
          (adopter) => `${adopter.unit} (${adopter.effective?.described ?? "no style"})`,
        );
        const message = `the file is referenced by units whose effective styles differ, so it cannot carry both: ${held.join(", ")}`;
        return [finding(message, source.at(source.line))];
      }
      // An AsciiDoc block is held to the style file only; the default style has no file to include.
      if (facts.diagram.styleCarrier === "include" && style.style === null) return [];
      const found = problem(facts, effective, recordedBy(unit.record));
      return found === null ? [] : [finding(found.message, source.at(found.line))];
    });
  },
});
