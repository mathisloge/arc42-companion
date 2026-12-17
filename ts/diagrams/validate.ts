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

/**
 * What a diagram is validated against, from the unit it sits in (the workspace's
 * `DiagramStyle`): its style file and the style a diagram that follows the Diagram guide is
 * expanded with, or, when that style cannot be read, the unit's fact of why (`W`), which this
 * module carries and never reads.
 */
export type UnitStyle<W> =
  | {
      /** The unit's style file; null when it has none or it is undecided. */
      readonly style: Style | null;
      readonly effective: Style;
      readonly unread: null;
    }
  | { readonly style: null; readonly effective: null; readonly unread: W };

/** Why a diagram is not expanded: it includes other files, or the style it follows is unread (`W`: why). */
export type SkipReason<W> =
  { readonly kind: "includes" } | { readonly kind: "style"; readonly unread: W };

/** A diagram's source with its style expanded, and how many style lines went in. */
interface Expanded {
  readonly text: string;
  readonly styleLines: number;
}

/** The source of a diagram with its style expanded, or why it is not expanded. */
export function expanded<W>(diagram: Diagram, unit: UnitStyle<W>): Expanded | SkipReason<W> {
  if (hasOtherIncludes(diagram)) return { kind: "includes" };
  const follows = diagram.styleBlock !== null || diagram.styleInclude !== null;
  if (!follows) return expandStyle(sourceOf(diagram), unit.style);
  if (unit.effective === null) return { kind: "style", unread: unit.unread };
  return expandStyle(sourceOf(diagram), unit.effective);
}

/** Validate an expanded diagram with D2.js, which compiles it when it is valid. */
export async function validated(
  d2: D2,
  diagram: Diagram,
  { text, styleLines }: Expanded,
): Promise<Extract<D2Check, { kind: "validated" }>> {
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

/** Validate one D2 diagram; `d2` is null when D2.js could not load. */
export async function checkDiagram<W>(
  d2: D2 | null,
  diagram: Diagram,
  unit: UnitStyle<W>,
): Promise<D2Check> {
  if (d2 === null) return { kind: "unavailable" };
  const source = expanded(diagram, unit);
  return "kind" in source ? { kind: "skipped" } : validated(d2, diagram, source);
}
