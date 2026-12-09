/**
 * The files a unit's pages include (check-rules.md CR-LNK-13, The document): each include
 * directive outside code blocks resolved through the unit's Site, as Asciidoctor and Antora
 * resolve it (a path relative to the including file, or under Antora a resource id), and
 * read as a page, transitively, each file once. A target with an attribute reference or a
 * URL is not resolved.
 */
import path from "node:path";

import type { Page } from "../document/index.js";
import { posix, URL_START } from "./paths.js";
import type { UnitSite } from "./site.js";
import type { IncludedFile, SiteAttributes } from "./unit.js";

/** Every include of the pages and of the files they include, by including file. */
export async function readIncludes(
  folder: string,
  pages: ReadonlyMap<string, Page>,
  site: UnitSite,
  read: (file: string) => Promise<Page | null>,
): Promise<Map<string, IncludedFile[]>> {
  const found = new Map<string, IncludedFile[]>();
  const queue = [...pages];
  for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
    const [name, page] = next;
    if (found.has(name) || page.includes.length === 0) continue;
    const files: IncludedFile[] = [];
    found.set(name, files);
    for (const { line, target, resolvable } of page.includes) {
      const resolved =
        !resolvable || URL_START.test(target) ? null : await site.resolveTarget(name, target);
      if (resolved?.state !== "found") {
        files.push({ line, target, file: null, page: null });
        continue;
      }
      const file = posix(path.relative(folder, resolved.file));
      const included = await read(resolved.file);
      files.push({ line, target, file, page: included });
      if (included !== null) queue.push([file, included]);
    }
  }
  return found;
}

/**
 * The value of a document attribute where the page `file` is rendered (`DocumentationUnit.
 * attributesAt`): the Site's hard value, the page header's, that of a file it includes, then
 * the Site's soft value; null where none sets it.
 */
export function attributesAt(
  file: string,
  page: Page | null,
  includes: ReadonlyMap<string, readonly IncludedFile[]>,
  site: SiteAttributes,
): (attribute: string) => string | null {
  const included = (from: string): ReadonlyMap<string, string | null>[] =>
    (includes.get(from) ?? []).flatMap(({ file: target, page: read }) => [
      ...(read === null ? [] : [read.headerAttributes]),
      ...(target === null || target === from ? [] : included(target)),
    ]);
  const sources = [site.hard, page?.headerAttributes, ...included(file), site.soft];
  return (attribute) =>
    sources.map((source) => source?.get(attribute)).find((value) => typeof value === "string") ??
    null;
}
