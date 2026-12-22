/**
 * The View chapters of a unit (3, 5, 7) as the CR-VIEW rules read them: the chapter 3
 * interface rows with their context diagram, and per chapter the Entries' keys, the keys its
 * home links name and its diagrams (documentation-structure.md sections 6, 7 and 12).
 *
 * A **key** is an element's anchor without its prefix (`payment` for `bb-payment`), and a
 * shape's key is its own key, whatever container it sits in. Where one place writes several
 * anchors of a kind, the first is the fixed one and the others are aliases: an alias names
 * no Entry here.
 */
import {
  contains,
  type ChapterKey,
  type ChapterSection,
  type DocumentationUnit,
} from "../workspace/index.js";
import { ENTRY, entryKindOf, keyOf, type EntryKind } from "../entries/index.js";
import { buildingBlocks } from "./building-blocks.js";
import { readableChapter } from "./chapters.js";
import { diagrams, type D2Diagram, type DrawnDiagram } from "./diagrams.js";
import { markersIn } from "./gaps.js";
import {
  interfaceRows,
  technicalRows,
  type InterfaceRow,
  type InterfaceTables,
  type TechnicalRow,
} from "./interface-rows.js";
import { perUnit } from "./memo.js";
import { ownKey, portedShape, type PortedShape } from "./ports.js";
import { titleSays } from "./readers.js";
import { sharedName } from "./text.js";
import { linkTarget, sectionsBelow, type Section } from "../document/index.js";
import type { Board } from "../diagrams/index.js";

/** The View chapters. */
export const VIEW_CHAPTERS: readonly ChapterKey[] = ["3", "5", "6", "7"];

/** 3.2 Technical context: chapter 3's sub-heading titled with the Label `context.technical-context`. */
export interface TechnicalContext {
  readonly line: number;
  /** Whether 3.2 is marked Not applicable. */
  readonly notApplicable: boolean;
  readonly rows: readonly TechnicalRow[];
  /** The technical context diagram (the first D2 diagram in 3.2); null when 3.2 holds none. */
  readonly diagram: D2Diagram | null;
}

/**
 * A directed connection of a board between two own keys, at the line of its edge. A two-way
 * edge is two arrows, an undirected edge none.
 */
export interface Arrow {
  readonly from: string;
  readonly to: string;
  readonly line: number;
}

/** The subject of the context diagram: the system in the middle, with its ports and edges. */
export interface ContextSubject extends PortedShape {
  /** Its own key. */
  readonly name: string;
  /** The system's name: the first line of its label, as names are compared. */
  readonly label: string;
  /**
   * The context diagram's first arrow between `partner` and the subject, inbound (partner to
   * subject) or outbound; an arrow into a shape nested in the subject is one to the subject.
   * Null when it draws none.
   */
  arrow(partner: string, inbound: boolean): Arrow | null;
}

/** Chapter 3 of a unit: its page, interface tables, context diagram and 3.2. */
export interface Context {
  /** The page holding chapter 3, relative to the unit folder. */
  readonly file: string;
  readonly interfaces: InterfaceTables<InterfaceRow>;
  /**
   * The context diagram (the first D2 diagram of chapter 3 above its 3.2 sub-heading),
   * compiled; null when there is none or D2.js did not compile it.
   */
  readonly diagram: DrawnDiagram | null;
  /** The context diagram's one `subject` shape; null without a diagram, or with none or several. */
  readonly subject: ContextSubject | null;
  /** 3.2 Technical context; null when chapter 3 has no 3.2 sub-heading. */
  readonly technical: TechnicalContext | null;
}

/** An Entry of a View chapter, by its key. */
export interface ViewEntry {
  readonly key: string;
  /** The anchor that names it (`cp-warehouse`), or the home link's target anchor. */
  readonly anchor: string;
  readonly line: number;
}

/** What one View chapter (3, 5 or 7) holds for the CR-VIEW-12 comparison. */
export interface ViewChapter {
  readonly key: ChapterKey;
  /** The chapter's page, relative to the unit folder. */
  readonly file: string;
  /** Partners, block entries or node rows, each by its fixed anchor or home link. */
  readonly entries: readonly ViewEntry[];
  /** The keys of the `bb-`, `cp-`, `if-` and `node-` links in the chapter. */
  readonly homeLinkKeys: ReadonlySet<string>;
  /** The chapter's compiled diagrams. */
  readonly drawn: readonly DrawnDiagram[];
  /** Whether every D2 diagram of the chapter compiled, so the shapes it shows are known. */
  readonly allDrawn: boolean;
}

/** The Entry kinds of the elements of the View chapters. */
const ELEMENT_KINDS: readonly EntryKind[] = [
  ENTRY.partner,
  ENTRY.interface,
  ENTRY.block,
  ENTRY.node,
];

/** The anchor of an element and its key, or null when the id is no element anchor. */
function element(id: string): { kind: EntryKind; key: string } | null {
  const kind = entryKindOf(id);
  const key = kind === null ? null : keyOf(kind, id);
  return kind === null || key === null || !ELEMENT_KINDS.includes(kind) ? null : { kind, key };
}

/** The anchor a page link's target points at; empty when it names none. */
function fragment(target: string): string {
  return linkTarget(target).anchor ?? "";
}

/**
 * The classes that say which element a diagram is about (its scope), not what an element is:
 * a shape with one is no Entry, and its class is not compared across views.
 */
const SCOPE_CLASSES: ReadonlySet<string> = new Set(["subject", "boundary"]);

/** Whether a shape marks the diagram's scope (`subject`, `boundary`) rather than an Entry. */
export function isScopeShape({ classes }: { readonly classes: readonly string[] }): boolean {
  return classes.some((name) => SCOPE_CLASSES.has(name));
}

/** The edges of a board as arrows, each end mapped by `end` (by default its own key). */
export function arrowsOf(
  { edges }: Pick<Board, "edges">,
  end: (path: string) => string = ownKey,
): Arrow[] {
  return edges.flatMap(({ from, to, kind, line }) => {
    if (kind === "undirected") return [];
    const forward = { from: end(from), to: end(to), line };
    return kind === "two-way" ? [forward, { from: forward.to, to: forward.from, line }] : [forward];
  });
}

/** The one `subject` shape of a context diagram, with its arrows to partners; null unless exactly one. */
function subjectOf(diagram: DrawnDiagram | null): ContextSubject | null {
  const subjects = (diagram?.board.shapes ?? []).filter(({ classes }) =>
    classes.includes("subject"),
  );
  const [subject] = subjects;
  if (diagram === null || subject === undefined || subjects.length > 1) return null;
  const SUBJECT = "\u0000subject";
  const arrows = arrowsOf(diagram.board, (path) =>
    path === subject.key || path.startsWith(`${subject.key}.`) ? SUBJECT : ownKey(path),
  );
  return {
    ...portedShape(diagram.board, subject.key),
    name: ownKey(subject.key),
    label: sharedName(subject.label),
    arrow: (partner, inbound) =>
      arrows.find(({ from, to }) =>
        inbound ? from === partner && to === SUBJECT : from === SUBJECT && to === partner,
      ) ?? null,
  };
}

/** The first anchor of a kind on each line of the section: one per table row. */
function rowAnchors(located: ChapterSection, kind: EntryKind): ViewEntry[] {
  const seen = new Set<number>();
  const found: ViewEntry[] = [];
  for (const { id, line } of located.page.anchors) {
    const parsed = element(id);
    if (parsed?.kind !== kind || !contains(located.section, line) || seen.has(line)) continue;
    seen.add(line);
    found.push({ key: parsed.key, anchor: id, line });
  }
  return found;
}

/** The D2 diagrams of a chapter, read, in page order. */
function d2Of(unit: DocumentationUnit, key: ChapterKey): readonly D2Diagram[] {
  return diagrams(unit).d2.filter((diagram) => diagram.chapter === key);
}

function drawnOf(unit: DocumentationUnit, key: ChapterKey): readonly DrawnDiagram[] {
  return diagrams(unit).drawn.filter((diagram) => diagram.chapter === key);
}

/** The 3.2 sub-heading of chapter 3 and the lines up to the next heading of its level or above. */
function technicalSection(located: ChapterSection, unit: DocumentationUnit): Section | null {
  const found = sectionsBelow(located.section).find(({ heading }) =>
    titleSays(unit.labels, "context.technical-context", heading?.text ?? ""),
  );
  return found ?? null;
}

/** 3.2 of chapter 3: its rows, its technical context diagram and whether it is Not applicable. */
function technicalContext(
  located: ChapterSection,
  unit: DocumentationUnit,
  region: Section,
  interfaces: readonly InterfaceRow[],
): TechnicalContext {
  const { page, pageName } = located;
  const rows = technicalRows(unit, located, region, interfaces);
  const notApplicable = markersIn(unit, pageName, page).some(
    ({ kind, line }) => kind === "not-applicable" && contains(region, line),
  );
  const diagram =
    d2Of(unit, "3").find(
      ({ diagram: { page: file, line } }) => file === pageName && contains(region, line),
    ) ?? null;
  return { line: region.start, notApplicable, rows, diagram };
}

/** Chapter 3 of the unit; null when the unit maps no chapter 3. */
export const context = perUnit((unit: DocumentationUnit): Context | null => {
  const located = unit.chapter("3");
  if (located === null) return null;
  const region = technicalSection(located, unit);
  const above = (d2: D2Diagram): boolean =>
    region === null || d2.diagram.page !== located.pageName || d2.diagram.line < region.start;
  const first = d2Of(unit, "3").find(above);
  const diagram = drawnOf(unit, "3").find((drawn) => drawn.diagram === first?.diagram) ?? null;
  const subject = subjectOf(diagram);
  const interfaces = interfaceRows(unit, located, subject?.label ?? null);
  return {
    file: located.pageName,
    interfaces,
    diagram,
    subject,
    technical: region === null ? null : technicalContext(located, unit, region, interfaces.rows),
  };
});

/** The partners of chapter 3, each once, at its first row. */
function partnersOf(rows: readonly InterfaceRow[]): ViewEntry[] {
  const found = new Map<string, ViewEntry>();
  for (const { partner, line } of rows) {
    const { key, anchor } = partner;
    if (key !== null && anchor !== null && !found.has(key)) found.set(key, { key, anchor, line });
  }
  return [...found.values()];
}

/** The View chapters 3, 5 and 7 that content rules read: written and in plugin form. */
export const viewChapters = perUnit((unit: DocumentationUnit): readonly ViewChapter[] =>
  (["3", "5", "7"] as const).flatMap((key) => {
    const located = readableChapter(unit, key);
    if (located === null) return [];
    const entries =
      key === "3"
        ? partnersOf(context(unit)?.interfaces.rows ?? [])
        : key === "5"
          ? (buildingBlocks(unit)?.blocks ?? []).map(({ key: block, anchor, line }) => ({
              key: block,
              anchor,
              line,
            }))
          : rowAnchors(located, ENTRY.node);
    const homeLinkKeys = new Set(
      located.page.links.flatMap(({ target, line }) => {
        const parsed = element(fragment(target));
        return parsed === null || !contains(located.section, line) ? [] : [parsed.key];
      }),
    );
    const drawn = drawnOf(unit, key);
    return [
      {
        key,
        file: located.pageName,
        entries,
        homeLinkKeys,
        drawn,
        allDrawn: drawn.length === d2Of(unit, key).length,
      },
    ];
  }),
);

/** The keys of the unit's `cp-`, `bb-` and `node-` anchors, on every page. */
export const elementKeys = perUnit(
  (unit: DocumentationUnit): ReadonlySet<string> =>
    new Set(
      [...unit.pages.values()].flatMap(({ anchors }) =>
        anchors.flatMap(({ id }) => {
          const parsed = element(id);
          return parsed === null || parsed.kind === ENTRY.interface ? [] : [parsed.key];
        }),
      ),
    ),
);
