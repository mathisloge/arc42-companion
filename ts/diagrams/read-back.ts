/**
 * Reading a D2 diagram back from its compiled graph, so the architect confirms what was
 * drawn (tool-package.md, `d2 read-back`). The diagram is compiled as published,
 * as it is validated; the page is not touched.
 */
import type { D2, D2Edge, D2Graph } from "./d2.js";
import type { Diagram } from "./extract.js";
import { published, type SkipReason, type UnitStyle } from "./published.js";
import { validated } from "./validate.js";

/** A shape as read back: its full key and the first line of its label. */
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
}

/** What reading one diagram back gave; `W` is why a unit's style is unread. */
export type ReadBack<W> =
  | {
      readonly kind: "read";
      readonly counts: { shapes: number; edges: number; containers: number };
      /** In source order. */
      readonly edges: readonly EdgeRead[];
      /** The shapes no edge touches, in source order. */
      readonly unconnected: readonly ShapeRead[];
    }
  /** D2 rejects it: its errors, at lines of the page. */
  | { readonly kind: "rejected"; readonly problems: readonly { line: number; message: string }[] }
  /** Not read: it includes other files, or the style it follows is unread. */
  | { readonly kind: "skipped"; readonly why: SkipReason<W> };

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
  const edges = read.edges.map(({ from, to, kind, label }) => ({ from, to, kind, label }));
  const touched = new Set(edges.flatMap(({ from, to }) => [from.key, to.key]));
  const keys = read.shapes.map(({ key }) => key);
  const containers = keys.filter((key) => keys.some((other) => other.startsWith(`${key}.`)));
  return {
    kind: "read",
    counts: { shapes: keys.length, edges: edges.length, containers: containers.length },
    edges,
    unconnected: read.shapes
      .filter(({ key }) => !touched.has(key))
      .map(({ key, label }) => ({
        key,
        label,
      })),
  };
}

/** A shape of a graph read: its key, the first line of its label and its classes. */
interface GraphShape extends ShapeRead {
  readonly classes: readonly string[];
}

/** An edge of a graph read, with D2's id of it and its classes. */
interface GraphEdge extends EdgeRead {
  readonly id: string;
  readonly classes: readonly string[];
}

/** A compiled graph as it is read back: labels by their first line, and edges with both ends. */
export function readGraph(graph: D2Graph): {
  shapes: readonly GraphShape[];
  edges: readonly GraphEdge[];
} {
  const shapes = graph.shapes.map(({ key, label, classes }) => ({
    key,
    label: firstLine(label),
    classes,
  }));
  const labels = new Map(shapes.map(({ key, label }) => [key, label]));
  const shape = (key: string): ShapeRead => ({ key, label: labels.get(key) ?? key });
  const edges = graph.edges.map(({ id, from, to, kind, label, classes }) => ({
    id,
    from: shape(from),
    to: shape(to),
    kind,
    label: firstLine(label),
    classes,
  }));
  return { shapes, edges };
}
