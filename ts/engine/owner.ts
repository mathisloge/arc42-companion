/**
 * The owner of a page: the skill that fixes a Finding sitting in it (check-rules.md
 * section 1). The chapter the Finding sits in decides (`chapterAt`). A page of no chapter
 * has no skill and goes to the user; an adopted D2 file sits on the page of its macro
 * (`pageLineOf`), so it goes where that page goes. Any other file (the Setup record, a
 * playbook) belongs to `arc42-setup`, which writes it. Also the hand-off order of owners and
 * what `--owner` selects: every output that counts by owner takes the order from
 * `countByOwner`, so there is one.
 */
import { chapterNumber, ownerName, ownerOfChapter, SKILLS, type Owner } from "../rules/index.js";
import {
  chapterAt,
  pageLineOf,
  type ChapterKey,
  type DocumentationUnit,
} from "../workspace/index.js";

/** What `--owner` takes: a skill that owns Findings, or the user (`user` and every `user (chapter N)`). */
export const OWNERS = [...SKILLS, "user"] as const;

/** One of `OWNERS`: what `--owner` selects. */
export type SkillOwner = (typeof OWNERS)[number];

/** An owner's place in the hand-off order: the chain, then `user (chapter N)` by N, then `user`. */
function rank(owner: Owner): number {
  if ("skill" in owner) return SKILLS.indexOf(owner.skill);
  return owner.user === null ? Number.MAX_SAFE_INTEGER : SKILLS.length + chapterNumber(owner.user);
}

/**
 * How often each owner occurs, keyed by its name, in hand-off order; a report-only rule's
 * null owner is not counted.
 */
export function countByOwner(owners: Iterable<Owner | null>): Map<string, number> {
  const counted = new Map<string, { owner: Owner; count: number }>();
  for (const owner of owners) {
    if (owner === null) continue;
    const name = ownerName(owner);
    counted.set(name, { owner, count: (counted.get(name)?.count ?? 0) + 1 });
  }
  const ordered = [...counted].toSorted(([, a], [, b]) => rank(a.owner) - rank(b.owner));
  return new Map(ordered.map(([name, { count }]) => [name, count]));
}

/** Whether `--owner selected` takes what `owner` owns; a report-only rule's null owner never. */
export function ownedBy(owner: Owner | null, selected: SkillOwner): boolean {
  if (owner === null) return false;
  return "skill" in owner ? owner.skill === selected : selected === "user";
}

/** The owner of an Open point: the owner of its chapter; with no chapter, the user. */
export function ownerOfOpenPoint(chapter: ChapterKey | ""): Owner {
  return chapter === "" ? { user: null } : ownerOfChapter(chapter);
}

/** The skill, or the user, that owns what is at `file:line` of the unit. */
export function ownerAt(unit: DocumentationUnit, file: string | null, line: number | null): Owner {
  if (file === null || pageLineOf(unit, file, line ?? 1) === null) return { skill: "arc42-setup" };
  const key = chapterAt(unit, file, line ?? 1);
  return key === null ? { user: null } : ownerOfChapter(key);
}
