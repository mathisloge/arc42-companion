/**
 * The chapters of arc42: their English heading and fixed anchor per chapter key
 * (documentation-structure.md section 5), and how a heading names a chapter.
 */
import path from "node:path";

import { contains, sectionAt, type Heading, type Page, type Section } from "../document/index.js";
import type { Labels } from "../labels/index.js";
import { CHAPTER_KEYS, type ChapterKey } from "./setup-record.js";

/** A chapter or section of a unit: its page, heading and the lines it spans. */
export interface ChapterSection {
  pageName: string;
  page: Page;
  heading: Heading;
  section: Section;
}

export const CHAPTERS: Readonly<Record<ChapterKey, readonly [heading: string, anchor: string]>> = {
  "1": ["Introduction and Goals", "section-introduction-and-goals"],
  "1.1": ["Requirements Overview", "section-requirements-overview"],
  "1.2": ["Quality Goals", "section-quality-goals"],
  "1.3": ["Stakeholders", "section-stakeholders"],
  "1.4": ["Documentation Conventions", "section-documentation-conventions"],
  "2": ["Architecture Constraints", "section-architecture-constraints"],
  "3": ["Context and Scope", "section-context-and-scope"],
  "4": ["Solution Strategy", "section-solution-strategy"],
  "5": ["Building Block View", "section-building-block-view"],
  "6": ["Runtime View", "section-runtime-view"],
  "7": ["Deployment View", "section-deployment-view"],
  "8": ["Cross-cutting Concepts", "section-concepts"],
  "9": ["Architecture Decisions", "section-design-decisions"],
  "10": ["Quality Requirements", "section-quality-scenarios"],
  "10.1": ["Quality Requirements Overview", "section-quality-requirements-overview"],
  "10.2": ["Quality Scenarios", "section-quality-scenarios-by-goal"],
  "11": ["Risks and Technical Debts", "section-technical-risks"],
  "12": ["Glossary", "section-glossary"],
};

/**
 * A chapter's or mapped section's fixed anchor: `section-quality-requirements-overview` for
 * `10.1`. No other module writes one as a literal.
 */
export function chapterAnchor(key: ChapterKey): string {
  return CHAPTERS[key][1];
}

/** A leading `1.1` or `1.1.` before a section title. */
const SECTION_1_1_NUMBER = /^1\.1\.?\s+/u;

/**
 * 1.1 of a unit whose Setup record has no `1.1` key (documentation-structure.md section 5):
 * the heading inside chapter 1 named by the Label `section.1.1` or the English title, with or
 * without its number, compared without case. Null when chapter 1 holds no such heading: 1.1
 * is then `absent`.
 */
export function requirementsOverview(
  chapter1: ChapterSection,
  labels: Labels,
): ChapterSection | null {
  const { page, heading: top, section } = chapter1;
  const titles = new Set([labels.text("section.1.1"), CHAPTERS["1.1"][0]].map(fold));
  const heading = page.headings.find(
    ({ line, text }) =>
      line > top.line &&
      contains(section, line) &&
      titles.has(fold(text.trim().replace(SECTION_1_1_NUMBER, ""))),
  );
  if (heading === undefined) return null;
  return { ...chapter1, heading, section: sectionAt(page, heading.line) };
}

function fold(text: string): string {
  return text.toLowerCase();
}

const TOP_CHAPTERS = 12;
const NUMBERED = /^(\d{1,2})\.?\s+(.*)$/u;
const PAGE_NUMBER = /^(\d{2})-/u;

/** The chapter key a heading names, by English title or by its number. */
export function chapterOf(pageName: string, title: string): ChapterKey | null {
  const numbered = NUMBERED.exec(title);
  const bare = (numbered?.[2] ?? title).trim().toLowerCase();
  const named = CHAPTER_KEYS.find((key) => CHAPTERS[key][0].toLowerCase() === bare);
  if (named !== undefined) return named;
  // A number names a chapter only on a page named for that chapter (`03-…`), so numbered
  // sections of other documents are not taken for arc42.
  const pageNumber = PAGE_NUMBER.exec(path.posix.basename(pageName));
  if (numbered === null || pageNumber === null) return null;
  const number = Number(numbered[1]);
  if (Number(pageNumber[1]) !== number) return null;
  if (number < 1 || number > TOP_CHAPTERS) return null;
  return CHAPTER_KEYS.find((key) => key === String(number)) ?? null;
}
