/**
 * Validating a diagram with D2.js. A diagram is validated with its style expanded: a diagram
 * that carries the style markers or style include of the Diagram guide with the unit's
 * effective style, any other with the unit's style file if it has one. A diagram that
 * includes other files cannot be expanded and is not validated.
 */
import { boardOf, type Board } from "./board.js";
import type { D2 } from "./d2.js";
import type { Style } from "./style.js";
import type { Diagram } from "./extract.js";
import { expandStyle, hasOtherIncludes, pageLine, sourceOf } from "./body.js";

/** What D2.js said about one D2 diagram. */
export type D2Check =
  /** D2 read it; its errors, at lines of the page, and the source with its style expanded. */
  | {
      readonly kind: "validated";
      readonly problems: readonly { line: number; message: string }[];
      readonly source: string;
      /** The compiled board; null when D2 rejects the diagram. */
      readonly board: Board | null;
    }
  /** Not validated: it includes other files, or the style it follows cannot be read. */
  | { readonly kind: "skipped" }
  /** D2.js could not load. */
  | { readonly kind: "unavailable" };

/** What a diagram is validated against, from the unit it sits in (the workspace's `DiagramStyle`). */
export interface UnitStyle {
  /** The unit's style file; null when it has none or cannot be read. */
  readonly style: Style | null;
  /** The style a diagram that follows the Diagram guide is expanded with; null when it cannot be read. */
  readonly effective: Style | null;
}

/** The style a diagram is expanded with, or null when it is expanded with none. */
function styleFor(diagram: Diagram, { style, effective }: UnitStyle): Style | null | "unreadable" {
  const follows = diagram.styleBlock !== null || diagram.styleInclude !== null;
  if (!follows) return style;
  return effective ?? "unreadable";
}

/** Validate one D2 diagram; `d2` is null when D2.js could not load. */
export async function checkDiagram(
  d2: D2 | null,
  diagram: Diagram,
  unit: UnitStyle,
): Promise<D2Check> {
  if (d2 === null) return { kind: "unavailable" };
  const style = styleFor(diagram, unit);
  if (hasOtherIncludes(diagram) || style === "unreadable") return { kind: "skipped" };
  const { text, styleLines } = expandStyle(sourceOf(diagram), style);
  const problems = await d2.validate(text);
  let board: Board | null = null;
  if (problems.length === 0) {
    board = await d2.graph(text).then(
      (graph) => boardOf(graph, diagram),
      () => null,
    );
  }
  return {
    board,
    kind: "validated",
    problems: problems.map(({ line, message }) => ({
      line: pageLine(diagram, line, styleLines),
      message,
    })),
    source: text,
  };
}
