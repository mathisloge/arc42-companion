/**
 * The preview of a changed diagram (tool-package.md, `d2 preview`; ADR 0026): the before and
 * the after rendered with D2.js, the after with the change drawn on top of each element's own
 * class, and one text line per changed edge or shape. The page is not touched: the marks
 * live only in the source the after is rendered from.
 */
import type { D2 } from "./d2.js";
import type { Diagram } from "./extract.js";
import { readGraph } from "./read-back.js";
import { checkDiagram, type UnitStyle } from "./validate.js";
import { hasOtherIncludes } from "./body.js";

/** The colour an added or changed edge or shape is drawn in. */
const MARK = "#d6336c";
/** The colour of a removed edge's or shape's ghost. */
const GHOST = "#9e9e9e";
const GHOST_STYLE = `style: {stroke: "${GHOST}"; stroke-dash: 4; font-color: "${GHOST}"; opacity: 0.6}`;

/** How each kind of edge is written in a change line and in D2. */
export const ARROWS = { directed: "→", undirected: "—", "two-way": "↔" } as const;
const CONNECTIONS = { directed: "->", undirected: "--", "two-way": "<->" } as const;

/** What previewing one diagram gave. */
export type Preview =
  | {
      readonly kind: "drawn";
      /** The SVG of the before; null when there is none. */
      readonly before: string | null;
      /** The SVG of the after, the change marked. */
      readonly after: string;
      /** One line per changed edge, then per changed shape: `+ A → B: label`. */
      readonly changes: readonly string[];
    }
  /** D2 rejects the after: its errors, at lines of the page. */
  | { readonly kind: "rejected"; readonly problems: readonly { line: number; message: string }[] }
  /** Not drawn: it includes other files, or the style it follows cannot be read. */
  | { readonly kind: "skipped"; readonly reason: "includes" | "style" };

/**
 * Why a diagram's preview was not rendered, as a fact: it was skipped (`Preview`), its page is
 * in no unit, D2.js could not load, or the rasteriser or D2 failed with its own `message`.
 */
export type NotRendered =
  | { readonly kind: Extract<Preview, { kind: "skipped" }>["reason"] | "no-unit" | "no-engine" }
  | { readonly kind: "message"; readonly message: string };

type Read = ReturnType<typeof readGraph>;
type Edge = Read["edges"][number];
type Shape = Read["shapes"][number];

/** A diagram compiled with its style expanded, or why it is not. */
async function compiled(
  d2: D2,
  diagram: Diagram,
  unit: UnitStyle,
): Promise<{ source: string; read: Read } | Exclude<Preview, { kind: "drawn" }>> {
  const check = await checkDiagram(d2, diagram, unit);
  if (check.kind !== "validated") {
    return { kind: "skipped", reason: hasOtherIncludes(diagram) ? "includes" : "style" };
  }
  if (check.problems.length > 0) return { kind: "rejected", problems: check.problems };
  try {
    return { source: check.source, read: readGraph(check.board ?? (await d2.graph(check.source))) };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { kind: "rejected", problems: [{ line: diagram.line, message }] };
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
      ({ key, label, classes }) =>
        `${key}: ${JSON.stringify(label)} {${classesOf(classes)}${GHOST_STYLE}}`,
    ),
    ...ghosts.edges.map(
      ({ from, to, kind, label, classes }) =>
        `${from.key} ${CONNECTIONS[kind]} ${to.key}: ${JSON.stringify(label)} {${classesOf(classes)}${GHOST_STYLE}}`,
    ),
  ];
  return `${source.replace(/\n?$/u, "\n")}${lines.join("\n")}\n`;
}

/**
 * How many edges a D2 diagram adds, removes and relabels against its before, counted as the
 * preview's change lines count them, without drawing; a missing version has no edges. Null
 * when D2 reads either not.
 */
export async function edgeCounts(
  d2: D2,
  after: Diagram | null,
  before: Diagram | null,
  unit: UnitStyle,
): Promise<{ added: number; removed: number; changed: number } | null> {
  const edgesOf = async (diagram: Diagram | null): Promise<readonly Edge[] | null> => {
    if (diagram === null) return [];
    const read = await compiled(d2, diagram, unit);
    return "kind" in read ? null : read.read.edges;
  };
  const now = await edgesOf(after);
  const then = await edgesOf(before);
  if (now === null || then === null) return null;
  const { added, removed, changed } = edgeChanges(then, now);
  return { added: added.length, removed: removed.length, changed: changed.length };
}

/** Preview one D2 diagram against its before; `before` is null when there is none. */
export async function previewDiagram(
  d2: D2,
  after: Diagram,
  before: Diagram | null,
  unit: UnitStyle,
): Promise<Preview> {
  const now = await compiled(d2, after, unit);
  if ("kind" in now) return now;
  // A before D2 cannot read is no before: everything in the after counts as added.
  const then = before === null ? null : await compiled(d2, before, unit);
  const old = then !== null && !("kind" in then) ? then : null;
  const edges = edgeChanges(old?.read.edges ?? [], now.read.edges);
  const oldShapes = new Map((old?.read.shapes ?? []).map((shape) => [shape.key, shape]));
  const newKeys = new Set(now.read.shapes.map(({ key }) => key));
  const addedShapes = now.read.shapes.filter(({ key }) => !oldShapes.has(key));
  const changedShapes = now.read.shapes.flatMap((shape) => {
    const was = oldShapes.get(shape.key);
    return was !== undefined && was.label !== shape.label ? [{ shape, was }] : [];
  });
  const removedShapes = (old?.read.shapes ?? []).filter(({ key }) => !newKeys.has(key));
  const changes = [
    ...now.read.edges.flatMap((edge) => {
      if (edges.added.includes(edge)) return [`+ ${ends(edge)}: ${labelOf(edge.label)}`];
      const change = edges.changed.find((found) => found.edge === edge);
      if (change === undefined) return [];
      return [`~ ${ends(edge)}: ${labelOf(change.old.label)} → ${labelOf(edge.label)}`];
    }),
    ...edges.removed.map((edge) => `- ${ends(edge)}: ${labelOf(edge.label)}`),
    ...now.read.shapes.flatMap((shape) => {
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
