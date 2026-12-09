/**
 * The ADR folder of a unit (documentation-structure.md section 12, ADR pages): where its
 * Site puts the folder `adr_pages` names, the pages read from it in the load phase, also
 * when it sits outside the unit folder, and which of them are ADR pages.
 *
 * A page of the folder is an ADR page when its file name starts with a number, its title
 * (first heading) carries an ADR id, or a link in chapter 9 names it. The chapter 9 page
 * and the custom ADR template file never are; a README, index or template page without a
 * number, an id or a link is not one.
 */
import { readdir } from "node:fs/promises";
import path from "node:path";

import { contains, plainText, type Page } from "../document/index.js";
import type { ChapterSection } from "./chapters.js";
import { posix } from "./paths.js";
import type { UnitSite } from "./site.js";
import type { AdrFolder, AdrPage } from "./unit.js";

/**
 * An ADR id, `<PREFIX>-<digits>` (`ADR-07`, `SYS-014`): group 1 is the prefix, group 2 the
 * digits (documentation-structure.md section 6, Numbers).
 */
export const ADR_ID = /(?<![\p{L}\p{N}_-])(\p{L}[\p{L}\p{N}]*)-(\d+)(?![\p{L}\p{N}_-])/u;

const LEADING_NUMBER = /^\d/u;

/** The ADR folder and the pages read from it, by path relative to the unit folder. */
export interface ReadAdrFolder {
  readonly folder: AdrFolder | null;
  /** Every page of the folder, ADR page or not. */
  readonly pages: ReadonlyMap<string, Page>;
}

/** Read the pages of the ADR folder `named`; `read` reads one file as a page (null when it is none). */
export async function readAdrFolder(
  unitFolder: string,
  named: string | undefined,
  site: UnitSite,
  read: (file: string) => Promise<Page | null>,
): Promise<ReadAdrFolder> {
  if (named === undefined) return { folder: null, pages: new Map() };
  const folder = await site.adrFolder(named);
  const pages = new Map<string, Page>();
  const entries = await readdir(folder.pages, { withFileTypes: true }).catch(() => []);
  for (const entry of entries.toSorted((a, b) => (a.name < b.name ? -1 : 1))) {
    const file = path.join(folder.pages, entry.name);
    const page = entry.isDirectory() ? null : await read(file);
    if (page !== null) pages.set(posix(path.relative(unitFolder, file)), page);
  }
  return { folder, pages };
}

/** Which pages of the ADR folder are ADR pages, each with the chapter 9 links that name it. */
export function adrPagesOf(
  folderPages: ReadonlyMap<string, Page>,
  chapter9: ChapterSection | null,
  templateFile: string | null,
  site: UnitSite,
): AdrPage[] {
  const links = chapter9?.page.links.filter(({ line }) => contains(chapter9.section, line));
  return [...folderPages].flatMap(([file, page]): AdrPage[] => {
    if (file === chapter9?.pageName || file === templateFile) return [];
    const linkedBy = (links ?? []).filter(
      ({ target }) => chapter9 !== null && site.linkedPage(chapter9.pageName, target) === file,
    );
    const title = page.headings[0]?.text ?? "";
    const isAdr =
      LEADING_NUMBER.test(path.posix.basename(file)) ||
      ADR_ID.test(plainText(title)) ||
      linkedBy.length > 0;
    return isAdr ? [{ file, page, linkedBy }] : [];
  });
}
