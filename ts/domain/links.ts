/**
 * Cross-document links, read from a unit that `openWorkspace` has resolved: whether a link
 * leads where it says, the up-link of a Subsystem documentation's chapter 5, and whether a
 * System documentation lists a subsystem at level 1.
 */
import { contains, sectionAt, type CrossLink, type DocumentationUnit } from "../workspace/index.js";
import { anchorOf, ENTRY, entryKindOf } from "../entries/index.js";
import { reachedSystemOf, systemOf } from "./system.js";

/**
 * Why a link whose other unit was reached does not lead where it says, or null. A link
 * whose other unit was not reached is not decided here (CR-LNK-08 reports it).
 */
export function linkProblem(link: CrossLink): string | null {
  const { reach } = link;
  if (reach.state === "missing") return reach.reason;
  if (reach.state === "unverified") return null;
  if (reach.page === null) {
    // A file that is no page (an image, say) has no anchor to look up.
    return reach.isFile ? null : `page ${link.pageLabel} does not exist in ${link.where}`;
  }
  const anchor = link.anchor;
  if (anchor !== null && !reach.page.anchors.some((found) => found.id === anchor)) {
    return `page ${link.pageLabel} has no anchor ${anchor} in ${link.where}`;
  }
  return null;
}

/**
 * The up-link of a Subsystem documentation's chapter 5, if it has one: the first
 * cross-document link in the chapter, where the chapter opens with it.
 */
export function upLink(unit: DocumentationUnit): CrossLink | null {
  const chapter = unit.chapter("5");
  if (unit.record.mode !== "subsystem" || chapter === null) return null;
  return (
    unit.crossLinks.find(
      (link) => link.file === chapter.pageName && contains(chapter.section, link.line),
    ) ?? null
  );
}

/** Why a link into the System documentation is no level-1 entry of its chapter 5, or null. */
function notLevelOneEntry(link: CrossLink, system: DocumentationUnit): string | null {
  const chapter = system.chapter("5");
  if (chapter === null) return "the System documentation has no chapter 5";
  if (link.page !== chapter.pageName) {
    const own = system.record.chapters["5"];
    return (
      `page ${link.pageLabel} is not chapter 5 of the System documentation` +
      ` (chapter 5 is ${own === "absent" ? "absent" : own.page})`
    );
  }
  const problem = linkProblem(link);
  if (problem !== null) return problem;
  if (link.anchor === null || entryKindOf(link.anchor) !== ENTRY.block) {
    return `anchor ${link.anchor} is not a level-1 entry (${anchorOf(ENTRY.block, "<key>")})`;
  }
  return null;
}

/**
 * The System documentation a link of a Subsystem documentation leads into; why it does not
 * (it leads to another unit, or its target is missing); null while an end is not reached, so
 * CR-LNK-02 or CR-LNK-08 speaks instead.
 */
function leadsIntoSystem(
  unit: DocumentationUnit,
  link: CrossLink,
): DocumentationUnit | string | null {
  const system = systemOf(unit);
  if (system === null) return null;
  const { reach } = link;
  if (reach.state === "missing") return reach.reason;
  if (reach.state !== "reached") return null;
  return reach.folder === system.folder
    ? system
    : "it leads to another unit, not the System documentation";
}

/** Why an up-link is no level-1 entry of the System documentation's chapter 5, or null. */
export function upLinkProblem(unit: DocumentationUnit, link: CrossLink): string | null {
  const system = leadsIntoSystem(unit, link);
  return typeof system === "object" && system !== null ? notLevelOneEntry(link, system) : system;
}

/** Why a link does not lead to a page or anchor of the System documentation, or null. */
export function systemLinkProblem(unit: DocumentationUnit, link: CrossLink): string | null {
  const system = leadsIntoSystem(unit, link);
  return typeof system === "object" && system !== null ? linkProblem(link) : system;
}

/**
 * Whether a Subsystem documentation's reached System documentation lists it: its chapter 5
 * has a level-1 entry linking to the subsystem (a link in a section whose anchor is
 * `bb-<key>`). False while the System documentation is not reached.
 */
export function listsSubsystem(subsystem: DocumentationUnit): boolean {
  const reached = reachedSystemOf(subsystem);
  const chapter = reached?.unit.chapter("5") ?? null;
  if (reached === null || chapter === null) return false;
  const { page, pageName, section } = chapter;
  return reached.linkedBy.some(
    ({ file, line }) =>
      file === pageName &&
      line !== null &&
      contains(section, line) &&
      entryKindOf(sectionAt(page, line).anchor ?? "") === ENTRY.block,
  );
}
