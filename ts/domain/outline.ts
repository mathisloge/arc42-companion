/**
 * A page's outline from `document`, decorated (docs/architecture.md, *Page outline*): each
 * section is marked an Entry, with its Entry kind, or a plain section; each table row is an
 * Entry with its anchors and Entry kind; a constraint's detail block is joined to its summary
 * row; each Entry holds its blocks by the one span rule, and each block knows the Entry that
 * holds it; each section knows its chapter and that chapter's reading mode on its side. Which
 * heading is the page's title is decided here once. The structure is built once per page
 * (`page.outline`), the decoration once per page, unit and name. Readers ask it for their
 * Entries, fields and paragraphs, and rebuild no heading stack, section end or Entry span of
 * their own.
 */
import {
  plainText,
  sectionsAt,
  sectionsBelow,
  type Heading,
  type OutlineBlock,
  type Page,
  type Section as PageSection,
} from "../document/index.js";
import {
  anchorNumber,
  entryKindOf,
  groupOf,
  numberIn,
  opensSection,
  type EntryKind,
} from "../entries/index.js";
import {
  chapterAt,
  type ChapterKey,
  type ChapterSection,
  type DocumentationUnit,
} from "../workspace/index.js";
import { chapters } from "./chapters.js";
import { rowKindOf } from "./forms.js";

/** A section of the decorated outline: the outline's section with what `domain` knows of it. */
export interface Section extends PageSection {
  /** The section around it; null for the page itself. */
  readonly parent: Section | null;
  readonly sections: readonly Section[];
  readonly blocks: readonly Block[];
  /** Whether its heading is the page's title: the page's first heading. */
  readonly title: boolean;
  /**
   * The Entry its heading opens: its heading carries an anchor and none of a section's, and it
   * is not the page's title unless an Entry kind's anchor names it (an ADR page). Null for a
   * plain section.
   */
  readonly entry: Entry | null;
  /** An Entry's kind name (`Quality goal`, …); null for a plain section or where no kind is named. */
  readonly entryKind: string | null;
  /** The key of the chapter that holds it; null outside a unit's chapters. */
  readonly chapter: ChapterKey | null;
  /** How its chapter is read on this side: by Entries where it is in plugin form, else line by line. */
  readonly mode: "entries" | "lines";
  /** The detail blocks among its own blocks, joined to their summary rows or not. */
  readonly details: readonly Detail[];
}

/** A block of the decorated outline. */
export type Block = OutlineBlock & {
  /** The innermost section that holds it. */
  readonly section: Section;
  /** The innermost Entry that holds it, by the one span rule; null outside every Entry. */
  readonly holder: Entry | null;
  /** A table row's anchors, in the order written; empty for any other block. */
  readonly anchors: readonly string[];
  /**
   * A table row's Entry kind name: by its anchor, else by the table form that holds it, else
   * the one kind of its chapter; null for a row of a form whose rows are no Entries, and for
   * any other block.
   */
  readonly entryKind: string | null;
};

/**
 * An Entry: a heading Entry or a table row Entry. It holds its own section (a row: its row)
 * minus the sections of its child Entries, and a heading Entry holds no row that is an Entry.
 * A constraint's row holds its detail block too, as the second part of its Entry.
 */
export interface Entry {
  readonly kind: EntryKind | null;
  /** Its anchors, in the order written. */
  readonly anchors: readonly string[];
  /** The line of its heading or its row. */
  readonly line: number;
  /** A heading Entry's heading; null for a row. */
  readonly heading: Heading | null;
  /** A heading Entry's section; null for a row. */
  readonly section: Section | null;
  /** A row Entry's row; null for a heading Entry. */
  readonly row: Block | null;
  /** A row Entry's detail block, joined by id; null for none. */
  readonly detail: Detail | null;
  /** The blocks it holds, in page order: both parts of a constraint among them. */
  readonly blocks: readonly Block[];
  /** The Entry around it; null for none. */
  readonly parent: Entry | null;
  /** The goal anchor its group anchor ties it to (`scenarios-qg-01` to `qg-01`); null for none. */
  readonly group: string | null;
}

/**
 * A detail block (documentation-structure.md, a block without a heading): its anchored block
 * and the field blocks right after it, up to the next block of another kind or the next
 * heading. Joined to the summary row of its section with the same id, it is that row's Entry's
 * second part.
 */
export interface Detail {
  readonly kind: EntryKind;
  readonly anchor: string;
  /** The line of its anchor. */
  readonly line: number;
  /** The line of its title: the first content line from its anchor on. */
  readonly titleLine: number;
  /** The section that holds it. */
  readonly section: Section;
  /** Its blocks: its title paragraph, where the title is one, and its field blocks. */
  readonly blocks: readonly Block[];
  /** The row Entry it is joined to; null when its section holds no row with its id. */
  readonly entry: Entry | null;
}

/** The parts of a version of a file the outline is decorated from (`PageAt` of `place`). */
interface Version {
  readonly unit?: DocumentationUnit | undefined;
  readonly name: string;
  readonly page: Page | null;
}

/** An Entry heading: it carries an anchor, and none of its anchors is a section's. */
function isEntry(heading: Heading): boolean {
  return heading.anchors.length > 0 && !heading.anchors.some(opensSection);
}

/**
 * An Entry's kind from its anchors in a chapter: the kind one of them names, else the kind of
 * the goal a group's anchor belongs to.
 */
function kindOf(anchors: readonly string[], chapter: string | null): EntryKind | null {
  const named = anchors.map((anchor) => entryKindOf(anchor, chapter)).find((kind) => kind !== null);
  const goal = groupIn(anchors);
  return named ?? (goal === null ? null : entryKindOf(goal));
}

/** The goal anchor the first group anchor among `anchors` belongs to; null for none. */
function groupIn(anchors: readonly string[]): string | null {
  return anchors.map(groupOf).find((anchor) => anchor !== null) ?? null;
}

/** The decorations of each page, by the unit that holds it (none outside one) and its name. */
const decorated = new WeakMap<Page, Map<DocumentationUnit | undefined, Map<string, Section>>>();

/** The decorated outline of a version of a page; null where the version has no page. */
export function outlineOf({ unit, name, page }: Version): Section | null {
  return page === null ? null : decoratedOf(unit, name, page);
}

/** The decorated section of a chapter of the unit. */
export function chapterOutline(unit: DocumentationUnit, located: ChapterSection): Section {
  const outline = decoratedOf(unit, located.pageName, located.page);
  return (
    sectionsAt(outline, located.section.start).find(
      ({ start, level }) => start === located.section.start && level === located.section.level,
    ) ?? outline
  );
}

/** The innermost section of a decorated outline that holds `line`; the page outside every one. */
export function sectionOf(outline: Section, line: number): Section {
  const [own = outline] = sectionsAt(outline, line);
  return own;
}

/** What a field reader reads under a heading: the Entry it opens, else its section. */
export function spanOf(section: Section): Entry | Section {
  return section.entry ?? section;
}

/**
 * What a field reader reads under the heading on `line` of a page of the unit: the Entry the
 * heading opens, else its section.
 */
export function headingSpan(
  unit: DocumentationUnit,
  name: string,
  page: Page,
  line: number,
): Entry | Section {
  return spanOf(sectionOf(decoratedOf(unit, name, page), line));
}

/** The Entries of a section and of every section below it, heading and row Entries, in page order. */
export function entriesIn(section: Section): Entry[] {
  const own = section.blocks.flatMap((block) =>
    block.kind === "row" && block.holder?.row === block ? [block.holder] : [],
  );
  const below = section.sections.flatMap((inner) => [
    ...(inner.entry === null ? [] : [inner.entry]),
    ...entriesIn(inner),
  ]);
  return [...own, ...below].toSorted((a, b) => a.line - b.line);
}

/** The decorated outline of a page as the unit holds it under `name`, built once for each. */
function decoratedOf(unit: DocumentationUnit | undefined, name: string, page: Page): Section {
  const ofUnit = unit !== undefined && unit.page(name) !== null ? unit : undefined;
  const byUnit =
    decorated.get(page) ?? new Map<DocumentationUnit | undefined, Map<string, Section>>();
  decorated.set(page, byUnit);
  const byName = byUnit.get(ofUnit) ?? new Map<string, Section>();
  byUnit.set(ofUnit, byName);
  const known = byName.get(name);
  if (known !== undefined) return known;
  const found = decorate(ofUnit, name, page);
  byName.set(name, found);
  return found;
}

/** An Entry while it is built: its blocks grow as the walk meets them. */
interface Building extends Entry {
  section: Section | null;
  row: Block | null;
  detail: Detail | null;
  readonly blocks: Block[];
}

/** A detail block's anchor: its section, its kind and its line. */
interface DetailAnchor {
  readonly section: PageSection;
  readonly kind: EntryKind;
  readonly anchor: string;
  readonly line: number;
  /** The number its anchor gives the id. */
  readonly number: number | null;
}

/**
 * The anchors of detail blocks: an anchor of a numbered Entry kind that names no heading, sits
 * on no row and starts no block (a list item that opens with an anchor is no detail block).
 */
function detailAnchors(page: Page, chapterOf: (line: number) => ChapterKey | null): DetailAnchor[] {
  const headingAnchors = new Set(page.headings.flatMap(({ anchors }) => anchors));
  const headingLines = new Set(page.headings.map(({ line }) => line));
  const blocks = [page.outline, ...sectionsBelow(page.outline)].flatMap(({ blocks: own }) => own);
  const starts = new Set(blocks.map(({ start }) => start));
  const inRow = (line: number): boolean =>
    blocks.some(({ kind, start, end }) => kind === "row" && start <= line && line <= end);
  return page.anchors.flatMap(({ id, line }): DetailAnchor[] => {
    const kind = entryKindOf(id, chapterOf(line));
    if (kind?.id == null || headingAnchors.has(id) || headingLines.has(line)) return [];
    if (starts.has(line) || inRow(line)) return [];
    const [section = page.outline] = sectionsAt(page.outline, line);
    const number = anchorNumber(kind.id, id.toLowerCase());
    return [{ section, kind, anchor: id, line, number }];
  });
}

/** Decorate a page's outline as `unit` (if any) holds it under `name`. */
function decorate(unit: DocumentationUnit | undefined, name: string, page: Page): Section {
  const loose =
    unit === undefined
      ? new Set<string>()
      : new Set(
          chapters(unit)
            .filter(({ availability }) => availability === "not-in-form")
            .map(({ key }) => key),
        );
  const labels = unit?.labels ?? null;
  const [title] = page.headings;
  const chapterOf = (line: number): ChapterKey | null =>
    unit === undefined ? null : chapterAt(unit, name, line);
  const anchorsIn = (start: number, end: number): string[] =>
    page.anchors.filter(({ line }) => start <= line && line <= end).map(({ id }) => id);
  const firstContent = (line: number): number => page.content.find((at) => at >= line) ?? line;
  const details = detailAnchors(page, chapterOf);

  const walk = (outline: PageSection, parent: Section | null, around: Building | null): Section => {
    const { heading } = outline;
    const chapter = chapterOf(outline.start);
    const kind = heading === null ? null : kindOf(heading.anchors, chapter);
    const opens = heading !== null && isEntry(heading) && (heading !== title || kind !== null);
    const entry: Building | null = opens
      ? {
          kind,
          anchors: heading.anchors,
          line: heading.line,
          heading,
          section: null,
          row: null,
          detail: null,
          blocks: [],
          parent: around,
          group: groupIn(heading.anchors),
        }
      : null;
    const sections: Section[] = [];
    const blocks: Block[] = [];
    const joined: Detail[] = [];
    const section: Section = {
      ...outline,
      parent,
      sections,
      blocks,
      title: heading !== null && heading === title,
      entry,
      entryKind: entry?.kind?.name ?? null,
      chapter,
      mode: chapter !== null && loose.has(chapter) ? "lines" : "entries",
      details: joined,
    };
    if (entry !== null) entry.section = section;
    const holder = entry ?? around;

    // The rows of the section are Entries of their own.
    const rows = new Map<OutlineBlock, Building>();
    for (const block of outline.blocks) {
      if (block.kind !== "row") continue;
      const anchors = anchorsIn(block.start, block.end);
      const rowKind =
        anchors.length > 0 ? kindOf(anchors, chapter) : rowKindOf(block.table, chapter, labels);
      rows.set(block, {
        kind: rowKind,
        anchors,
        line: block.start,
        heading: null,
        section: null,
        row: null,
        detail: null,
        blocks: [],
        parent: holder,
        group: groupIn(anchors),
      });
    }

    // Each detail block of the section, joined to the first row of its kind and id.
    const partOf = new Map<OutlineBlock, Building>();
    const detailOf = new Map<OutlineBlock, Detail>();
    const detailParts = new Map<Detail, Block[]>();
    for (const found of details.filter((each) => each.section === outline)) {
      const titleLine = firstContent(found.line);
      const after = outline.blocks.filter(({ start }) => start >= found.line);
      const [first] = after;
      // Its anchored block: the title paragraph, where the title is one (AsciiDoc's block title).
      const anchored = first?.kind === "paragraph" && first.start === titleLine ? [first] : [];
      const rest = after.slice(anchored.length);
      const fieldCount = rest.findIndex(({ kind: blockKind }) => blockKind !== "field");
      const own = [...anchored, ...(fieldCount === -1 ? rest : rest.slice(0, fieldCount))];
      const { number } = found;
      const row = [...rows].find(
        ([block, candidate]) =>
          candidate.kind === found.kind &&
          candidate.detail === null &&
          block.kind === "row" &&
          number !== null &&
          numberOfRow(found.kind, candidate.anchors, block) === number,
      )?.[1];
      const parts: Block[] = [];
      const { kind: detailKind, anchor, line } = found;
      const detail: Detail = {
        kind: detailKind,
        anchor,
        line,
        titleLine,
        section,
        blocks: parts,
        entry: row ?? null,
      };
      detailParts.set(detail, parts);
      if (row !== undefined) row.detail = detail;
      joined.push(detail);
      for (const block of own) {
        detailOf.set(block, detail);
        if (row !== undefined) partOf.set(block, row);
      }
    }

    for (const block of outline.blocks) {
      const row = rows.get(block);
      const anchors = row?.anchors ?? [];
      const blockHolder = row ?? partOf.get(block) ?? holder;
      const decoratedBlock: Block = {
        ...block,
        section,
        holder: blockHolder,
        anchors,
        entryKind: row?.kind?.name ?? null,
      };
      if (row !== undefined) row.row = decoratedBlock;
      blockHolder?.blocks.push(decoratedBlock);
      const detail = detailOf.get(block);
      if (detail !== undefined) detailParts.get(detail)?.push(decoratedBlock);
      blocks.push(decoratedBlock);
    }
    sections.push(...outline.sections.map((inner) => walk(inner, section, holder)));
    return section;
  };
  return walk(page.outline, null, null);
}

/** The number of a row's id: by its anchor of the kind, else by the id its first cell cites. */
function numberOfRow(
  kind: EntryKind,
  anchors: readonly string[],
  block: OutlineBlock,
): number | null {
  if (kind.id === null || block.kind !== "row") return null;
  const id = kind.id;
  const anchored = anchors
    .map((anchor) => anchorNumber(id, anchor.toLowerCase()))
    .find((number) => number !== null);
  return anchored ?? numberIn(id, plainText(block.row.cells[0]?.text ?? ""));
}

/** The section of the page's title, its first heading; null for a page without a heading. */
export function titleOf(outline: Section): Section | null {
  return sectionsBelow(outline).find(({ title }) => title) ?? null;
}
