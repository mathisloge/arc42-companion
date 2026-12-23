/**
 * A unit read from its folder (`readUnit`): its pages, chapter map, ADR pages, diagrams,
 * includes, repository and title, before its links and its System documentation are resolved
 * (`resolve.ts`).
 */
import path from "node:path";

import { extractDiagrams, type IsStyleTarget } from "../diagrams/index.js";
import { sectionAt, type Heading, type Page } from "../document/index.js";
import { adrPagesOf, readAdrFolder } from "./adr-pages.js";
import { inChapterMapOrder } from "./chapter-at.js";
import { chapterOf } from "./chapters.js";
import { macroFiles, readDiagramSources } from "./diagram-sources.js";
import { walk, type FoundUnit } from "./discovery.js";
import { readEntryFiles } from "./entry-stylesheet.js";
import type { Files } from "./files.js";
import { attributesAt, readIncludes } from "./includes.js";
import { posix } from "./paths.js";
import { openRepository, type Repositories } from "./repository.js";
import {
  CHAPTER_KEYS,
  PLUGIN_ADR_TEMPLATES,
  type ChapterTarget,
  type SetupRecord,
} from "./setup-record.js";
import type { UnitSite } from "./site.js";
import type { AdrTemplateFile, ChapterMapTarget, UnitBase } from "./unit.js";

/** The name of the unit in `folder`: the folder relative to the working directory, POSIX. */
export function nameOf(root: string, folder: string): string {
  const name = posix(path.relative(root, folder));
  return name === "" ? "." : name;
}

/** The names of the `.svg` files in a unit's `diagrams/` folder, where a Diagram bridge keeps its SVGs. */
async function svgFilesOf(all: Files, folder: string): Promise<string[]> {
  const { files } = await all.entries(path.join(folder, "diagrams"));
  return files.filter((name) => name.endsWith(".svg"));
}

/** The custom ADR template file a record's `adr_template` names, resolved in the unit folder. */
async function adrTemplateFileOf(
  folder: string,
  record: SetupRecord,
  all: Files,
): Promise<AdrTemplateFile | null> {
  const named = record.adr_template;
  if (named === undefined || PLUGIN_ADR_TEMPLATES.some((name) => name === named)) return null;
  const file = path.resolve(folder, named);
  const exists = await all.isFile(file);
  return { path: named, exists, page: exists ? await all.page(file) : null };
}

/**
 * The entries of a record's chapter map that name a page, in chapter-key order. The one place
 * that reads the map entry by entry: an `absent` entry and a `1.1` key the record leaves out
 * both name no page, and `chapterWith` (resolve.ts) finds such a 1.1 by its heading.
 */
function chapterTargetsOf(record: SetupRecord, site: UnitSite): readonly ChapterMapTarget[] {
  return CHAPTER_KEYS.flatMap((key) => {
    const target = record.chapters[key];
    return target === undefined || target === "absent"
      ? []
      : [{ key, target, pageName: site.pageFile(target) }];
  });
}

export async function readUnit(
  root: string,
  found: FoundUnit,
  nested: ReadonlySet<string>,
  all: Files,
  site: UnitSite,
  repositories: Repositories,
): Promise<UnitBase> {
  const { folder, record, recordFile } = found;
  const pages = new Map<string, Page>();
  const walked = (await walk(all, folder, nested)).flatMap(({ folder: directory, files }) =>
    files.map((file) => path.join(directory, file)),
  );
  const read = await Promise.all(walked.map((file) => all.page(file)));
  for (const [index, file] of walked.entries()) {
    const page = read[index] ?? null;
    if (page !== null) pages.set(posix(path.relative(folder, file)), page);
  }
  // The ADR folder's pages are the unit's pages too, also outside the unit folder.
  const adr = await readAdrFolder(folder, record.adr_pages, site, all);
  for (const [name, page] of adr.pages) pages.set(name, page);
  const sorted = new Map([...pages].toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
  const chapterTargets = chapterTargetsOf(record, site);
  // Chapter-map targets may lie outside the walked pages; read them too.
  const targets = new Map<string, Page>();
  for (const { pageName } of chapterTargets) {
    if (sorted.has(pageName) || targets.has(pageName)) continue;
    const page = await all.page(path.join(folder, pageName));
    if (page !== null) targets.set(pageName, page);
  }
  const page = (name: string): Page | null => sorted.get(name) ?? targets.get(name) ?? null;
  const chapter: UnitBase["chapter"] = (key) => {
    const mapped = chapterTargets.find((entry) => entry.key === key);
    if (mapped === undefined) return null;
    const { target: entry, pageName } = mapped;
    const target = page(pageName);
    if (target === null) return null;
    const carries = (heading: Heading): boolean =>
      heading.anchors.includes(entry.anchor) ||
      target.anchors.some((anchor) => anchor.id === entry.anchor && anchor.line === heading.line);
    const heading =
      target.headings.find(carries) ??
      target.headings.find((h) => chapterOf(pageName, h.text) === key);
    if (heading === undefined) return null;
    return { pageName, page: target, heading, section: sectionAt(target, heading.line) };
  };
  const first = chapter("1");
  const adrTemplateFile = await adrTemplateFileOf(folder, record, all);
  const templateName =
    adrTemplateFile === null
      ? null
      : posix(path.relative(folder, path.resolve(folder, adrTemplateFile.path)));
  const adrPages = adrPagesOf(adr.pages, chapter("9"), templateName, site);
  // The style file decides which include is the style include (ADR 0029).
  const diagramSources = await readDiagramSources(folder, sorted, site);
  const extract = (isStyle: IsStyleTarget) =>
    [...sorted].map(([pageName, parsed]) =>
      extractDiagrams(pageName, parsed, isStyle, diagramSources),
    );
  const styleTarget = await site.styleTarget();
  const extracted = extract(styleTarget);
  const includes = await readIncludes(folder, sorted, site, (file) => all.page(file));
  const siteAttributes = await site.attributes();
  return {
    name: nameOf(root, folder),
    folder,
    record,
    recordFile,
    detected: recordFile?.valid == null,
    waitingForSetup: found.waitingForSetup ?? null,
    pages: sorted,
    adrTemplateFile,
    adrFolder: adr.folder,
    adrPages,
    page,
    chapterPageName: (target: ChapterTarget) => site.pageFile(target),
    chapterTargets,
    chapter,
    diagramSources: inChapterMapOrder({ chapter, adrPages }, diagramSources),
    macroFiles: (pageName, parsed, version) =>
      macroFiles({ folder, site }, pageName, parsed, version),
    diagrams: extracted.flatMap(({ diagrams }) => diagrams),
    bridges: extracted.flatMap(({ bridges }) => bridges),
    styleTarget,
    svgFiles: await svgFilesOf(all, folder),
    repository: await openRepository(
      folder,
      [...sorted.values()].flatMap(({ sourceBlocks }) =>
        sourceBlocks.filter(({ style }) => style.toLowerCase() !== "d2").map(({ text }) => text),
      ),
      repositories,
    ),
    entryStylesheet: {
      files: await readEntryFiles(all, folder, site.entryFolder),
      buildFile: await site.buildFile(),
    },
    title: await site.title(page),
    includes,
    siteAttributes,
    attributesAt: (file) => attributesAt(file, page(file), includes, siteAttributes),
    rendersPage: (file: string) => site.renders(file),
    pageReference: (from: string, to: string) => site.pageReference(from, to),
    location:
      first === null
        ? { file: null, line: null }
        : { file: first.pageName, line: first.heading.line },
  };
}
