/**
 * The board of a D2 diagram as D2.js compiled it, with each shape and edge placed at a line
 * of the page. D2.js decides what is drawn; the lenient reader only finds where it was
 * written, and an element it cannot place sits at the diagram's first line.
 */
import { ATTRIBUTES, statementsOf } from "./body.js";
import type { D2Edge, D2Graph, D2Shape } from "./d2.js";
import type { Diagram } from "./extract.js";
import { isEdge, writtenEdges, type Statement } from "./syntax.js";

/** A shape of the board. */
export interface BoardShape extends D2Shape {
  readonly line: number;
  /** Whether it has a label of its own: its rendered label is not its key. */
  readonly labelled: boolean;
  /** Whether another shape sits inside it. */
  readonly container: boolean;
}

/** An edge of the board. */
export interface BoardEdge extends D2Edge {
  readonly line: number;
}

/** A diagram's one board, in source order. */
export interface Board {
  readonly shapes: readonly BoardShape[];
  readonly edges: readonly BoardEdge[];
  readonly layoutEngine: string | null;
}

/** Where the source writes elements: each shape's first line, and every connection in order. */
interface Written {
  readonly shapes: Map<string, number>;
  readonly edges: { from: string; to: string; line: number }[];
}

function noteShape(written: Written, path: readonly string[], line: number): void {
  for (let length = 1; length <= path.length; length += 1) {
    const key = path.slice(0, length).join(".");
    if (!written.shapes.has(key)) written.shapes.set(key, line);
  }
}

function read(statements: readonly Statement[], scope: readonly string[], written: Written): void {
  for (const statement of statements) {
    if (
      scope.length === 0 &&
      (statement.segments[0] === "classes" || statement.segments[0] === "vars")
    )
      continue;
    if (isEdge(statement.key)) {
      for (const { from, to } of writtenEdges(statement.key)) {
        noteShape(written, [...scope, ...from], statement.line);
        noteShape(written, [...scope, ...to], statement.line);
        written.edges.push({
          from: [...scope, ...from].join("."),
          to: [...scope, ...to].join("."),
          line: statement.line,
        });
      }
      continue;
    }
    const attribute = statement.segments.findIndex((segment) => ATTRIBUTES.has(segment));
    const path = [
      ...scope,
      ...statement.segments.slice(0, attribute === -1 ? undefined : attribute),
    ];
    noteShape(written, path, statement.line);
    if (attribute === -1 && statement.children !== null) read(statement.children, path, written);
  }
}

/** The key of the shape a key sits in; empty at the root. */
function parentOf(key: string): string {
  const at = key.lastIndexOf(".");
  return at === -1 ? "" : key.slice(0, at);
}

/**
 * The role of a shape in a sequence diagram. D2.js gives a group (`edge-group`) the role
 * `actor`; it is told apart by what it holds: a reference to an actor beside it.
 */
function sequenceRole(shape: D2Shape, shapes: readonly D2Shape[]): string | null {
  if (shape.role !== "actor") return shape.role;
  const parent = parentOf(shape.key);
  const siblings = new Set(
    shapes.flatMap(({ key }) =>
      key !== shape.key && parentOf(key) === parent ? [key.split(".").at(-1) ?? key] : [],
    ),
  );
  const holdsReference = shapes.some(
    ({ key }) => key.startsWith(`${shape.key}.`) && siblings.has(key.split(".").at(-1) ?? key),
  );
  return holdsReference ? "group" : "actor";
}

/** The compiled board of a diagram, placed on its page. */
export function boardOf(graph: D2Graph, diagram: Diagram): Board {
  const written: Written = { shapes: new Map(), edges: [] };
  read(statementsOf(diagram), [], written);
  const keys = graph.shapes.map(({ key }) => key);
  const unused = [...written.edges];
  return {
    shapes: graph.shapes.map((shape) => ({
      ...shape,
      role: sequenceRole(shape, graph.shapes),
      line: written.shapes.get(shape.key) ?? diagram.source.line,
      labelled: shape.label !== (shape.key.split(".").at(-1) ?? shape.key),
      container: keys.some((other) => other.startsWith(`${shape.key}.`)),
    })),
    edges: graph.edges.map((edge) => {
      const at = unused.findIndex(({ from, to }) => from === edge.from && to === edge.to);
      const [place] = at === -1 ? [] : unused.splice(at, 1);
      return { ...edge, line: place?.line ?? diagram.source.line };
    }),
    layoutEngine: graph.layoutEngine,
  };
}
