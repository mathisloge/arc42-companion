/**
 * The board of a D2 diagram as D2.js compiled it, with each shape and edge placed at a line
 * of its source file. D2.js decides what is drawn; the lenient reader only finds where it was
 * written, and an element it cannot place sits at the diagram's first line.
 */
import { ATTRIBUTES, statementsOf } from "./body.js";
import { drawnEnds, type D2Edge, type D2Graph, type D2Port, type D2Shape } from "./d2.js";
import type { Diagram } from "./extract.js";
import { isEdge, writtenEdges, type Statement } from "./syntax.js";

/** A shape of the board. */
export interface BoardShape extends D2Shape {
  readonly line: number;
  /** Whether it has a label of its own: its rendered label is not its key. */
  readonly labelled: boolean;
  /** Whether another shape sits inside it; a port is none. */
  readonly container: boolean;
}

/** A port of the board. */
export interface BoardPort extends D2Port {
  readonly line: number;
  /** Whether it has a label of its own: its rendered label is not its key. */
  readonly labelled: boolean;
}

/** An edge of the board. */
export interface BoardEdge extends D2Edge {
  readonly line: number;
}

/** A diagram's one board, in source order. */
export interface Board {
  /** The shapes, without the ports. */
  readonly shapes: readonly BoardShape[];
  readonly ports: readonly BoardPort[];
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

/**
 * The key D2 draws what is written inside a message group under: a group is no scope, so
 * `declined.payment` is the actor `payment` beside the group. A group keeps its own key.
 */
function drawnKey(key: string, groups: ReadonlySet<string>): string {
  if (groups.has(key)) return key;
  const segments = key.split(".");
  return segments
    .filter((_, index) => !groups.has(segments.slice(0, index + 1).join(".")))
    .join(".");
}

/** What is written, by the keys D2 draws it under. */
function drawnAs({ shapes, edges }: Written, groups: ReadonlySet<string>): Written {
  const drawn: Written = {
    shapes: new Map(),
    edges: edges.map(({ from, to, line }) => ({
      from: drawnKey(from, groups),
      to: drawnKey(to, groups),
      line,
    })),
  };
  for (const [key, line] of shapes) {
    const own = drawnKey(key, groups);
    if (!drawn.shapes.has(own)) drawn.shapes.set(own, line);
  }
  return drawn;
}

const groupsOf = (shapes: readonly D2Shape[]): Set<string> =>
  new Set(shapes.flatMap(({ key, role }) => (role === "group" ? [key] : [])));

/** The shape that the source writes under the key path `path`; undefined when it is none. */
export function writtenShape({ shapes }: Board, path: string): BoardShape | undefined {
  const drawn = drawnKey(path, groupsOf(shapes));
  // D2 quotes a part of a key that holds a dot; a path of the source has no quotes.
  return shapes.find(({ key }) => key.replaceAll('"', "") === drawn);
}

/** The compiled board of a diagram, placed in its source file. */
export function boardOf(graph: D2Graph, diagram: Diagram): Board {
  const source: Written = { shapes: new Map(), edges: [] };
  read(statementsOf(diagram), [], source);
  const written = drawnAs(source, groupsOf(graph.shapes));
  const keys = graph.shapes.map(({ key }) => key);
  const unused = [...written.edges];
  const placed = ({ key, label }: D2Shape | D2Port) => ({
    line: written.shapes.get(key) ?? diagram.source.line,
    labelled: label !== (key.split(".").at(-1) ?? key),
  });
  return {
    shapes: graph.shapes.map((shape) => ({
      ...shape,
      ...placed(shape),
      container: keys.some((other) => other.startsWith(`${shape.key}.`)),
    })),
    ports: graph.ports.map((port) => ({ ...port, ...placed(port) })),
    edges: graph.edges.map((edge) => {
      const ends = drawnEnds(edge);
      const at = unused.findIndex(({ from, to }) => from === ends.from && to === ends.to);
      const [place] = at === -1 ? [] : unused.splice(at, 1);
      return { ...edge, line: place?.line ?? diagram.source.line };
    }),
    layoutEngine: graph.layoutEngine,
  };
}
