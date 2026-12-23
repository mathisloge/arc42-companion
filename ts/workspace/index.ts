/**
 * The load phase: `openWorkspace` finds every documentation unit under the working
 * directory and reads all it needs, then returns an immutable snapshot that everything
 * after it reads synchronously.
 *
 * A folder with an `arc42.yml` is a unit and uses its Setup record. A folder without one
 * that the detection procedure recognises as arc42 (documentation-structure.md section 3)
 * is a unit too, and the check runs on its detected values. A unit whose record breaks
 * the schema also runs on detected values.
 *
 * The other units a unit links to, and the System documentation of a Subsystem
 * documentation, are resolved here too (check-rules.md section 2), each through the unit's
 * Site (`site.ts`): the same repository, a local checkout, an Antora content source, then
 * a read-only shallow fetch, which `--offline` skips. What the fetch brought is read
 * before the load phase ends and dropped with it.
 *
 * Only another version of a page is read later (`macroFiles`, `diagramsOf`, `pageVersion`).
 *
 * Other modules ask `unitOf` and `chapterAt` which unit and which chapter hold a location,
 * and work out neither themselves. Which skill owns a chapter is not known here.
 */
import type { Dirent } from "node:fs";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

import {
  extractDiagrams,
  loadD2,
  type D2Loader,
  type Diagram,
  type DiagramSourceFile,
  type IsStyleTarget,
} from "../diagrams/index.js";
import {
  anchorAt,
  contains,
  FORMATS,
  formatOf,
  readPage,
  sectionAt,
  type Format,
  type Heading,
  type Page,
} from "../document/index.js";
import { adrPagesOf, readAdrFolder } from "./adr-pages.js";
import { chapterAnchor, chapterOf } from "./chapters.js";
import { D2Session, withDiagramChecks } from "./diagram-checks.js";
import { atItsSource, pageLineOf } from "./comment-files.js";
import { macroFiles, readDiagramSources } from "./diagram-sources.js";
export { IN_INDEX } from "./diagram-sources.js";
import { readEntryFiles } from "./entry-stylesheet.js";
import { gitFetcher, type Fetcher } from "./fetcher.js";
import { attributesAt, readIncludes } from "./includes.js";
import { isBelow, isWithin, posix } from "./paths.js";
export { indexText, indexVersion } from "./repository.js";
import { Reach } from "./reach.js";
import { openRepository, Repositories } from "./repository.js";
import { resolvePeer, resolveUnit, type Run } from "./resolve.js";
import type { SiteRun, UnitSite } from "./site.js";
import { componentEvidence } from "./sites/antora-files.js";
import { openSite } from "./sites/index.js";
import {
  CHAPTER_KEYS,
  loadRecord,
  PLUGIN_ADR_TEMPLATES,
  RECORD_NAME,
  type ChapterKey,
  type ChapterTarget,
  type RecordFile,
  type SetupRecord,
} from "./setup-record.js";
import type {
  Adopter,
  AdrTemplateFile,
  ChapterMapTarget,
  CheckedUnit,
  DocumentationUnit,
  FileVersion,
  ResolvedUnit,
  UnitBase,
  WaitingForSetup,
  Workspace,
} from "./unit.js";

export { CHAPTER_KEYS, RECORD_NAME, type ChapterKey };
export {
  atItsSource,
  commentFiles,
  commentIn,
  pageLineOf,
  type CommentFile,
} from "./comment-files.js";
export { anchorAt, contains, sectionAt, type Page };
export { chapterAnchor, type ChapterSection } from "./chapters.js";
export { notDecided, type DiagramStyle, type StyleUnread } from "./diagram-style.js";
export type { EntryFile, EntryStylesheet } from "./entry-stylesheet.js";
export { gitFetcher, type Fetcher };
export type {
  Adopter,
  AdrPage,
  AdrTemplateFile,
  CrossLink,
  DocumentationUnit,
  Location,
  Workspace,
} from "./unit.js";

/**
 * `text` read as the page at `file`, a version of it that need not be on disk (the one in
 * the git index, a proposed copy); null for no text, or a file that is no page.
 */
export function pageVersion(file: string, text: string | null): Promise<Page | null> {
  return text === null || formatOf(file) === null ? Promise.resolve(null) : readPage(file, text);
}

/**
 * The diagrams of `text` read as the unit's page `name` (relative to the unit folder), in
 * page order: another version of that page, such as git's index holds or a proposed copy.
 * Each `d2::` macro names the file its target resolves to on that page through the unit's
 * Site, read in `version` (on disk without one).
 */
export async function diagramsOf(
  unit: DocumentationUnit,
  name: string,
  text: string,
  version?: FileVersion,
): Promise<readonly Diagram[]> {
  const page = await readPage(name, text);
  const files = await unit.macroFiles(name, page, version);
  return extractDiagrams(name, page, unit.styleTarget, files).diagrams;
}

/** The unit that holds the file: the innermost unit folder around it. */
export function unitOf<Unit extends Pick<DocumentationUnit, "folder">>(
  units: readonly Unit[],
  file: string,
): Unit | undefined {
  return units
    .filter((unit) => isBelow(file, unit.folder))
    .toSorted((a, b) => b.folder.length - a.folder.length)[0];
}

/**
 * The innermost chapter of the unit's map that holds `file:line`: the one whose section starts
 * last. An ADR page belongs to chapter 9 whole, and an adopted D2 file (one a `d2::` macro
 * names) to the chapter of the macro's line.
 */
export function chapterAt(unit: ResolvedUnit, file: string, line: number): ChapterKey | null {
  const at = pageLineOf(unit, file, line);
  return at === null ? null : chapterOfPageLine(unit, at.page, at.line);
}

/** The innermost chapter of the unit's map that holds line `line` of the page `page`. */
function chapterOfPageLine(
  unit: Pick<DocumentationUnit, "chapter" | "adrPages">,
  page: string,
  line: number,
): ChapterKey | null {
  if (unit.adrPages.some((adr) => adr.file === page)) return "9";
  let best: { start: number; key: ChapterKey } | null = null;
  for (const key of CHAPTER_KEYS) {
    const chapter = unit.chapter(key);
    if (chapter?.pageName !== page || !contains(chapter.section, line)) continue;
    if (best === null || chapter.section.start > best.start) {
      best = { start: chapter.section.start, key };
    }
  }
  return best?.key ?? null;
}

/**
 * The `d2::` macros in chapter-map order (a macro outside every chapter last), page order
 * within a chapter: the first one that names an adopted D2 file is where that file sits.
 */
function inChapterMapOrder(
  unit: Pick<DocumentationUnit, "chapter" | "adrPages">,
  sources: readonly DiagramSourceFile[],
): DiagramSourceFile[] {
  const rank = ({ page, line }: DiagramSourceFile): number => {
    const key = chapterOfPageLine(unit, page, line);
    return key === null ? CHAPTER_KEYS.length : CHAPTER_KEYS.indexOf(key);
  };
  return sources.toSorted((a, b) => rank(a) - rank(b));
}

const SKIPPED_FOLDERS = new Set(["node_modules"]);

interface Folder {
  folder: string;
  files: string[];
}

/** Order folders part by part, not as one string, so `a/b` comes before `a-b`. */
function compareFolders(a: string, b: string): number {
  const left = a.split(path.sep);
  const right = b.split(path.sep);
  for (let index = 0; index < Math.min(left.length, right.length); index += 1) {
    const x = left[index] ?? "";
    const y = right[index] ?? "";
    if (x !== y) return x < y ? -1 : 1;
  }
  return left.length - right.length;
}

/** Whether a directory entry is a folder (`true`), a file (`false`), or neither (`null`). */
async function kindOf(folder: string, entry: Dirent): Promise<boolean | null> {
  if (entry.isDirectory()) return true;
  if (entry.isFile()) return false;
  if (!entry.isSymbolicLink()) return null;
  // A link to a folder is not followed; a link to a file is a file.
  const target = await stat(path.join(folder, entry.name)).catch(() => null);
  if (target === null) return null;
  return target.isDirectory() ? null : false;
}

/** The files of a folder, sorted, and the names of the folders to walk below it. */
async function list(
  top: string,
  skip: readonly string[],
): Promise<{ files: string[]; folders: string[] }> {
  const entries = await readdir(top, { withFileTypes: true }).catch(() => []);
  const files: string[] = [];
  const folders: string[] = [];
  for (const entry of entries) {
    const kind = await kindOf(top, entry);
    if (kind === false) files.push(entry.name);
    const folder = path.join(top, entry.name);
    if (
      kind === true &&
      !entry.name.startsWith(".") &&
      !SKIPPED_FOLDERS.has(entry.name) &&
      !skip.includes(folder)
    ) {
      folders.push(entry.name);
    }
  }
  return { files: files.toSorted(), folders: folders.toSorted() };
}

/** Folders under `top` with their files, top-down, leaving out hidden and skipped folders. */
async function walk(top: string, skip: readonly string[] = []): Promise<Folder[]> {
  const { files, folders } = await list(top, skip);
  const found: Folder[] = [{ folder: top, files }];
  for (const name of folders) found.push(...(await walk(path.join(top, name), skip)));
  return found;
}

/** The names of the `.svg` files in a unit's `diagrams/` folder, where a Diagram bridge keeps its SVGs. */
async function svgFilesOf(folder: string): Promise<string[]> {
  const entries = await readdir(path.join(folder, "diagrams"), { withFileTypes: true }).catch(
    () => [],
  );
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".svg"))
    .map((entry) => entry.name)
    .toSorted();
}

/** The custom ADR template file a record's `adr_template` names, resolved in the unit folder. */
async function adrTemplateFileOf(
  folder: string,
  record: SetupRecord,
  cache: PageCache,
): Promise<AdrTemplateFile | null> {
  const named = record.adr_template;
  if (named === undefined || PLUGIN_ADR_TEMPLATES.some((name) => name === named)) return null;
  const file = path.resolve(folder, named);
  const exists = (await stat(file).catch(() => null))?.isFile() === true;
  return { path: named, exists, page: exists ? await cache.read(file) : null };
}

/**
 * What is read from disk and from git, each once. Two workspaces opened on one `OnDisk`
 * (`changes`: before and after a write) share it, and differ only in `OpenOptions.pages`.
 */
export class OnDisk {
  readonly #pages = new Map<string, Promise<Page | null>>();
  readonly repositories = new Repositories();

  /** The page at `file`, or null when it is no page file. */
  page(file: string): Promise<Page | null> {
    let page = this.#pages.get(file);
    if (page === undefined) {
      page =
        formatOf(file) === null
          ? Promise.resolve(null)
          : stat(file)
              .then((found) => (found.isFile() ? readPage(file) : null))
              .catch(() => null);
      this.#pages.set(file, page);
    }
    return page;
  }
}

/** Reads every page once, however many units and detections ask for it. */
class PageCache {
  /** The pages read from a text in place of their file (`OpenOptions.pages`). */
  readonly #given = new Map<string, Promise<Page | null>>();
  readonly #texts: ReadonlyMap<string, string | null>;
  readonly #disk: OnDisk;

  constructor(texts: ReadonlyMap<string, string | null>, disk: OnDisk) {
    this.#texts = texts;
    this.#disk = disk;
  }

  /** The page at `file`, or null when it is no page file. */
  read(file: string): Promise<Page | null> {
    const text = this.#texts.get(file);
    if (text === undefined) return this.#disk.page(file);
    let page = this.#given.get(file);
    if (page === undefined) {
      page = pageVersion(file, text);
      this.#given.set(file, page);
    }
    return page;
  }
}

/** Detect a folder's values, or null when it is not recognisably arc42. */
async function detect(
  folder: string,
  files: readonly string[],
  cache: PageCache,
): Promise<SetupRecord | null> {
  const found = new Map<ChapterKey, ChapterTarget>();
  const formats: Format[] = [];
  for (const name of files) {
    const page = await cache.read(path.join(folder, name));
    if (page === null) continue;
    for (const heading of page.headings) {
      const key = chapterOf(name, heading.text);
      if (key === null || found.has(key)) continue;
      found.set(key, { page: name, anchor: heading.anchor ?? chapterAnchor(key) });
      formats.push(page.format);
    }
  }
  const topChapters = [...found.keys()].filter((key) => !key.includes("."));
  if (!found.has("1") || topChapters.length < 2) return null;
  // The format of most chapters; of equal counts, the one listed first.
  const count = (format: Format): number => formats.filter((item) => item === format).length;
  const [first, ...others] = FORMATS;
  const format = others.reduce((best, other) => (count(other) > count(best) ? other : best), first);
  return withChapters(format.name, (key) => found.get(key) ?? "absent");
}

/** A Single-repo record in English with the given format and chapter map. */
function withChapters(
  format: SetupRecord["format"],
  entry: (key: ChapterKey) => ChapterTarget | "absent",
): SetupRecord {
  return {
    version: 1,
    mode: "single-repo",
    format,
    site: { kind: "plain" },
    language: "en",
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- one entry per chapter key
    chapters: Object.fromEntries(
      CHAPTER_KEYS.map((key) => [key, entry(key)]),
    ) as SetupRecord["chapters"],
    diagram_bridge: false,
  };
}

/** A unit, before its pages are read. */
interface Found {
  folder: string;
  record: SetupRecord;
  recordFile: RecordFile | null;
  /** Set for a detected unit inside an Antora component (`withAntoraCandidates`). */
  waitingForSetup?: WaitingForSetup;
}

/**
 * The detected units, with those inside an Antora component replaced by one candidate per
 * component (check-rules.md section 2, No Setup record): the component root is its folder,
 * its site is `antora`, and it waits for its Setup record.
 */
async function withAntoraCandidates(found: readonly Found[], root: string): Promise<Found[]> {
  const result: Found[] = [];
  const components = new Set<string>();
  for (const unit of found) {
    const component = unit.recordFile === null ? await componentEvidence(unit.folder, root) : null;
    if (component === null) {
      result.push(unit);
      continue;
    }
    if (components.has(component.root)) continue;
    components.add(component.root);
    const [first = ""] = component.files;
    result.push({
      folder: component.root,
      record: {
        ...withChapters(unit.record.format, () => "absent"),
        site: { kind: "antora", playbook: component.playbook },
      },
      recordFile: null,
      waitingForSetup: {
        evidence: component.files,
        at: { file: posix(path.relative(component.root, path.join(root, first))), line: 1 },
      },
    });
  }
  return result;
}

/** The unit in a folder: its record when it has one, else what detection recognises, else none. */
async function describe(
  folder: string,
  files: readonly string[],
  cache: PageCache,
): Promise<Found | null> {
  if (files.includes(RECORD_NAME)) {
    const recordFile = loadRecord(await readFile(path.join(folder, RECORD_NAME), "utf8"));
    const record =
      recordFile.valid ??
      (await detect(folder, files, cache)) ??
      withChapters(FORMATS[0].name, () => "absent");
    return { folder, record, recordFile };
  }
  const record = await detect(folder, files, cache);
  return record === null ? null : { folder, record, recordFile: null };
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

async function readUnit(
  root: string,
  found: Found,
  nested: readonly string[],
  cache: PageCache,
  site: UnitSite,
  repositories: Repositories,
): Promise<UnitBase> {
  const { folder, record, recordFile } = found;
  const pages = new Map<string, Page>();
  for (const { folder: directory, files } of await walk(folder, nested)) {
    for (const file of files) {
      const page = await cache.read(path.join(directory, file));
      if (page !== null) pages.set(posix(path.relative(folder, path.join(directory, file))), page);
    }
  }
  // The ADR folder's pages are the unit's pages too, also outside the unit folder.
  const adr = await readAdrFolder(folder, record.adr_pages, site, (file) => cache.read(file));
  for (const [name, page] of adr.pages) pages.set(name, page);
  const sorted = new Map([...pages].toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
  const chapterTargets = chapterTargetsOf(record, site);
  // Chapter-map targets may lie outside the walked pages; read them too.
  const targets = new Map<string, Page>();
  for (const { pageName } of chapterTargets) {
    if (sorted.has(pageName) || targets.has(pageName)) continue;
    const page = await cache.read(path.join(folder, pageName));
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
  const adrTemplateFile = await adrTemplateFileOf(folder, record, cache);
  const templateName =
    adrTemplateFile === null
      ? null
      : posix(path.relative(folder, path.resolve(folder, adrTemplateFile.path)));
  const adrPages = adrPagesOf(adr.pages, chapter("9"), templateName, site);
  const name = posix(path.relative(root, folder));
  // The style file decides which include is the style include (ADR 0029).
  const diagramSources = await readDiagramSources(folder, sorted, site);
  const extract = (isStyle: IsStyleTarget) =>
    [...sorted].map(([pageName, parsed]) =>
      extractDiagrams(pageName, parsed, isStyle, diagramSources),
    );
  const styleTarget = await site.styleTarget();
  const extracted = extract(styleTarget);
  const includes = await readIncludes(folder, sorted, site, (file) => cache.read(file));
  const siteAttributes = await site.attributes();
  return {
    name: name === "" ? "." : name,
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
    svgFiles: await svgFilesOf(folder),
    repository: await openRepository(
      folder,
      [...sorted.values()].flatMap(({ sourceBlocks }) =>
        sourceBlocks.filter(({ style }) => style.toLowerCase() !== "d2").map(({ text }) => text),
      ),
      repositories,
    ),
    entryStylesheet: {
      files: await readEntryFiles(folder, site.entryFolder),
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

/** Everything `openWorkspace` needs besides the working directory. */
export interface OpenOptions {
  cwd: string;
  /** Do not fetch other repositories: a target only a fetch reaches stays unverified. */
  offline: boolean;
  fetcher: Fetcher;
  /**
   * Loads D2.js (the real one unless a test stands in), which validates every D2 diagram. A
   * D2.js that cannot load is not an error here: it leaves the diagrams' checks `unavailable`.
   * `null`: validate no diagram (the `d2` subcommand validates what it rewrites itself).
   */
  d2?: D2Loader | null | undefined;
  /**
   * Pages read from a text in place of their file, by absolute path (another version of a
   * page, for `changes`); null: the page is read as absent. A page not on disk is not found.
   */
  pages?: ReadonlyMap<string, string | null> | undefined;
  /**
   * Read only the units that hold these files (absolute), each as `unitOf` finds it: every
   * unit is still found, so links between units resolve alike, but the others are not in the
   * workspace, nor among a unit's `adopters`. Without it every unit is read.
   */
  holding?: readonly string[] | undefined;
  /** What another workspace of the run already read; its own when absent. */
  disk?: OnDisk | undefined;
}

/** Find and read the units under `cwd` (all, or those `holding` asks for), with the other units its links and pointers reach. */
export async function openWorkspace({
  cwd,
  offline,
  fetcher,
  d2 = loadD2,
  pages = new Map(),
  holding,
  disk = new OnDisk(),
}: OpenOptions): Promise<Workspace> {
  const root = path.resolve(cwd);
  const cache = new PageCache(pages, disk);
  const walked = await walk(root);
  const found: Found[] = [];
  const recorded = walked.filter(({ files }) => files.includes(RECORD_NAME));
  for (const { folder, files } of recorded) {
    const unit = await describe(folder, files, cache);
    if (unit !== null) found.push(unit);
  }
  const detected: Found[] = [];
  // The folders in a unit with a record; `walked` is top-down, so a parent comes first.
  const inRecorded = new Set(recorded.map(({ folder }) => folder));
  for (const { folder, files } of walked) {
    if (inRecorded.has(folder) || inRecorded.has(path.dirname(folder))) {
      inRecorded.add(folder);
      continue;
    }
    const unit = await describe(folder, files, cache);
    if (unit !== null) detected.push(unit);
  }
  found.push(...(await withAntoraCandidates(detected, root)));
  // A pointer that names a folder of this run takes the first match in discovery order:
  // units with a Setup record before detected ones, each in folder order.
  const folders = found.map((unit) => unit.folder);
  found.sort((a, b) => compareFolders(a.folder, b.folder));
  const reach = new Reach({ offline, fetcher });
  const { repositories } = disk;
  const sites: SiteRun = { root, folders, reach, repositories };
  const session = d2 === null ? null : new D2Session(d2);
  const peers = new Map<string, Promise<DocumentationUnit | null>>();
  const run: Run = {
    root,
    cache,
    reach,
    folders,
    peer(folder) {
      let peer = peers.get(folder);
      if (peer === undefined) {
        peer = (async () => {
          const unit = await describe(folder, (await list(folder, [])).files, cache);
          if (unit === null) return null;
          const site = await openSite(unit, sites);
          const base = await readUnit(folder, unit, [], cache, site, repositories);
          const resolved = await resolvePeer(site, base);
          // Of another unit's diagrams, only the system's name in a System documentation's context diagram is read (CR-VIEW-01).
          const asked = base.record.mode === "system" ? firstOfContext(resolved) : undefined;
          const [read] = withAdopters([
            await withDiagramChecks(resolved, session, (diagram) => diagram === asked),
          ]);
          return read ?? null;
        })();
        peers.set(folder, peer);
      }
      return peer;
    },
  };
  try {
    const units: CheckedUnit[] = [];
    const asked = holding?.map((file) => unitOf(found, file));
    for (const unit of found) {
      if (asked?.includes(unit) === false) continue;
      const nested = folders.filter(
        (other) => other !== unit.folder && isWithin(other, unit.folder),
      );
      const site = await openSite(unit, sites);
      const resolved = await resolveUnit(
        run,
        site,
        await readUnit(root, unit, nested, cache, site, repositories),
      );
      units.push(await withDiagramChecks(resolved, session));
    }
    return Object.freeze({ units: Object.freeze(withAdopters(units)) });
  } finally {
    await session?.dispose();
    await reach.close();
  }
}

/**
 * The first D2 diagram of the unit's chapter 3: its context diagram, unless it stands in 3.2,
 * which only the readers of the chapter's form tell.
 */
function firstOfContext(unit: ResolvedUnit): Diagram | undefined {
  return unit.diagrams.find(
    (diagram) =>
      diagram.kind === "d2" &&
      atItsSource(unit, diagram) &&
      chapterAt(unit, diagram.page, diagram.line) === "3",
  );
}

/**
 * The units with the units of the run that share each of their adopted D2 files: by the
 * file's path, every unit whose `d2::` macros name it, in report order.
 */
function withAdopters(units: readonly CheckedUnit[]): DocumentationUnit[] {
  const byFile = new Map<string, Adopter[]>();
  for (const unit of units) {
    const files = new Set(
      unit.diagramSources.flatMap(({ read }) =>
        "file" in read ? [path.join(unit.folder, read.file)] : [],
      ),
    );
    for (const file of files) {
      const adopter = { unit: unit.name, effective: unit.diagramStyle.effective };
      byFile.set(file, [...(byFile.get(file) ?? []), adopter]);
    }
  }
  return units.map((unit) =>
    Object.freeze({
      ...unit,
      adopters: (file: string) => byFile.get(path.join(unit.folder, file)) ?? [],
    }),
  );
}

/**
 * The units that reference the adopted D2 file `file` of the unit, when their effective styles
 * differ, so the file cannot carry both (conventions-and-diagrams.md section 5, One file,
 * several pages); null when they agree, or while one of them is not decided.
 */
export function differingStyles(unit: DocumentationUnit, file: string): readonly Adopter[] | null {
  const adopters = unit.adopters(file);
  // Compared as CR-STY-09 compares a block: line for line, line endings aside.
  const texts = adopters.map(({ effective }) => effective?.lines.join("\n") ?? null);
  if (texts.includes(null)) return null;
  return new Set(texts).size > 1 ? adopters : null;
}
