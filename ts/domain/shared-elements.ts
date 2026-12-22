/**
 * Shared elements across units (ADR 0023, documentation-structure.md section 7): the homes a
 * System documentation holds, and what a Subsystem documentation's View chapters show of
 * them: its home links, the shapes and ports those links name, the interface rows that name
 * another starter than their home, and the element anchors it defines.
 *
 * A **home** is where a Shared element is defined in the System documentation: a `bb-` entry
 * of its chapter 5 (the heading names it), a `cp-` anchor in a chapter 3 Partner cell, an
 * `if-` anchor in a chapter 3 Interface cell or a level-1 *Interfaces* table, a `node-`
 * anchor in a chapter 7 Node cell (the cell names it). Every anchor of the place leads to the
 * home, the fixed one and its aliases. Names are compared exactly, case included, after
 * markup is removed and runs of spaces are collapsed; a label by its first line.
 */
import { linksIn, sectionsBelow, type Page } from "../document/index.js";
import { anchorOf, ENTRY, entryKindOf, keyOf, type EntryKind } from "../entries/index.js";
import {
  CHAPTER_KEYS,
  contains,
  type ChapterKey,
  type ChapterSection,
  type CrossLink,
  type DocumentationUnit,
} from "../workspace/index.js";
import { buildingBlocks } from "./building-blocks.js";
import { chapter, readableChapter } from "./chapters.js";
import {
  CONTEXT_TABLE,
  FORMER_INTERFACE_TABLE,
  formTables,
  INTERFACE_TABLE,
  NODE_TABLE,
  type TableForm,
} from "./forms.js";
import { diagrams } from "./diagrams.js";
import { perUnit } from "./memo.js";
import { sharedName } from "./text.js";
import { reachedSystemOf, systemOf } from "./system.js";
import type { InterfaceRow } from "./interface-rows.js";
import { ownKey } from "./ports.js";
import { context, VIEW_CHAPTERS } from "./views.js";

/** The Entry kinds a Shared element may have; each has its homes in the chapters of its kind. */
const SHARED_KINDS: readonly EntryKind[] = [
  ENTRY.block,
  ENTRY.partner,
  ENTRY.interface,
  ENTRY.node,
];
export type SharedKind = EntryKind;

/** A Shared element at its home in the System documentation. */
export interface Home {
  /** Its fixed anchor, `cp-payment-provider`. */
  readonly anchor: string;
  readonly kind: SharedKind;
  /** Its fixed anchor's key. */
  readonly key: string;
  /** The home name, as names are compared. */
  readonly name: string;
  /** Where it is defined, relative to the System documentation's folder. */
  readonly file: string;
  readonly line: number;
}

/** The homes of a System documentation. */
export interface Homes {
  /** Every home by each of its anchors, the fixed one and its aliases. */
  readonly byAnchor: ReadonlyMap<string, Home>;
  /** The kinds whose homes are not known: a chapter holding them is written but not in plugin form. */
  readonly undecided: ReadonlySet<SharedKind>;
}

/** A link of a Subsystem documentation's View chapter to a home in its System documentation. */
export interface HomeLink {
  readonly chapter: ChapterKey;
  readonly file: string;
  readonly line: number;
  /** The anchor the link names, the fixed one or an alias. */
  readonly anchor: string;
  /** The key of that anchor. */
  readonly key: string;
  /** The link text as names are compared; null when the link has none. */
  readonly text: string | null;
  readonly home: Home;
}

/** A shape or a port of a View chapter's diagram that shows a Shared element. */
export interface SharedShape {
  readonly element: "shape" | "port";
  /** Its own key; a port's is its interface's anchor. */
  readonly key: string;
  /** Its label as names are compared. */
  readonly label: string;
  readonly file: string;
  readonly line: number;
  /** The home a home link in the same chapter leads to; the key is that home's or the link's. */
  readonly home: Home;
}

/** An element anchor a unit defines in one of its View chapters. */
export interface OwnElement {
  readonly chapter: ChapterKey;
  readonly anchor: string;
  readonly kind: SharedKind;
  readonly key: string;
  readonly file: string;
  readonly line: number;
}

function parse(id: string): { kind: SharedKind; key: string } | null {
  const kind = entryKindOf(id);
  const key = kind === null ? null : keyOf(kind, id);
  return kind === null || key === null || !SHARED_KINDS.includes(kind) ? null : { kind, key };
}

/** Add the place written with `ids` as one home of `kind`: the first id is its fixed anchor. */
function addHome(
  homes: Map<string, Home>,
  kind: SharedKind,
  ids: readonly string[],
  where: { name: string; file: string; line: number },
): void {
  const own = ids.filter((id) => parse(id)?.kind === kind);
  const [fixed] = own;
  if (fixed === undefined) return;
  const home: Home = { anchor: fixed, kind, key: parse(fixed)?.key ?? "", ...where };
  for (const id of own) if (!homes.has(id)) homes.set(id, home);
}

/** The homes in a column of the tables of a chapter's section in the form, the column there: of the rows whose line `isIn` takes. */
function tableHomes<Name extends string>(
  homes: Map<string, Home>,
  unit: DocumentationUnit,
  located: ChapterSection,
  form: TableForm<Name>,
  column: Name,
  kind: SharedKind,
  isIn: (line: number) => boolean = () => true,
): void {
  const { page, section, pageName } = located;
  for (const { rows } of formTables(page, section, { ...form, required: [column] }, unit.labels)) {
    for (const row of rows) {
      const written = row.at(column);
      if (written === null || !isIn(row.line)) continue;
      const ids = page.anchors.filter(({ line }) => line === written.line).map(({ id }) => id);
      addHome(homes, kind, ids, {
        name: sharedName(written.text),
        file: pageName,
        line: written.line,
      });
    }
  }
}

/** The `bb-` entries of chapter 5, at every level. */
function blockHomes(homes: Map<string, Home>, located: ChapterSection): void {
  for (const { heading } of sectionsBelow(located.section)) {
    if (heading === null) continue;
    addHome(homes, ENTRY.block, heading.anchors, {
      name: sharedName(heading.text),
      file: located.pageName,
      line: heading.line,
    });
  }
}

/** The homes of a unit read as a System documentation. */
export const homes = perUnit((system: DocumentationUnit): Homes => {
  const byAnchor = new Map<string, Home>();
  const outside = readableChapter(system, "3");
  if (outside !== null) {
    tableHomes(byAnchor, system, outside, CONTEXT_TABLE, "partner", ENTRY.partner);
    tableHomes(byAnchor, system, outside, CONTEXT_TABLE, "interface", ENTRY.interface);
  }
  const blocks = readableChapter(system, "5");
  if (blocks !== null) {
    blockHomes(byAnchor, blocks);
    const levelOne = buildingBlocks(system)?.inLevelOneWhitebox;
    const tables = [byAnchor, system, blocks] as const;
    tableHomes(...tables, INTERFACE_TABLE, "interface", ENTRY.interface, levelOne);
    tableHomes(...tables, FORMER_INTERFACE_TABLE, "interface", ENTRY.interface, levelOne);
  }
  const deployment = readableChapter(system, "7");
  if (deployment !== null) tableHomes(byAnchor, system, deployment, NODE_TABLE, "node", ENTRY.node);
  const undecided = new Set(
    SHARED_KINDS.filter((kind) =>
      CHAPTER_KEYS.some(
        (key) => kind.chapters.includes(key) && chapter(system, key).availability === "not-in-form",
      ),
    ),
  );
  return { byAnchor, undecided };
});

/** The text of the link to `target` on a line of a page; null when it has none. */
function linkText(page: Page, line: number, link: CrossLink): string | null {
  const links = linksIn(page.lines[line - 1] ?? "", page.format);
  const found =
    links.find(({ target }) => target === link.text) ??
    links.find(({ target }) => target.endsWith(`#${link.anchor ?? ""}`));
  const label = found?.label ?? "";
  return label.trim() === "" ? null : sharedName(label);
}

/** The View chapters of a unit that content rules read, with their sections. */
function readViewChapters(unit: DocumentationUnit): { key: ChapterKey; located: ChapterSection }[] {
  return VIEW_CHAPTERS.flatMap((key) => {
    const located = readableChapter(unit, key);
    return located === null ? [] : [{ key, located }];
  });
}

/** The home links of a Subsystem documentation's View chapters; none while its System documentation is not reached. */
export const homeLinks = perUnit((unit: DocumentationUnit): readonly HomeLink[] => {
  const system = systemOf(unit);
  if (system === null) return [];
  const { byAnchor } = homes(system);
  return readViewChapters(unit).flatMap(({ key, located }) =>
    unit.crossLinks.flatMap((link): HomeLink[] => {
      const { reach, anchor } = link;
      if (
        link.file !== located.pageName ||
        !contains(located.section, link.line) ||
        reach.state !== "reached" ||
        reach.folder !== system.folder ||
        anchor === null
      ) {
        return [];
      }
      const home = byAnchor.get(anchor);
      if (home === undefined) return []; // CR-LNK-01 reports a link that leads nowhere
      return [
        {
          chapter: key,
          file: link.file,
          line: link.line,
          anchor,
          key: parse(anchor)?.key ?? anchor,
          text: linkText(located.page, link.line, link),
          home,
        },
      ];
    }),
  );
});

/**
 * The shapes and ports of a Subsystem documentation's View chapters whose key a home link of the
 * same chapter names. A port's key is its interface's anchor, and only a port shows an interface.
 */
export const sharedShapes = perUnit((unit: DocumentationUnit): readonly SharedShape[] => {
  const links = homeLinks(unit);
  return VIEW_CHAPTERS.flatMap((key) => {
    const shapes = new Map<string, Home>();
    const ports = new Map<string, Home>();
    for (const { chapter: at, anchor, key: linked, home } of links) {
      if (at !== key) continue;
      const [named, names] =
        home.kind === ENTRY.interface
          ? [ports, [anchor, home.anchor]]
          : [shapes, [linked, home.key]];
      for (const name of names) if (!named.has(name)) named.set(name, home);
    }
    return diagrams(unit)
      .drawn.filter((drawn) => drawn.chapter === key)
      .flatMap(({ diagram, board }) => {
        const shared = (
          element: "shape" | "port",
          drawn: readonly { key: string; label: string; line: number }[],
          named: ReadonlyMap<string, Home>,
        ): SharedShape[] =>
          drawn.flatMap(({ key: path, label, line }) => {
            const own = ownKey(path);
            const home = named.get(own);
            const place = diagram.source.at(line);
            return home === undefined
              ? []
              : [{ element, key: own, label: sharedName(label), ...place, home }];
          });
        return [
          ...shared("shape", board.shapes, shapes),
          ...shared("port", board.ports, ports),
        ].toSorted((a, b) => a.line - b.line);
      });
  });
});

/** The `bb-`, `cp-`, `if-` and `node-` anchors a unit defines in its View chapters. */
export const ownElements = perUnit((unit: DocumentationUnit): readonly OwnElement[] =>
  readViewChapters(unit).flatMap(({ key, located }) =>
    located.page.anchors.flatMap(({ id, line }): OwnElement[] => {
      const parsed = parse(id);
      return parsed === null || !contains(located.section, line)
        ? []
        : [{ chapter: key, anchor: id, ...parsed, file: located.pageName, line }];
    }),
  ),
);

/** A Subsystem documentation's level-1 entry in its System documentation: the `bb-` entry that links down to it. */
export function levelOneEntry(subsystem: DocumentationUnit): Home | null {
  const reached = reachedSystemOf(subsystem);
  const view = reached === null ? null : buildingBlocks(reached.unit);
  if (reached === null || view === null) return null;
  const levelOne = view.blocks.filter((block) => block.levelOne);
  for (const { file, line } of reached.linkedBy) {
    if (file !== view.file || line === null) continue;
    const block = levelOne.findLast((candidate) => candidate.line <= line);
    const home = block === undefined ? undefined : homes(reached.unit).byAnchor.get(block.anchor);
    if (home !== undefined) return home;
  }
  return null;
}

/** Who starts a home interface, seen from one Subsystem documentation. */
interface HomeStarter {
  /** The subsystem's own side is the system; null when it is not decided. */
  readonly starter: InterfaceRow["starter"];
  /** The Started by cell of the home, in the *compared* form. */
  readonly startedBy: string;
}

/** The starters of the System documentation's interfaces by their homes; none for a home in the former form. */
function homeStarters(
  system: DocumentationUnit,
  subsystem: Home | null,
): ReadonlyMap<Home, HomeStarter> {
  const { byAnchor } = homes(system);
  const isSubsystem = ({ key }: { readonly key: string | null }): boolean =>
    key !== null && subsystem !== null && byAnchor.get(anchorOf(ENTRY.block, key)) === subsystem;
  const outside = (context(system)?.interfaces.rows ?? []).map((row) => ({
    row,
    starter: row.starter,
  }));
  const inside = (buildingBlocks(system)?.interfaces.rows ?? []).map((row) => {
    const starts = isSubsystem(row.startedBy);
    const answers = isSubsystem(row.with);
    return {
      row,
      starter: starts === answers ? null : starts ? ("system" as const) : ("partner" as const),
    };
  });
  return new Map(
    [...outside, ...inside].flatMap(({ row, starter }): [Home, HomeStarter][] => {
      const home = row.interface.by === "anchor" ? byAnchor.get(row.interface.anchor ?? "") : null;
      return row.former || !home ? [] : [[home, { starter, startedBy: row.startedBy.text }]];
    }),
  );
}

/** An interface row of a Subsystem documentation that names another starter than its home. */
export interface StarterMismatch {
  readonly file: string;
  readonly line: number;
  /** The row's Started by cell, in the *compared* form. */
  readonly startedBy: string;
  readonly home: Home;
  /** The home's Started by cell, in the *compared* form. */
  readonly homeStartedBy: string;
}

/** The chapter 3 rows of a Subsystem documentation whose starter differs from their home's. */
export const starterMismatches = perUnit((unit: DocumentationUnit): readonly StarterMismatch[] => {
  const system = systemOf(unit);
  const view = context(unit);
  if (system === null || view === null) return [];
  const links = homeLinks(unit).filter(({ chapter: key }) => key === "3");
  const starters = homeStarters(system, levelOneEntry(unit));
  return view.interfaces.rows.flatMap((row): StarterMismatch[] => {
    if (row.interface.by !== "home-link" || row.starter === null) return [];
    const home = links.find(({ anchor }) => anchor === row.interface.anchor)?.home;
    const at = home === undefined ? undefined : starters.get(home);
    if (home === undefined || !at || at.starter === null || at.starter === row.starter) return [];
    const { line, startedBy } = row;
    return [
      { file: view.file, line, startedBy: startedBy.text, home, homeStartedBy: at.startedBy },
    ];
  });
});
