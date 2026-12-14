/**
 * A page's outline from `document`, decorated (docs/architecture.md, *Page outline*): each
 * section is marked an Entry, with its Entry kind, or a plain section; each block knows the
 * Entry that holds it, and a table row its anchors and Entry kind; each section knows its
 * chapter and that chapter's reading mode on its side. Which heading is the page's title is
 * decided here once. The structure is built once per page (`page.outline`), the decoration
 * once per page, unit and name. Readers that need nesting walk it, and rebuild no heading
 * stack or section end of their own.
 */
import {
  sectionsBelow,
  type Heading,
  type OutlineBlock,
  type Page,
  type Section as PageSection,
} from "../document/index.js";
import { entryKindOf, groupOf, opensSection } from "../entries/index.js";
import { chapterAt, type ChapterKey, type DocumentationUnit } from "../workspace/index.js";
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
   * Whether it is an Entry: its heading carries an anchor and none of a section's, and it is
   * not the page's title.
   */
  readonly entry: boolean;
  /** An Entry's kind name (`Quality goal`, …); null for a plain section or where no kind is named. */
  readonly entryKind: string | null;
  /** The key of the chapter that holds it; null outside a unit's chapters. */
  readonly chapter: ChapterKey | null;
  /** How its chapter is read on this side: by Entries where it is in plugin form, else line by line. */
  readonly mode: "entries" | "lines";
}

/** A block of the decorated outline. */
export type Block = OutlineBlock & {
  /** The innermost section that holds it. */
  readonly section: Section;
  /** The innermost Entry that holds it; null outside every Entry. */
  readonly holder: Section | null;
  /** A table row's anchors, in the order written; empty for any other block. */
  readonly anchors: readonly string[];
  /**
   * A table row's Entry kind name: by its anchor, else by the table form that holds it, else
   * the one kind of its chapter; null for a row of a form whose rows are no Entries, and for
   * any other block.
   */
  readonly entryKind: string | null;
};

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
 * An Entry's kind name from its anchors in a chapter: the kind one of them names, else the
 * kind of the goal a group's anchor belongs to.
 */
function kindOf(anchors: readonly string[], chapter: string | null): string | null {
  const named = anchors.map((anchor) => entryKindOf(anchor, chapter)).find((kind) => kind !== null);
  const goal = anchors.map(groupOf).find((anchor) => anchor !== null);
  const kind = named ?? (goal === undefined ? null : entryKindOf(goal));
  return kind?.name ?? null;
}

/** The decorations of each page, by the unit that holds it (none outside one) and its name. */
const decorated = new WeakMap<Page, Map<DocumentationUnit | undefined, Map<string, Section>>>();

/** The decorated outline of a version of a page; null where the version has no page. */
export function outlineOf({ unit, name, page }: Version): Section | null {
  return page === null ? null : decoratedOf(unit, name, page);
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
  const anchorsIn = (start: number, end: number): string[] =>
    page.anchors.filter(({ line }) => start <= line && line <= end).map(({ id }) => id);
  const walk = (outline: PageSection, parent: Section | null, around: Section | null): Section => {
    const { heading } = outline;
    const chapter = unit === undefined ? null : chapterAt(unit, name, outline.start);
    const entry = heading !== null && heading !== title && isEntry(heading);
    const sections: Section[] = [];
    const blocks: Block[] = [];
    const section: Section = {
      ...outline,
      parent,
      sections,
      blocks,
      title: heading !== null && heading === title,
      entry,
      entryKind: entry ? kindOf(heading.anchors, chapter) : null,
      chapter,
      mode: chapter !== null && loose.has(chapter) ? "lines" : "entries",
    };
    const holder = entry ? section : around;
    for (const block of outline.blocks) {
      const anchors = block.kind === "row" ? anchorsIn(block.start, block.end) : [];
      let entryKind: string | null = null;
      if (block.kind === "row") {
        entryKind =
          anchors.length > 0
            ? kindOf(anchors, chapter)
            : (rowKindOf(block.table, chapter, labels)?.name ?? null);
      }
      blocks.push({ ...block, section, holder, anchors, entryKind });
    }
    sections.push(...outline.sections.map((inner) => walk(inner, section, holder)));
    return section;
  };
  return walk(page.outline, null, null);
}

/** The section of the page's title, its first heading; null for a page without a heading. */
export function titleOf(outline: Section): Section | null {
  return sectionsBelow(outline).find(({ title }) => title) ?? null;
}
