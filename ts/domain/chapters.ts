/**
 * Whether a chapter of a unit can be read: the one place that decides Not yet written
 * (documentation-structure.md section 9) and plugin form (CR-SET-06), and so whether the
 * content rules whose subject sits in a chapter run (check-rules.md section 5).
 *
 * A chapter is **Not yet written** when its section carries the `arc42:not-yet-written`
 * marker and holds no content. The marker decides: a section without it counts as
 * written, however short, and a section with it and content counts as written too
 * (CR-SET-09). A section with the `arc42:not-applicable` marker and no content beyond its
 * reason line is **Not applicable**, and content rules skip it the same way. The visible line
 * under either marker ("Not yet written.", "Not applicable: …") is not content.
 *
 * A chapter's section is the heading its chapter-map anchor sits on, down to the next
 * heading of the same or a higher level, so a chapter's content includes the content of its
 * mapped sections (chapter 1 holds 1.2 to 1.4). A marker belongs to the innermost mapped
 * section it sits in, as `chapterAt` finds it; two keys on one heading both hold it. A
 * written chapter with a strict form is in plugin form when `forms.ts` recognises that form
 * in its section, or when its only content is Open points on lines of their own: a
 * subsystem's chapter 10 that waits on a system goal (ADR 0022).
 * Chapter 9's content includes its ADR pages: it is written once its page or any ADR page
 * has content. An ADR page not in plugin form is reported on its own (`notInForm`) and left
 * out of the ADRs; chapter 9 is in plugin form when one ADR page is, or when its own page is.
 */
import { contains, linksOutward, type Page } from "../document/index.js";
import {
  CHAPTER_KEYS,
  chapterAt,
  type ChapterKey,
  type ChapterSection,
  type DocumentationUnit,
} from "../workspace/index.js";
import { adrPageReadings, type AdrPageReading } from "./adr-form.js";
import { recognised } from "./forms.js";
import { markersIn } from "./gaps.js";
import { perUnit } from "./memo.js";

/** The first paragraph of a subsystem chapter may be the up-link stub: one or two lines, the first holding a link out of the unit. */
const STUB_LINES = 2;

/**
 * Chapters 1 and 3 get no stub (documentation-structure.md section 8): a link that opens one
 * of their sections is content, such as a subsystem's 1.4, which holds only its link to the
 * system's 1.4.
 */
const WITHOUT_STUB: ReadonlySet<string> = new Set(["1", "3"]);

/**
 * - `absent`: not in the chapter map, or its page or heading does not exist;
 * - `not-yet-written`: the marker and no content;
 * - `not-applicable`: the `arc42:not-applicable` marker and no content beyond its reason line;
 * - `not-in-form`: written, with a strict form its section lacks (CR-SET-06 reports it);
 * - `readable`: written, and in plugin form or without a strict form.
 */
export type Availability =
  "absent" | "not-yet-written" | "not-applicable" | "not-in-form" | "readable";

/** What the check knows about one chapter-map entry. */
export interface Chapter {
  readonly key: ChapterKey;
  /** The chapter's page, heading and lines; null when `absent`. */
  readonly located: ChapterSection | null;
  readonly availability: Availability;
  /** Whether content rules whose subject sits in the chapter skip it: Not yet written, Not applicable or not in plugin form. */
  readonly skipped: boolean;
  /** Whether its section, sub-sections included, holds content. */
  readonly hasContent: boolean;
  /** The line of the `arc42:not-yet-written` marker that belongs to the chapter. */
  readonly markerLine: number | null;
  /** The line of the `arc42:not-applicable` marker that belongs to the chapter. */
  readonly notApplicableLine: number | null;
  /** The marker and content: the chapter counts as written, and CR-SET-09 reports the marker. */
  readonly markerLeft: boolean;
}

/** Drop the up-link stub: a short leading paragraph that opens with a link. */
function withoutStub(content: readonly number[], page: Page): readonly number[] {
  const [first, ...rest] = content;
  if (first === undefined) return content;
  const paragraph = [first];
  for (const line of rest) {
    if (line !== (paragraph.at(-1) ?? first) + 1) break;
    paragraph.push(line);
  }
  const opensWithLink = linksOutward(page.lines[first - 1] ?? "");
  return opensWithLink && paragraph.length <= STUB_LINES
    ? content.slice(paragraph.length)
    : content;
}

/**
 * Whether a written chapter is in plugin form, or has no strict form. With ADR pages, chapter
 * 9 is in plugin form when one ADR page is, or when its own page is; one page not in plugin
 * form never takes the others out.
 */
function inForm(
  key: ChapterKey,
  located: ChapterSection,
  unit: DocumentationUnit,
  adrPages: readonly AdrPageReading[],
): boolean {
  return (
    adrPages.some(({ problem }) => problem === null) || recognised(key, located, unit) !== false
  );
}

function chapterOf(
  unit: DocumentationUnit,
  key: ChapterKey,
  located: ChapterSection | null,
): Chapter {
  if (located === null) {
    return {
      key,
      located,
      availability: "absent",
      skipped: false,
      hasContent: false,
      markerLine: null,
      notApplicableLine: null,
      markerLeft: false,
    };
  }
  const { page, section: region } = located;
  // A line is the chapter's own when the innermost mapped section that holds it starts where
  // the chapter's does: no section nested inside holds it, and two keys on one heading share it.
  const own = (line: number): boolean => {
    const at = chapterAt(unit, located.pageName, line);
    return at !== null && unit.chapter(at)?.section.start === region.start;
  };
  const markerLine = page.markers.find(own) ?? null;
  const gaps = markersIn(unit, located.pageName, page);
  const notApplicableLine =
    gaps.find(({ kind, line }) => kind === "not-applicable" && own(line))?.line ?? null;
  const visible = new Set(
    gaps.flatMap(({ kind, visible: shown }) =>
      kind === "todo" || shown === null ? [] : [shown.line],
    ),
  );
  const inRegion = page.content.filter((line) => contains(region, line) && !visible.has(line));
  const stubbed = unit.record.mode === "subsystem" && !WITHOUT_STUB.has(key.split(".")[0] ?? key);
  const content = stubbed ? withoutStub(inRegion, page) : inRegion;
  // Chapter 9 is written once its page or any ADR page has content (documentation-structure.md section 12).
  const adrPages = key === "9" ? adrPageReadings(unit) : [];
  const hasContent =
    content.length > 0 || adrPages.some(({ adrPage }) => adrPage.page.content.length > 0);
  const openPoints = new Set(
    gaps.flatMap(({ kind, visible: shown }) =>
      kind === "todo" && shown !== null ? [shown.line] : [],
    ),
  );
  const onlyOpenPoints = hasContent && content.every((line) => openPoints.has(line));
  const availability: Availability =
    markerLine !== null && !hasContent
      ? "not-yet-written"
      : notApplicableLine !== null && !hasContent
        ? "not-applicable"
        : !onlyOpenPoints && !inForm(key, located, unit, adrPages)
          ? "not-in-form"
          : "readable";
  return {
    key,
    located,
    availability,
    skipped: availability !== "readable", // never `absent` here
    hasContent,
    markerLine,
    notApplicableLine,
    markerLeft: markerLine !== null && hasContent,
  };
}

/** Every chapter-map entry of the unit, in chapter-map order. */
export const chapters = perUnit((unit: DocumentationUnit): readonly Chapter[] => {
  return CHAPTER_KEYS.map((key) => chapterOf(unit, key, unit.chapter(key)));
});

/** One chapter-map entry of the unit. */
export function chapter(unit: DocumentationUnit, key: ChapterKey): Chapter {
  const found = chapters(unit).find((entry) => entry.key === key);
  if (found === undefined) throw new Error(`not a chapter key: ${key}`);
  return found;
}

/** How a chapter is read: by Entries, or line by line. */
export type ReadingMode = "entries" | "lines";

/**
 * The reading mode of a chapter of a unit on its own side: line by line where it is written
 * but not in plugin form, else by Entries; by Entries outside a unit's chapters.
 */
export function readingMode(
  unit: DocumentationUnit | undefined,
  key: ChapterKey | null,
): ReadingMode {
  return unit !== undefined && key !== null && undecided(unit, key) ? "lines" : "entries";
}

/**
 * The section of a chapter that content rules read (written and in plugin form); null
 * otherwise. The view of one chapter is a `chapterReader`; this is for what reads the sections
 * of several chapters alike (`viewChapters`, the homes of Shared elements).
 */
export function readableChapter(unit: DocumentationUnit, key: ChapterKey): ChapterSection | null {
  const { located, availability } = chapter(unit, key);
  return availability === "readable" ? located : null;
}

/**
 * Whether it cannot be told what a chapter defines: it is written, but not in plugin form
 * (CR-SET-06 reports that). An absent, Not yet written or Not applicable chapter defines
 * nothing, which is an answer. A rule that looks something up in a chapter other than its
 * subject's asks this before it reports that the chapter lacks it.
 */
export function undecided(unit: DocumentationUnit, key: ChapterKey): boolean {
  return chapter(unit, key).availability === "not-in-form";
}

/** The reader of one chapter, its view read once per unit. */
export interface ChapterReader<View> {
  /** The view while the chapter is written and in plugin form; null otherwise, absent included. */
  (unit: DocumentationUnit): View | null;
  /**
   * The view of what the mapped chapter holds, in whatever state it is; null only when it is
   * absent. For what is decided on an unreadable chapter too: a goal heading left in a Not yet
   * written 1.2 still defines its goal.
   */
  readonly asWritten: (unit: DocumentationUnit) => View | null;
}

/**
 * The reader of the chapter `key`, whose section `read` turns into its view. Every view of one
 * chapter is read this way. A rule about the chapter skips on null. A rule that only looks
 * something up in it takes null for "defines nothing", once `undecided` has said that this can
 * be told, which no type reminds it of. A caller that wants an unreadable chapter says
 * `asWritten`. Outside it stand 1.4, which has no strict form
 * (`conventions.ts`), and the links between units, which take chapter 5 as mapped (`links.ts`).
 */
export function chapterReader<View>(
  key: ChapterKey,
  read: (unit: DocumentationUnit, located: ChapterSection) => View,
): ChapterReader<View> {
  const asWritten = perUnit((unit: DocumentationUnit): View | null => {
    const located = unit.chapter(key);
    return located === null ? null : read(unit, located);
  });
  const whileReadable = (unit: DocumentationUnit): View | null =>
    readableChapter(unit, key) === null ? null : asWritten(unit);
  return Object.assign(whileReadable, { asWritten });
}

/** A place not in plugin form (CR-SET-06). */
export type NotInForm =
  | {
      /** A written chapter whose section lacks its strict form, at its heading. */
      readonly kind: "chapter";
      readonly key: ChapterKey;
      readonly file: string;
      readonly line: number;
    }
  | {
      /** An ADR page of a written chapter 9, at its title. */
      readonly kind: "adr-page";
      readonly key: ChapterKey;
      readonly file: string;
      readonly line: number;
      /** Why: its title carries no ADR id, or its fields are not field rows under its title. */
      readonly problem: string;
    };

/**
 * Every place of the unit not in plugin form, in chapter-map order. A chapter 9 with ADR
 * pages names each ADR page not in plugin form instead of the chapter: its page is an index.
 */
export const notInForm = perUnit((unit: DocumentationUnit): readonly NotInForm[] =>
  chapters(unit).flatMap(({ key, located, availability }): NotInForm[] => {
    if (located === null || (availability !== "readable" && availability !== "not-in-form")) {
      return [];
    }
    const adrPages = key === "9" ? adrPageReadings(unit) : [];
    if (adrPages.length > 0) {
      return adrPages.flatMap(({ adrPage: { file }, line, problem }): NotInForm[] =>
        problem === null ? [] : [{ kind: "adr-page", key, file, line, problem }],
      );
    }
    return availability === "not-in-form"
      ? [{ kind: "chapter", key, file: located.pageName, line: located.heading.line }]
      : [];
  }),
);
