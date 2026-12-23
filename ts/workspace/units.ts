/**
 * The units under a working directory, each opened when somebody asks for it (`Units`). An
 * opened unit is the same complete snapshot whichever question opened it: its links and its
 * System documentation resolved, its diagrams read by D2.js, and the other units that share
 * its adopted D2 files known, which are read for that when it has any.
 */
import path from "node:path";

import { d2Macros, loadD2, type D2Loader, type Diagram } from "../diagrams/index.js";
import { formatOf } from "../document/index.js";
import { chapterAt } from "./chapter-at.js";
import { atItsSource } from "./comment-files.js";
import { D2Session, withDiagramChecks } from "./diagram-checks.js";
import { compareFolders, describeAlone, Discovery, walk } from "./discovery.js";
import type { Fetcher } from "./fetcher.js";
import { Files, OnDisk } from "./files.js";
import { once, Reach } from "./reach.js";
import { nameOf, readUnit } from "./read-unit.js";
import { resolvePeer, resolveUnit, type Run } from "./resolve.js";
import { RECORD_NAME } from "./setup-record.js";
import { openSite } from "./sites/index.js";
import type { Adopter, DocumentationUnit, ResolvedUnit } from "./unit.js";

/** What `unitsUnder` needs. */
export interface UnitsOptions {
  /** The working directory. */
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
   * The files that are not read as on disk, by absolute path: their text in the version of the
   * working directory to open (a side of a write, for `changes`), null for a file it lacks.
   */
  files?: ReadonlyMap<string, string | null> | undefined;
  /** What another version of the working directory already read; its own when absent. */
  disk?: OnDisk | undefined;
}

/**
 * The units of one version of the working directory. A unit is opened once, however often it is
 * asked for. Lists are in report order (by folder), each unit once. Every call has stopped its
 * D2.js and dropped what it fetched before it settles, so there is nothing to close. A Setup
 * record that cannot be read throws only when its unit is opened.
 */
export interface Units {
  /** The innermost unit around `file` (absolute); null when none holds it. */
  holding(file: string): Promise<DocumentationUnit | null>;
  /** The units in exactly these folders (absolute); a folder that is none is left out. */
  at(folders: readonly string[]): Promise<readonly DocumentationUnit[]>;
  /** The units with a `d2::` macro whose target ends in the name of `file`, there or not. */
  naming(file: string): Promise<readonly DocumentationUnit[]>;
  /** Every unit. */
  all(): Promise<readonly DocumentationUnit[]>;
  /** The name of every unit, none opened: for a message that lists them. */
  names(): Promise<readonly string[]>;
}

/** The files the `d2::` macros of a unit's pages name, absolute. */
const adoptedFiles = (unit: ResolvedUnit): Set<string> =>
  new Set(
    unit.diagramSources.flatMap(({ read }) =>
      "file" in read ? [path.join(unit.folder, read.file)] : [],
    ),
  );

const adopterOf = (unit: ResolvedUnit): Adopter => ({
  unit: unit.name,
  effective: unit.diagramStyle.effective,
});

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

/** The units under `cwd`. Nothing is read before the first question. */
export function unitsUnder({
  cwd,
  offline,
  fetcher,
  d2 = loadD2,
  files = new Map(),
  disk = new OnDisk(),
}: UnitsOptions): Units {
  const root = path.resolve(cwd);
  const all = new Files(files, disk);
  const discovery = new Discovery(all, root);
  const { repositories } = disk;
  const linkedUnits = once<ResolvedUnit>();
  const units = once<DocumentationUnit>();
  const peers = once<DocumentationUnit | null>();

  /**
   * Which units may name a D2 file, without opening them: by the target of each `d2::` macro
   * the folders of the units with a page that holds it (`byTarget`), and the units whose record
   * names an ADR folder (`always`), because its pages may lie outside their unit.
   */
  const index = async (): Promise<{ byTarget: Map<string, Set<string>>; always: string[] }> => {
    const byTarget = new Map<string, Set<string>>();
    const always: string[] = [];
    const look = async (folder: string, file: string): Promise<void> => {
      const isRecord = file === RECORD_NAME;
      const blockMacros = formatOf(file)?.blockMacros ?? null;
      if (!isRecord && blockMacros === null) return;
      const text = (await all.text(path.join(folder, file))) ?? "";
      if (isRecord && text.includes("adr_pages")) always.push(folder);
      const macros = d2Macros({ blockMacros: blockMacros?.(text) ?? [] });
      const unit = macros.length === 0 ? null : await discovery.around(folder);
      if (unit === null) return;
      for (const { target } of macros) {
        byTarget.set(target, (byTarget.get(target) ?? new Set()).add(unit));
      }
    };
    const walked = await walk(all, root);
    await Promise.all(walked.flatMap((each) => each.files.map((file) => look(each.folder, file))));
    return { byTarget, always };
  };
  let indexed: ReturnType<typeof index> | null = null;

  /** The folders of the units that may name a D2 file called `name`, in report order. */
  const foldersNaming = async (name: string): Promise<string[]> => {
    const { byTarget, always } = await (indexed ??= index());
    const named = [...byTarget].flatMap(([target, folders]) =>
      target.endsWith(name) ? [...folders] : [],
    );
    return [...new Set([...named, ...always])].toSorted(compareFolders);
  };

  /** Answer one question, with a fetch and a D2.js of its own. */
  async function answer<T>(
    question: (open: {
      readonly linked: (folder: string) => Promise<ResolvedUnit>;
      readonly unit: (folder: string) => Promise<DocumentationUnit>;
      readonly naming: (file: string) => Promise<ResolvedUnit[]>;
    }) => Promise<T>,
  ): Promise<T> {
    const reach = new Reach({ offline, fetcher });
    const session = d2 === null ? null : new D2Session(d2);
    const run: Run = {
      root,
      files: all,
      discovery,
      reach,
      repositories,
      peer: (folder) =>
        peers(folder, async () => {
          const found = await describeAlone(folder, all);
          if (found === null) return null;
          const site = await openSite(found, run);
          const base = await readUnit(folder, found, new Set(), all, site, repositories);
          const resolved = await resolvePeer(site, base);
          // Of another unit's diagrams, only the system's name in a System documentation's context diagram is read (CR-VIEW-01).
          const asked = base.record.mode === "system" ? firstOfContext(resolved) : undefined;
          const own = adoptedFiles(resolved);
          return Object.freeze({
            ...(await withDiagramChecks(resolved, session, (diagram) => diagram === asked)),
            adopters: (file: string) =>
              own.has(path.join(folder, file)) ? [adopterOf(resolved)] : [],
          });
        }),
    };
    /** A unit read and resolved, before D2.js and the other units are asked. */
    const linked = (folder: string): Promise<ResolvedUnit> =>
      linkedUnits(folder, async () => {
        const found = await discovery.describe(folder);
        const nested = new Set(await discovery.below(folder));
        const site = await openSite(found, run);
        const base = await readUnit(root, found, nested, all, site, repositories);
        return resolveUnit(run, site, base);
      });
    const naming = async (file: string): Promise<ResolvedUnit[]> => {
      const name = path.basename(file);
      const may = await Promise.all((await foldersNaming(name)).map(linked));
      return may.filter((unit) => unit.diagramSources.some(({ target }) => target.endsWith(name)));
    };
    const unit = (folder: string): Promise<DocumentationUnit> =>
      units(folder, async () => {
        const resolved = await linked(folder);
        const byFile = new Map<string, readonly Adopter[]>();
        for (const file of adoptedFiles(resolved)) {
          const sharing = (await naming(file)).filter((other) => adoptedFiles(other).has(file));
          byFile.set(file, sharing.map(adopterOf));
        }
        return Object.freeze({
          ...(await withDiagramChecks(resolved, session)),
          adopters: (file: string) => byFile.get(path.join(folder, file)) ?? [],
        });
      });
    try {
      return await question({ linked, unit, naming });
    } finally {
      await session?.dispose();
      await reach.close();
    }
  }

  /** The units in `folders`, in their order; D2.js is asked about one after the other. */
  const open = (folders: readonly string[]): Promise<readonly DocumentationUnit[]> =>
    answer(async ({ linked, unit }) => {
      await Promise.all(folders.map(linked));
      const opened: DocumentationUnit[] = [];
      for (const folder of folders) opened.push(await unit(folder));
      return Object.freeze(opened);
    });

  return {
    async holding(file) {
      const folder = await discovery.around(path.dirname(file));
      return folder === null ? null : ((await open([folder]))[0] ?? null);
    },
    async at(folders) {
      const around = await Promise.all(folders.map((folder) => discovery.around(folder)));
      const found = new Set(folders.filter((folder, at) => around[at] === folder));
      return open([...found].toSorted(compareFolders));
    },
    naming: (file) =>
      answer(async ({ naming, unit }) => {
        const opened: DocumentationUnit[] = [];
        for (const { folder } of await naming(file)) opened.push(await unit(folder));
        return Object.freeze(opened);
      }),
    all: async () => open(await discovery.every()),
    names: async () => (await discovery.every()).map((folder) => nameOf(root, folder)),
  };
}
