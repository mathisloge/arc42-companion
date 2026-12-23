/**
 * The preview of a changed diagram (tool-package.md, `d2 preview`; ADR 0026): the before and
 * the after rendered with D2.js, the after with the change drawn on top of each element's own
 * class, and one text line per changed edge or shape. The page is not touched: the marks
 * live only in the source the after is rendered from.
 */
import type { D2 } from "./d2.js";
import type { Diagram } from "./extract.js";
import { labelSaid, readGraph } from "./read-back.js";
import { published, type SkipReason, type UnitStyle } from "./published.js";
import { validated } from "./validate.js";

/** The colour an added or changed edge or shape is drawn in. */
const MARK = "#d6336c";
/** The colour of a removed edge's or shape's ghost. */
const GHOST = "#9e9e9e";
const GHOST_STYLE = `style: {stroke: "${GHOST}"; stroke-dash: 4; font-color: "${GHOST}"; opacity: 0.6}`;

/** How each kind of edge is written in a change line and in D2. */
export const ARROWS = { directed: "→", undirected: "—", "two-way": "↔" } as const;
const CONNECTIONS = { directed: "->", undirected: "--", "two-way": "<->" } as const;

/** One of D2's errors: its message at a line of `file`, relative to the unit folder. */
export interface Problem {
  readonly file: string;
  readonly line: number;
  readonly message: string;
}

/** What previewing one diagram gave; `W` is why a unit's style is unread. */
export type Preview<W> =
  | {
      readonly kind: "drawn";
      /** The SVG of the before; null when there is none. */
      readonly before: string | null;
      /** The SVG of the after, the change marked. */
      readonly after: string;
      /** One line per changed edge, then per changed shape: `+ A → B: label`. */
      readonly changes: readonly string[];
    }
  /** D2 rejects the after: its errors, each at a line of the file it counts in. */
  | { readonly kind: "rejected"; readonly problems: readonly Problem[] }
  /** Not drawn: it includes other files, or the style it follows is unread. */
  | { readonly kind: "skipped"; readonly why: SkipReason<W> };

type Read = ReturnType<typeof readGraph>;
type Edge = Read["edges"][number];
type Shape = Read["shapes"][number];

/** A diagram compiled as published, or why it is not. */
async function compiled<W>(
  d2: D2,
  diagram: Diagram,
  unit: UnitStyle<W>,
): Promise<{ source: string; read: Read } | Exclude<Preview<W>, { kind: "drawn" }>> {
  const source = published(diagram, unit);
  if ("kind" in source) return { kind: "skipped", why: source };
  const check = await validated(d2, diagram, source);
  if (check.problems.length > 0) {
    // D2's lines count in the diagram's source: its page, or the adopted D2 file it draws.
    const file = diagram.source.file;
    return { kind: "rejected", problems: check.problems.map((each) => ({ ...each, file })) };
  }
  try {
    return { source: check.source, read: readGraph(check.board ?? (await d2.graph(check.source))) };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { kind: "rejected", problems: [{ file: diagram.page, line: diagram.line, message }] };
  }
}

const sameEnds = (a: Edge, b: Edge): boolean =>
  a.from.key === b.from.key && a.to.key === b.to.key && a.kind === b.kind;

/** The after's edges against the before's: an edge is the same by its ends and kind. */
function edgeChanges(before: readonly Edge[], after: readonly Edge[]) {
  const unused = new Set(before);
  const matched = new Map<Edge, Edge>();
  const take = (edge: Edge, same: (old: Edge) => boolean): void => {
    const old = [...unused].find((candidate) => sameEnds(candidate, edge) && same(candidate));
    if (old === undefined) return;
    unused.delete(old);
    matched.set(edge, old);
  };
  for (const edge of after) take(edge, (old) => old.label === edge.label);
  for (const edge of after) if (!matched.has(edge)) take(edge, () => true);
  return {
    added: after.filter((edge) => !matched.has(edge)),
    changed: after.flatMap((edge) => {
      const old = matched.get(edge);
      return old !== undefined && old.label !== edge.label ? [{ edge, old }] : [];
    }),
    removed: [...unused],
  };
}

const labelOf = (label: string): string => label || "(no label)";
const ends = ({ from, to, kind }: Edge): string => `${from.label} ${ARROWS[kind]} ${to.label}`;
const classesOf = (classes: readonly string[]): string =>
  classes.length === 0 ? "" : `class: [${classes.join("; ")}]; `;

/** The after's source with the change drawn on top: marks, and the ghosts of what went. */
function marked(
  source: string,
  marks: { edges: readonly Edge[]; shapes: readonly Shape[] },
  ghosts: { edges: readonly Edge[]; shapes: readonly Shape[] },
): string {
  const lines = [
    ...marks.edges.map(({ id }) => `${id}.style.stroke: "${MARK}"`),
    ...marks.shapes.map(({ key }) => `${key}.style.stroke: "${MARK}"`),
    ...ghosts.shapes.map(
      ({ key, name, classes, port }) =>
        `${key}: ${JSON.stringify(name)} {${port ? "shape: port; " : classesOf(classes)}${GHOST_STYLE}}`,
    ),
    ...ghosts.edges.map(
      ({ from, to, kind, label, classes }) =>
        `${from.key} ${CONNECTIONS[kind]} ${to.key}: ${JSON.stringify(label)} {${classesOf(classes)}${GHOST_STYLE}}`,
    ),
  ];
  return `${source.replace(/\n?$/u, "\n")}${lines.join("\n")}\n`;
}

/** How many edges the after adds, removes and relabels against the before. */
export interface EdgeCounts {
  readonly added: number;
  readonly removed: number;
  readonly changed: number;
}

/** Draws the change of a diagram that has an after; each call draws again. */
export type DrawChange<W> = () => Promise<Preview<W>>;

/**
 * What changed in a D2 diagram against its before, each side read by D2.js once: the counts
 * and the change lines come from the same reads, so they agree.
 */
export interface DiagramChange<W> {
  /** The after the change is of; null for a removed diagram. */
  readonly after: Diagram | null;
  /**
   * The edges counted as the preview's change lines count them, a missing version having
   * none; null when D2 cannot read either side.
   */
  readonly counts: EdgeCounts | null;
  /**
   * Draw the change from those reads: the after with it marked, the before, and one line per
   * changed edge or shape. A before D2 cannot read is no before here: everything in the after
   * counts as added. Null for a removed diagram, which has nothing to draw.
   */
  readonly preview: DrawChange<W> | null;
}

/** The change of a diagram that has an after, which can always be drawn. */
export type DrawableChange<W> = DiagramChange<W> & {
  readonly after: Diagram;
  readonly preview: DrawChange<W>;
};

/** One version of a diagram with the style its unit has in that version. */
export interface StyledDiagram<W> {
  readonly diagram: Diagram;
  readonly style: UnitStyle<W>;
}

/**
 * Compare a D2 diagram with its before, each side in its own style: `after` is null for a
 * removed diagram, `before` for an added one. Reads the after, then the before; a before is not
 * read when D2 cannot read the after, since nothing is then counted against it or drawn.
 */
export function diagramChange<W>(
  d2: D2,
  after: StyledDiagram<W>,
  before: StyledDiagram<W> | null,
): Promise<DrawableChange<W>>;
export function diagramChange<W>(
  d2: D2,
  after: StyledDiagram<W> | null,
  before: StyledDiagram<W> | null,
): Promise<DiagramChange<W>>;
export async function diagramChange<W>(
  d2: D2,
  after: StyledDiagram<W> | null,
  before: StyledDiagram<W> | null,
): Promise<DiagramChange<W>> {
  const now = after === null ? null : await compiled(d2, after.diagram, after.style);
  const unread = now !== null && "kind" in now;
  const then = before === null || unread ? null : await compiled(d2, before.diagram, before.style);
  const edgesOf = (side: typeof now): readonly Edge[] | null =>
    side === null ? [] : "kind" in side ? null : side.read.edges;
  const nowEdges = edgesOf(now);
  const thenEdges = edgesOf(then);
  const counted = nowEdges === null || thenEdges === null ? null : edgeChanges(thenEdges, nowEdges);
  return {
    after: after?.diagram ?? null,
    counts:
      counted === null
        ? null
        : {
            added: counted.added.length,
            removed: counted.removed.length,
            changed: counted.changed.length,
          },
    preview:
      now === null
        ? null
        : async () =>
            "kind" in now ? now : drawn(d2, now, then !== null && !("kind" in then) ? then : null),
  };
}

/** The after drawn against the before, both read by D2; `old` is null when there is none. */
async function drawn<W>(
  d2: D2,
  now: { source: string; read: Read },
  old: { source: string; read: Read } | null,
): Promise<Preview<W>> {
  const edges = edgeChanges(old?.read.edges ?? [], now.read.edges);
  // A port is marked, ghosted and listed as a shape is; the ghost of its shape comes before its own.
  const newShapes = [...now.read.shapes, ...now.read.ports];
  const oldShapes = new Map(
    [...(old?.read.shapes ?? []), ...(old?.read.ports ?? [])].map((shape) => [shape.key, shape]),
  );
  const newKeys = new Set(newShapes.map(({ key }) => key));
  const addedShapes = newShapes.filter(({ key }) => !oldShapes.has(key));
  const changedShapes = newShapes.flatMap((shape) => {
    const was = oldShapes.get(shape.key);
    return was !== undefined && was.name !== shape.name ? [{ shape, was }] : [];
  });
  const removedShapes = [...oldShapes.values()].filter(({ key }) => !newKeys.has(key));
  const changes = [
    ...now.read.edges.flatMap((edge) => {
      if (edges.added.includes(edge)) return [`+ ${ends(edge)}${labelSaid(edge)}`];
      const change = edges.changed.find((found) => found.edge === edge);
      if (change === undefined) return [];
      return [`~ ${ends(edge)}: ${labelOf(change.old.label)} → ${labelOf(edge.label)}`];
    }),
    ...edges.removed.map((edge) => `- ${ends(edge)}${labelSaid(edge)}`),
    ...newShapes.flatMap((shape) => {
      if (addedShapes.includes(shape)) return [`+ ${shape.label}`];
      const change = changedShapes.find((found) => found.shape === shape);
      return change === undefined ? [] : [`~ ${change.was.label} → ${shape.label}`];
    }),
    ...removedShapes.map(({ label }) => `- ${label}`),
  ];
  const source = marked(
    now.source,
    {
      edges: [...edges.added, ...edges.changed.map(({ edge }) => edge)],
      shapes: [...addedShapes, ...changedShapes.map(({ shape }) => shape)],
    },
    { edges: edges.removed, shapes: removedShapes },
  );
  return {
    kind: "drawn",
    before: old === null ? null : await d2.render(old.source),
    // Should D2 refuse the marks (a key it cannot be referred to by), the after goes unmarked.
    after: await d2.render(source).catch(() => d2.render(now.source)),
    changes,
  };
}
