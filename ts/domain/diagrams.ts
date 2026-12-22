/**
 * The diagrams of a unit as the style rules read them: every diagram with its place, and
 * for D2 the facts the style rules ask about (config keys, shapes and constraints, links,
 * interactive keys, class uses, labels) and what D2.js said about it. The D2 statement
 * tree stays inside this module: a rule never walks D2 syntax.
 */
import {
  borrowedClasses,
  classUses,
  drawnEnds,
  labelsOf,
  settingsOf,
  statementsOf,
  values,
  walk,
  writtenShape,
  type Board,
  type BoardEdge,
  type D2Check,
  type Diagram,
  type Setting,
  type Statement,
} from "../diagrams/index.js";
import {
  atItsSource,
  chapterAt,
  differingStyles,
  type Adopter,
  contains,
  sectionAt,
  type ChapterKey,
  type DiagramStyle,
  type DocumentationUnit,
} from "../workspace/index.js";
import { annotationsOf, bracesOf, joinsConnection, type Annotation } from "./annotations.js";
import { perUnit } from "./memo.js";
import { edgeDescription } from "./text.js";

/** An attribute set on an element of the board. */
interface PlacedSetting extends Setting {
  /** Whether the element is a note of a sequence diagram; false while D2.js did not compile it. */
  readonly onNote: boolean;
}

/** A D2 diagram, read. */
export interface D2Diagram {
  readonly diagram: Diagram;
  /** Every key set in `vars.d2-config`, by its name. */
  readonly configKeys: readonly { line: number; key: string }[];
  /** Every value of a `shape` or `constraint` key, an array split into its items. */
  readonly keywordValues: readonly {
    line: number;
    keyword: "shape" | "constraint";
    value: string;
  }[];
  /** Every `link` with a target. */
  readonly links: readonly { line: number; target: string }[];
  /** Every interactive key, outermost only: what is inside one is not listed again. */
  readonly interactiveKeys: readonly { line: number; word: string }[];
  /** Every line that sets an annotation or its mark, in source order. */
  readonly annotations: readonly Annotation[];
  /**
   * Every shape D2 marks with a `brace` because its annotation sets no mark, at the line of the
   * annotation; none when D2.js did not compile the diagram.
   */
  readonly braces: readonly { line: number; name: string }[];
  /** Every `layout: cycle`, of the board, a container or a class. */
  readonly cycles: readonly { line: number }[];
  /** Every connection that starts or ends at another connection. */
  readonly joinedConnections: readonly { line: number }[];
  /** Every use of a class (definitions are no use). */
  readonly classUses: readonly { line: number; name: string }[];
  /**
   * Every use of a class of the unit's effective style that the diagram does not define in
   * its own `classes` (what needs a copied style block, CR-STY-09); none while the effective
   * style is not decided.
   */
  readonly borrowed: readonly { line: number; name: string }[];
  /** Every element with a label, by its own key. */
  readonly labels: readonly { line: number; key: string; label: string }[];
  /** Every attribute set on an element of the board, outside `classes` and `vars`. */
  readonly settings: readonly PlacedSetting[];
  /** What D2.js said, with the style expanded. */
  readonly check: D2Check;
  /**
   * Every edge of the compiled diagram, in source order, with each end by the first line of
   * its label (a shape without one by its key) and its *edge description*; null when D2.js did
   * not compile it.
   */
  readonly edges: readonly DescribedEdge[] | null;
  /** Whether a line of a page lies in the section that holds the diagram, not in a sub-section of it. */
  inSection(page: string, line: number): boolean;
  /**
   * The targets of the text links next to the diagram: the page's prose links in the
   * diagram's section, outside every diagram of the page.
   */
  readonly textLinksAround: readonly string[];
  /** The chapter of the unit the diagram sits in. */
  readonly chapter: ChapterKey | null;
  /**
   * For an adopted D2 file, the units that reference it when their effective styles differ, so
   * it cannot carry both; null when they agree, and for any other diagram.
   */
  readonly differingStyles: readonly Adopter[] | null;
}

/** An edge of a compiled diagram, with what the rules read of it. */
export interface DescribedEdge {
  readonly edge: BoardEdge;
  /** Its source by the first line of its label; a shape without one by its key. */
  readonly from: string;
  /** Its target, as `from`. */
  readonly to: string;
  /** Its label without the technology that ends it (*edge description*, `text.ts`). */
  readonly description: string;
  /** Whether it joins a port of a `boundary` shape and a shape inside that boundary. */
  readonly insideBoundary: boolean;
}

/** A D2 diagram the drawing rules read (CR-STY-17 to CR-STY-27): D2.js compiled its board. */
export interface DrawnDiagram extends D2Diagram {
  readonly board: Board;
  readonly edges: readonly DescribedEdge[];
}

/** The diagram the quality tree is drawn in; CR-QS-06 compares it, the drawing rules skip it. */
const QUALITY_TREE = "quality-tree";

/** The diagrams of one unit, in page order. */
export interface DiagramsView {
  /** Every diagram, of every kind. */
  readonly all: readonly Diagram[];
  /** The D2 diagrams, read; an adopted D2 file once in the run (`readHere`). */
  readonly d2: readonly D2Diagram[];
  /** A D2 diagram of `all`, read. */
  readonly read: (diagram: Diagram) => D2Diagram | undefined;
  /** The style the diagrams follow and the files around it. */
  readonly style: DiagramStyle;
  /**
   * The D2 diagrams whose board D2.js compiled, the quality tree left out: what the drawing
   * rules read. A diagram D2 rejects, or that is not validated, decides nothing there.
   */
  readonly drawn: readonly DrawnDiagram[];
}

/** The D2 keys that make a diagram interactive. */
const INTERACTIVE = new Set(
  (
    "tooltip layers scenarios steps animated animate-interval animate-duration " +
    "animate-progress animate-progress-color"
  ).split(" "),
);

function interactiveKeys(statements: readonly Statement[]): { line: number; word: string }[] {
  return statements.flatMap((statement) => {
    const word = statement.segments.find((segment) => INTERACTIVE.has(segment));
    if (word !== undefined) return [{ line: statement.line, word }];
    return statement.children === null ? [] : interactiveKeys(statement.children);
  });
}

/** The keyed facts of the statement tree, in one walk. */
function keyed(
  statements: readonly Statement[],
): Pick<D2Diagram, "configKeys" | "cycles" | "joinedConnections" | "keywordValues" | "links"> {
  const configKeys: D2Diagram["configKeys"][number][] = [];
  const cycles: { line: number }[] = [];
  const joinedConnections: { line: number }[] = [];
  const keywordValues: D2Diagram["keywordValues"][number][] = [];
  const links: D2Diagram["links"][number][] = [];
  for (const [path, { line, key, value }] of walk(statements)) {
    const last = path.at(-1) ?? "";
    if (path[0] === "vars" && path[1] === "d2-config" && path.length === 3) {
      configKeys.push({ line, key: last });
    } else if ((last === "shape" || last === "constraint") && value) {
      const keyword: "shape" | "constraint" = last;
      keywordValues.push(...values(value).map((item) => ({ line, keyword, value: item })));
    }
    if (last === "layout" && value === "cycle" && path[0] !== "vars") cycles.push({ line });
    if (joinsConnection(key)) joinedConnections.push({ line });
    if (last === "link" && value) links.push({ line, target: value });
  }
  return { configKeys, cycles, joinedConnections, keywordValues, links };
}

/** Whether an edge joins a port of a `boundary` shape and a shape inside that boundary. */
function joinsBoundaryInside({ shapes }: Board, edge: BoardEdge): boolean {
  const { from, to, fromPort, toPort } = edge;
  const joins = (port: string | null, holder: string, other: string): boolean =>
    port !== null &&
    other.startsWith(`${holder}.`) &&
    shapes.some(({ key, classes }) => key === holder && classes.includes("boundary"));
  return joins(fromPort, from, to) || joins(toPort, to, from);
}

const firstLine = (text: string): string => text.split("\n")[0] ?? "";

/** The edges of a diagram D2.js compiled, described; null when it was not compiled. */
function edgesOf(board: Board | null): D2Diagram["edges"] {
  if (board === null) return null;
  const labels = new Map(board.shapes.map(({ key, label }) => [key, firstLine(label)]));
  return board.edges.map((edge) => ({
    edge,
    from: labels.get(edge.from) ?? edge.from,
    to: labels.get(edge.to) ?? edge.to,
    description: edgeDescription(edge.label),
    insideBoundary: joinsBoundaryInside(board, edge),
  }));
}

function d2Diagram(unit: DocumentationUnit, diagram: Diagram): D2Diagram {
  const statements = statementsOf(diagram);
  const holder = unit.page(diagram.page);
  const start = holder === null ? null : sectionAt(holder, diagram.line).start;
  const check: D2Check = unit.diagramChecks.get(diagram) ?? { kind: "skipped" };
  const board = check.kind === "validated" ? check.board : null;
  const annotations = annotationsOf(statements);
  const { effective } = unit.diagramStyle;
  return {
    diagram,
    ...keyed(statements),
    interactiveKeys: interactiveKeys(statements),
    annotations,
    braces: board === null ? [] : bracesOf(annotations, board),
    classUses: classUses(statements),
    borrowed: effective === null ? [] : borrowedClasses(statements, effective),
    labels: labelsOf(statements),
    settings: settingsOf(statements).map((setting) => ({
      ...setting,
      onNote: board !== null && writtenShape(board, setting.element)?.role === "note",
    })),
    check,
    edges: edgesOf(board),
    inSection: (other, line) =>
      holder !== null && other === diagram.page && sectionAt(holder, line).start === start,
    get textLinksAround() {
      const page = unit.page(diagram.page);
      if (page === null) return [];
      const section = sectionAt(page, diagram.line);
      const inDiagram = (line: number): boolean =>
        unit.diagrams.some((d) => d.page === diagram.page && d.line <= line && line <= d.end);
      return page.links
        .filter((link) => contains(section, link.line) && !inDiagram(link.line))
        .map((link) => link.target);
    },
    chapter: chapterAt(unit, diagram.page, diagram.line),
    differingStyles: diagram.source.adopted ? differingStyles(unit, diagram.source.file) : null,
  };
}

const ARROW = { directed: "->", undirected: "--", "two-way": "<->" } as const;

/** An edge as a message names it, an end at a port by the port: `shop -> payment`. */
export function edgeName(edge: BoardEdge): string {
  const { from, to } = drawnEnds(edge);
  const { kind } = edge;
  return `${from} ${ARROW[kind]} ${to}`;
}

/**
 * Whether the unit reads this D2 diagram: an adopted D2 file is read once in the run, at its
 * first reference (its first page in chapter-map order, in the first unit in report order
 * that references it).
 */
function readHere(unit: DocumentationUnit, diagram: Diagram): boolean {
  const { kind, source } = diagram;
  return (
    kind === "d2" &&
    atItsSource(unit, diagram) &&
    (!source.adopted || unit.adopters(source.file)[0]?.unit === unit.name)
  );
}

/** The diagrams of a unit. */
export const diagrams = perUnit((unit: DocumentationUnit): DiagramsView => {
  const d2 = unit.diagrams.filter((d) => readHere(unit, d)).map((d) => d2Diagram(unit, d));
  const byDiagram = new Map(d2.map((facts) => [facts.diagram, facts]));
  return {
    all: unit.diagrams,
    d2,
    read: (diagram) => byDiagram.get(diagram),
    style: unit.diagramStyle,
    drawn: d2.flatMap((facts) =>
      facts.check.kind === "validated" &&
      facts.check.board !== null &&
      facts.diagram.id !== QUALITY_TREE
        ? [
            {
              ...facts,
              board: facts.check.board,
              edges: facts.edges ?? [],
            },
          ]
        : [],
    ),
  };
});
