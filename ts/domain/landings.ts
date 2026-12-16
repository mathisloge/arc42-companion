/**
 * Where a link written on a page of a unit leads: to a page and anchor of the unit (and the
 * chapter there), out of the unit, or nowhere. Read by the fields that link items of other
 * chapters (a Risk item's Source, a concept's *Applies to*, an Approach's *Details*).
 */
import path from "node:path";

import {
  linkTarget,
  linksIn,
  titleOf,
  withoutAnchors,
  type Format,
  type TextLink,
} from "../document/index.js";
import { chapterAt, type ChapterKey, type DocumentationUnit } from "../workspace/index.js";

const URL = /^[A-Za-z][\w+.-]*:\/\/|^mailto:/u;

/**
 * Where a link leads in the unit: `missing` when its page or anchor does not exist in the
 * unit, `outside` when it leaves the unit, else the chapter of the anchor (or of the page,
 * for a link without anchor) and the anchor, lower case.
 */
export type Landing =
  | { readonly kind: "missing"; readonly reason: string }
  | { readonly kind: "outside" }
  | { readonly kind: "chapter"; readonly key: ChapterKey | null; readonly anchor: string | null };

/** The links of a text in the order written, each with the text after it up to the next link, anchors dropped. */
export function linksWithText(text: string, format: Format): { link: TextLink; after: string }[] {
  const links = linksIn(text, format);
  return links.map((link, index) => ({
    link,
    after: withoutAnchors(text.slice(link.end, links[index + 1]?.start ?? text.length), format),
  }));
}

/** The anchor a link names, lower case; null when it names none. */
export function anchorOf({ target }: TextLink): string | null {
  return linkTarget(target).anchor?.toLowerCase() ?? null;
}

/** The page of the unit a link's page part on `file` names; null when it leaves the unit or names none. */
function linkedPage(unit: DocumentationUnit, file: string, base: string): string | null {
  if (base === "") return file;
  const relative = path.posix.normalize(path.posix.join(path.posix.dirname(file), base));
  if (unit.page(relative) !== null) return relative;
  // An Antora page id (`module:page.adoc`) or a path relative to the module's pages folder.
  const name = base.slice(base.lastIndexOf(":") + 1);
  if (relative.startsWith("../") || name.startsWith("../")) return null;
  return [...unit.pages.keys()].find((page) => page === name || page.endsWith(`/${name}`)) ?? null;
}

/** Where a link written on the unit's page `file` leads. */
export function landingOf(unit: DocumentationUnit, file: string, link: TextLink): Landing {
  const { target } = link;
  if (URL.test(target)) return { kind: "outside" };
  const split = linkTarget(target);
  const page = linkedPage(unit, file, split.page);
  const linked = page === null ? null : unit.page(page);
  if (page === null || linked === null) {
    const leaves = unit.crossLinks.some((cross) => cross.file === file && cross.text === target);
    return leaves ? { kind: "outside" } : { kind: "missing", reason: "no such page in the unit" };
  }
  const anchor = split.anchor?.toLowerCase() ?? null;
  if (anchor === null) {
    const first = titleOf(linked.outline)?.start ?? 1;
    return { kind: "chapter", key: chapterAt(unit, page, first), anchor };
  }
  const found = linked.anchors.find(({ id }) => id.toLowerCase() === anchor);
  if (found === undefined) return { kind: "missing", reason: `no anchor ${anchor} on ${page}` };
  return { kind: "chapter", key: chapterAt(unit, page, found.line), anchor };
}
