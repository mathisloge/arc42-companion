/**
 * A page's outline from `document`, decorated (docs/architecture.md, *Page outline*): each
 * section is marked an Entry, with its Entry kind, or a plain section; each block knows the
 * Entry that holds it; and each section knows its chapter and that chapter's reading mode.
 * Built once per version of a page. Readers that need nesting walk it, and rebuild no
 * heading stack or section end of their own.
 */
import type { Heading, OutlineBlock, OutlineSection, Page } from "../document/index.js";
import { entryKindOf, groupOf } from "../entries/index.js";
import {
  chapterAt,
  type ChapterKey,
  type ChapterSection,
  type DocumentationUnit,
} from "../workspace/index.js";
import { chapters } from "./chapters.js";

/** Chapters and sections carry this anchor prefix; an Entry's anchor never does. */
const SECTION_ANCHOR = /^section-/u;

/** A section of the decorated outline. */
export interface Section {
  /** The section as `document` reads it: heading, span, blocks. */
  readonly outline: OutlineSection;
  readonly heading: Heading | null;
  readonly start: number;
  /** Its last line: its last non-blank line before the next heading of its level or above. */
  readonly end: number;
  /** The section around it; null for the page itself. */
  readonly parent: Section | null;
  readonly sections: readonly Section[];
  readonly blocks: readonly Block[];
  /** Whether its heading is the page's title, its first heading. */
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
  /** How its chapter is read: by Entries where it is in plugin form, else line by line. */
  readonly mode: "entries" | "lines";
}

/** A block of the decorated outline. */
export interface Block {
  readonly block: OutlineBlock;
  /** The innermost section that holds it. */
  readonly section: Section;
  /** The innermost Entry that holds it; null outside every Entry. */
  readonly entry: Section | null;
}

/** The parts of a version of a file the outline is decorated from (`PageAt` of `place`). */
interface Version {
  readonly unit?: DocumentationUnit | undefined;
  readonly name: string;
  readonly page: Page | null;
}

/** An Entry heading: it carries an anchor, and none of its anchors is a section's. */
function isEntry(heading: Heading): boolean {
  return heading.anchors.length > 0 && !heading.anchors.some((id) => SECTION_ANCHOR.test(id));
}

/**
 * An Entry's kind name from its anchors in a chapter: the kind one of them names, else the
 * kind of the goal a group's anchor belongs to.
 */
export function kindOf(anchors: readonly string[], chapter: string | null): string | null {
  const named = anchors.map((anchor) => entryKindOf(anchor, chapter)).find((kind) => kind !== null);
  const goal = anchors.map(groupOf).find((anchor) => anchor !== null);
  const kind = named ?? (goal === undefined ? null : entryKindOf(goal));
  return kind?.name ?? null;
}

const decorated = new WeakMap<Page, Section>();

/** The decorated outline of a version of a page; null where the version has no page. */
export function outlineOf({ unit, name, page }: Version): Section | null {
  return page === null ? null : decoratedOf(unit, name, page);
}

/** The decorated outline of a page, built once per page. */
function decoratedOf(unit: DocumentationUnit | undefined, name: string, page: Page): Section {
  const known = decorated.get(page);
  if (known !== undefined) return known;
  const ofUnit = unit !== undefined && unit.page(name) !== null ? unit : undefined;
  const loose =
    ofUnit === undefined
      ? new Set<string>()
      : new Set(
          chapters(ofUnit)
            .filter(({ availability }) => availability === "not-in-form")
            .map(({ key }) => key),
        );
  const [title] = page.headings;
  const decorate = (
    outline: OutlineSection,
    parent: Section | null,
    around: Section | null,
  ): Section => {
    const { heading } = outline;
    const chapter = ofUnit === undefined ? null : chapterAt(ofUnit, name, outline.start);
    const entry = heading !== null && heading !== title && isEntry(heading);
    const sections: Section[] = [];
    const blocks: Block[] = [];
    const section: Section = {
      outline,
      heading,
      start: outline.start,
      end: outline.end,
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
    blocks.push(...outline.blocks.map((block) => ({ block, section, entry: holder })));
    sections.push(...outline.sections.map((inner) => decorate(inner, section, holder)));
    return section;
  };
  const found = decorate(page.outline, null, null);
  decorated.set(page, found);
  return found;
}

/** The innermost section holding `line`, then the sections around it, innermost first. */
export function sectionsAt(outline: Section, line: number): Section[] {
  const found: Section[] = [outline];
  for (;;) {
    const inner = found[0]?.sections.find(({ start, end }) => start <= line && line <= end);
    if (inner === undefined) return found;
    found.unshift(inner);
  }
}

/** The section of a located chapter in its page's decorated outline. */
export function chapterOutline(unit: DocumentationUnit, located: ChapterSection): Section {
  const outline = decoratedOf(unit, located.pageName, located.page);
  const [own = outline] = sectionsAt(outline, located.heading.line);
  return own;
}

/** The sections below a section, at every depth, in page order. */
export function sectionsBelow(section: Section): Section[] {
  return section.sections.flatMap((inner) => [inner, ...sectionsBelow(inner)]);
}

/** The end of a section's own text, exclusive: its first section below, else the line after its end. */
export function ownEnd(section: Section): number {
  return section.sections[0]?.start ?? section.end + 1;
}
