/**
 * Validating a diagram with D2.js, as published (`published.ts`): with the style its
 * published form sees. A diagram that includes other files cannot be read so and is not
 * validated.
 */
import { boardOf, type Board } from "./board.js";
import type { D2 } from "./d2.js";
import type { Diagram } from "./extract.js";
import { pageLine } from "./body.js";
import { published, type Published, type UnitStyle } from "./published.js";

/** What D2.js said about one D2 diagram. */
export type D2Check =
  /** D2 read it; its errors, at lines of the diagram's source file, and the source as published. */
  | {
      readonly kind: "validated";
      readonly problems: readonly { line: number; message: string }[];
      readonly source: string;
      /** The compiled board; null when D2 rejects the diagram. */
      readonly board: Board | null;
    }
  /** Not validated: it includes other files, or the style it includes cannot be read. */
  | { readonly kind: "skipped" }
  /** D2.js could not load. */
  | { readonly kind: "unavailable" };

/** What validating asks of D2.js. */
export type D2Compiler = Pick<D2, "validate" | "graph">;

/** Validate a diagram's published source with D2.js, which compiles it when it is valid. */
export async function validated(
  d2: D2Compiler,
  diagram: Diagram,
  { text, styleLines }: Published,
): Promise<Extract<D2Check, { kind: "validated" }>> {
  const { problems } = await d2.validate(text);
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
  d2: D2Compiler | null,
  diagram: Diagram,
  unit: UnitStyle<W>,
): Promise<D2Check> {
  if (d2 === null) return { kind: "unavailable" };
  const source = published(diagram, unit);
  return "kind" in source ? { kind: "skipped" } : validated(d2, diagram, source);
}
