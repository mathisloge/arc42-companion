/**
 * Who fixes a Finding (check-rules.md section 1): an owning skill, or the user, for a chapter
 * no skill writes or for a page of no chapter. `ownerName` is the one place an owner becomes
 * text; nothing parses that text back. The owner model sits in `rules` because
 * `Finding.owner` holds an `Owner`; which owner a location has is `engine`'s (`ownerAt`).
 */
import type { ChapterKey } from "../workspace/index.js";

/**
 * The owning skills in the order of the hand-off chain, `arc42-glossary` right after
 * `arc42-constraints` (README.md, Hand-off chain).
 */
export const SKILLS = [
  "arc42-setup",
  "arc42-purpose",
  "arc42-stakeholders",
  "arc42-constraints",
  "arc42-glossary",
  "arc42-quality-goals",
  "arc42-quality-scenarios",
  "arc42-views",
  "arc42-concepts",
  "arc42-decisions",
  "arc42-risks",
] as const;

/** One of `SKILLS`. */
export type Skill = (typeof SKILLS)[number];

/** The owner of a Finding or an Open point: a skill, or the user, of a chapter or of none. */
export type Owner = { readonly skill: Skill } | { readonly user: ChapterKey | null };

/** The skill that writes a chapter or section (check-rules.md section 1); any other chapter is the user's. */
const CHAPTER_SKILLS: Readonly<Partial<Record<ChapterKey, Skill>>> = {
  "1.1": "arc42-purpose",
  "1.2": "arc42-quality-goals",
  "1.3": "arc42-stakeholders",
  "1.4": "arc42-setup",
  "2": "arc42-constraints",
  "3": "arc42-views",
  "4": "arc42-decisions",
  "5": "arc42-views",
  "6": "arc42-views",
  "7": "arc42-views",
  "8": "arc42-concepts",
  "9": "arc42-decisions",
  "10": "arc42-quality-scenarios",
  "10.1": "arc42-quality-scenarios",
  "10.2": "arc42-quality-scenarios",
  "11": "arc42-risks",
  "12": "arc42-glossary",
};

/** Who fixes a Finding that sits in the chapter: its skill, or the user. */
export function ownerOfChapter(key: ChapterKey): Owner {
  const skill = CHAPTER_SKILLS[key];
  return skill === undefined ? { user: key } : { skill };
}

/** The chapter number of a chapter key: `1` for `1.2`. */
export function chapterNumber(key: ChapterKey): number {
  return Number(key.split(".")[0]);
}

/** The owner as the report writes it: the skill, `user (chapter N)` or `user`. */
export function ownerName(owner: Owner): string {
  if ("skill" in owner) return owner.skill;
  return owner.user === null ? "user" : `user (chapter ${chapterNumber(owner.user)})`;
}
