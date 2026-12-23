/**
 * Reading a D2 diagram back from its compiled graph, so the architect confirms what was
 * drawn (tool-package.md, `d2 read-back`). The diagram is compiled as published,
 * as it is validated; the page is not touched.
 */
import { drawnEnds, type D2, type D2Edge, type D2Graph } from "./d2.js";
import type { Diagram } from "./extract.js";
import { published, type SkipReason, type UnitStyle } from "./published.js";
import { validated } from "./validate.js";

/**
 * A shape or a port as read back: its full key and the first line of its label, a port's after
 * its shape's (`Shop · Card payment`).
 */
export interface ShapeRead {
  readonly key: string;
  readonly label: string;
}

/** An edge as read back; an empty label stays empty. */
export interface EdgeRead {
  readonly from: ShapeRead;
  readonly to: ShapeRead;
  readonly kind: D2Edge["kind"];
  readonly label: string;
  /** Whether it ends at a port of a `boundary` shape, where it has no label by design. */
  readonly atBoundary: boolean;
}

/** What reading one diagram back gave; `W` is why a unit's style is unread. */
export type ReadBack<W> =
  | {
      readonly kind: "read";
      /** A port counts as no shape, and a shape that holds only ports as no container. */
      readonly counts: { shapes: number; edges: number; containers: number; ports: number };
      /** In source order. */
      readonly edges: readonly EdgeRead[];
      /** The shapes no edge touches, then the ports, each in source order. */
      readonly unconnected: readonly ShapeRead[];
    }
  /** D2 rejects it: its errors, at lines of the diagram's source file. */
  | { readonly kind: "rejected"; readonly problems: readonly { line: number; message: string }[] }
  /** Not read: it includes other files, or the style it follows is unread. */
  | { readonly kind: "skipped"; readonly why: SkipReason<W> };

/** An edge's label as a line of text ends with it: `: <label>`, or nothing for none by design. */
export function labelSaid({ label, atBoundary }: Pick<EdgeRead, "label" | "atBoundary">): string {
  if (label !== "") return `: ${label}`;
  return atBoundary ? "" : ": (no label)";
}

const firstLine = (text: string): string => text.split("\n")[0] ?? "";

/** Read one D2 diagram back from its compiled graph. */
export async function readBack<W>(
  d2: D2,
  diagram: Diagram,
  unit: UnitStyle<W>,
): Promise<ReadBack<W>> {
  const source = published(diagram, unit);
  if ("kind" in source) return { kind: "skipped", why: source };
  const check = await validated(d2, diagram, source);
  if (check.problems.length > 0) return { kind: "rejected", problems: check.problems };
  let graph;
  try {
    graph = check.board ?? (await d2.graph(check.source));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { kind: "rejected", problems: [{ line: diagram.line, message }] };
  }
  const read = readGraph(graph);
  const edges = read.edges.map(({ from, to, kind, label, atBoundary }) => ({
    from,
    to,
    kind,
    label,
    atBoundary,
  }));
  // An edge at a port touches the port and the shape it sits on.
  const touched = new Set(
    graph.edges.flatMap(({ from, to, fromPort, toPort }) => [from, to, fromPort, toPort]),
  );
  const keys = read.shapes.map(({ key }) => key);
  const containers = keys.filter((key) => keys.some((other) => other.startsWith(`${key}.`)));
  return {
    kind: "read",
    counts: {
      shapes: keys.length,
      edges: edges.length,
      containers: containers.length,
      ports: read.ports.length,
    },
    edges,
    unconnected: [...read.shapes, ...read.ports]
      .filter(({ key }) => !touched.has(key))
      .map(({ key, label }) => ({
        key,
        label,
      })),
  };
}

/** A shape or a port of a graph read, with its classes. */
interface GraphShape extends ShapeRead {
  /** The first line of its own label: a port's without its shape's. */
  readonly name: string;
  readonly classes: readonly string[];
  readonly port: boolean;
}

/** An edge of a graph read, with D2's id of it and its classes. */
interface GraphEdge extends EdgeRead {
  readonly id: string;
  readonly classes: readonly string[];
}

/** A compiled graph as it is read back: labels by their first line, and edges with both ends. */
export function readGraph(graph: D2Graph): {
  shapes: readonly GraphShape[];
  ports: readonly GraphShape[];
  edges: readonly GraphEdge[];
} {
  const shapes = graph.shapes.map(({ key, label, classes }) => {
    const name = firstLine(label);
    return { key, label: name, name, classes, port: false };
  });
  const names = new Map(shapes.map(({ key, name }) => [key, name]));
  const ports = graph.ports.map(({ key, label, shape: holder }) => {
    const name = firstLine(label);
    return {
      key,
      label: `${names.get(holder) ?? holder} · ${name}`,
      name,
      classes: [],
      port: true,
    };
  });
  const labels = new Map([...shapes, ...ports].map(({ key, label }) => [key, label]));
  const boundaries = new Set(
    shapes.flatMap(({ key, classes }) => (classes.includes("boundary") ? [key] : [])),
  );
  const shape = (key: string): ShapeRead => ({ key, label: labels.get(key) ?? key });
  const edges = graph.edges.map((edge) => {
    const { id, from, to, fromPort, toPort, kind, label, classes } = edge;
    const ends = drawnEnds(edge);
    return {
      id,
      from: shape(ends.from),
      to: shape(ends.to),
      kind,
      label: firstLine(label),
      atBoundary:
        (fromPort !== null && boundaries.has(from)) || (toPort !== null && boundaries.has(to)),
      classes,
    };
  });
  return { shapes, ports, edges };
}
