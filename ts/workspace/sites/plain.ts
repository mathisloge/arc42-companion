/**
 * The plain Site: pages are read where the chapter map puts them, units are joined by
 * relative links and forge URLs, a Subsystem documentation names its System documentation
 * with the `system` pointer of its Setup record, and keeps a copy of the system's style file
 * beside its 1.4 page (ADR 0001, ADR 0006).
 *
 * A link leaves the unit when it is
 *
 * - a relative link that lands in the folder of another unit of the run;
 * - a forge URL into the System documentation's folder, from a Subsystem documentation;
 * - a forge URL in a level-1 entry of the System documentation's chapter 5, the only place
 *   where the system links down to a subsystem.
 *
 * Another unit is found, in this order: a unit of the run, the `system_checkout` of
 * `arc42.local.yml`, a shallow fetch of the pointer (check-rules.md section 2).
 */
import path from "node:path";

import { STYLE_FILE } from "../../diagrams/index.js";
import { anchorAt, FORMATS, type Page, type PageLink } from "../../document/index.js";
import { ENTRY, entryKindOf } from "../../entries/index.js";
import { followedStyle, readStyle, relativeInclude, type DiagramStyle } from "../diagram-style.js";
import { nearestMkdocs } from "../entry-stylesheet.js";
import {
  isDirectory,
  isWithin,
  percentDecoded,
  posix,
  sameRepo,
  splitTarget,
  SCHEME,
  URL_START,
} from "../paths.js";
import {
  fileBesidePage,
  found,
  inside,
  localCheckoutOf,
  once,
  systemUnit,
  type Outcome,
  type SystemOutcome,
} from "../reach.js";
import type { LeavingLink, SiteRun, SiteUnit, UnitSite } from "../site.js";
import { RECORD_NAME, type SetupRecord } from "../setup-record.js";

/**
 * The navigation page of a plain unit (`arc42-setup`, sites/plain.md section 3): `README`
 * with each page suffix, in lookup order (the registry's).
 */
const NAVIGATION_PAGES = FORMATS.flatMap(({ suffixes }) =>
  suffixes.map((suffix) => `README${suffix}`),
);

const FORGE = /^(?<repo>\w+:\/\/[^?#]+?)\/(?:-\/)?blob\/(?<branch>[^/?#]+)\/(?<path>[^?#]+)$/u;

/** How a plain link names the other unit. */
type Locator =
  /** A unit of this run, by its folder. */
  | { readonly kind: "folder"; readonly folder: string }
  /** A folder of a git repository at a branch; `path` is empty for the repository itself. */
  | {
      readonly kind: "pointer";
      readonly repo: string;
      readonly branch: string;
      readonly path: string;
    };

/** A leaving link before it is resolved. */
interface Classified {
  readonly locator: Locator;
  readonly page: string;
}

/** The style file of a plain unit: `diagram-style.d2` beside its 1.4 page. */
function styleFileOf(record: SetupRecord): string {
  const target = record.chapters["1.4"];
  return target === "absent"
    ? STYLE_FILE
    : path.posix.join(path.posix.dirname(target.page), STYLE_FILE);
}

/**
 * The repository path a link on a System documentation's page names, or null when it names
 * none. `systemFolder` is the System documentation's path in its repository (the pointer's
 * `path`). A forge URL names its path directly, a relative link is resolved from the page.
 */
function repoPath(systemFolder: string, pageName: string, target: string): string | null {
  const base = percentDecoded(splitTarget(target).base);
  const forge = FORGE.exec(base)?.groups?.["path"];
  if (forge !== undefined) return forge;
  if (base === "" || SCHEME.test(base) || base.startsWith("/")) return null;
  const here = path.posix.join(systemFolder, path.posix.dirname(pageName));
  return path.posix.normalize(path.posix.join(here, base));
}

export async function openPlainSite(unit: SiteUnit, run: SiteRun): Promise<UnitSite> {
  const { folder, record, recordFile } = unit;
  const checkout = await localCheckoutOf(run.files, folder, record);
  const resolved = once<Outcome>();
  const pointer = record.system ?? null;

  /** Find a repository folder: a unit of the run, a local checkout, a fetch. */
  async function inRepository(named: Extract<Locator, { kind: "pointer" }>): Promise<Outcome> {
    const subpath = named.path.replace(/^\/+|\/+$/gu, "");
    const here = run.folders.find(
      (other) => subpath !== "" && other !== folder && posix(other).endsWith(`/${subpath}`),
    );
    if (here !== undefined) return found(here);
    if (pointer !== null && sameRepo(named.repo, pointer.repo) && checkout.state === "folder") {
      return inside(checkout.folder, subpath, `the local checkout ${checkout.folder}`);
    }
    const fetched = await run.reach.fetch(named.repo, named.branch);
    if (fetched.state !== "found") return fetched;
    return inside(fetched.folder, subpath, `${named.repo} (branch ${named.branch})`);
  }

  function fromForge(page: Page, link: PageLink, target: string): Classified | null {
    const forge = FORGE.exec(target)?.groups;
    const [repo, branch, linked] = [forge?.["repo"], forge?.["branch"], forge?.["path"]];
    if (repo === undefined || branch === undefined || linked === undefined) return null;
    const file = percentDecoded(linked);
    if (pointer !== null && sameRepo(repo, pointer.repo)) {
      const systemFolder = `${pointer.path.replace(/^\/+|\/+$/gu, "")}/`;
      return file.startsWith(systemFolder)
        ? {
            locator: { kind: "pointer", repo, branch, path: pointer.path },
            page: file.slice(systemFolder.length),
          }
        : null;
    }
    const entry = anchorAt(page, link.line) ?? "";
    if (record.mode === "system" && entryKindOf(entry) === ENTRY.block) {
      return { locator: { kind: "pointer", repo, branch, path: "" }, page: file };
    }
    return null;
  }

  function fromRelative(pageName: string, base: string): Classified | null {
    const here = path.join(folder, path.dirname(pageName));
    const target = path.resolve(here, percentDecoded(base));
    const holding = run.folders.filter((other) => isWithin(target, other));
    // The innermost unit holds the link's target.
    const other = holding.toSorted(
      (a, b) => b.split(path.sep).length - a.split(path.sep).length,
    )[0];
    if (other === undefined || other === folder) return null;
    return {
      locator: { kind: "folder", folder: other },
      page: posix(path.relative(other, target)),
    };
  }

  function whereOf(locator: Locator): string {
    if (locator.kind === "pointer") return locator.repo;
    return isWithin(locator.folder, run.root)
      ? posix(path.relative(run.root, locator.folder))
      : locator.folder;
  }

  return {
    pageFile: (target) => target.page,

    styleTarget: () => Promise.resolve((include) => include.endsWith(STYLE_FILE)),

    resolveTarget: (page, target, isThere = (file) => run.files.isFile(file)) =>
      fileBesidePage(folder, page, target, isThere),

    async adrFolder(named) {
      const pages = path.resolve(folder, named);
      return { named, pages, shown: `folder ${named}`, exists: await isDirectory(pages) };
    },

    linkedPage(page, target) {
      const { base } = splitTarget(target);
      if (base === "") return page;
      if (SCHEME.test(base) || base.startsWith("/")) return null;
      return path.posix.normalize(path.posix.join(path.posix.dirname(page), percentDecoded(base)));
    },

    leavingLink(pageName, page, link): LeavingLink | null {
      const { base, anchor } = splitTarget(link.target);
      let classified: Classified | null = null;
      if (URL_START.test(base)) classified = fromForge(page, link, base);
      else if (base !== "" && !SCHEME.test(base) && !base.startsWith("/")) {
        classified = fromRelative(pageName, base);
      }
      if (classified === null) return null;
      const { locator } = classified;
      return {
        page: classified.page,
        pageLabel: classified.page,
        anchor,
        where: whereOf(locator),
        reach: () =>
          locator.kind === "folder"
            ? Promise.resolve(found(locator.folder))
            : resolved(JSON.stringify(locator), () => inRepository(locator)),
      };
    },

    title(page) {
      // The navigation page's level-1 heading, where arc42-setup writes the unit's title.
      for (const name of NAVIGATION_PAGES) {
        const heading = page(name)?.headings.find(({ level }) => level === 1);
        if (heading !== undefined) {
          return Promise.resolve({ text: heading.text, file: name, line: heading.line });
        }
      }
      return Promise.resolve(null);
    },

    async findSystem(): Promise<SystemOutcome | null> {
      if (record.mode !== "subsystem" || pointer === null) return null;
      const reached = await inRepository({ kind: "pointer", ...pointer });
      const outcome =
        reached.state === "found"
          ? await systemUnit(run.files, reached.folder, pointer.path)
          : reached;
      const field = outcome.state === "missing" ? outcome.field : "repo";
      const line = recordFile?.lineOf("system", field) ?? 1;
      return { outcome, file: RECORD_NAME, line };
    },

    leadsHere(systemPage, target, ownPages): boolean {
      const file = pointer === null ? null : repoPath(pointer.path, systemPage, target);
      if (file === null) return false;
      const slash = file.lastIndexOf("/");
      if (slash >= 0) return posix(folder).endsWith(`/${file.slice(0, slash)}`);
      return ownPages.has(file); // the subsystem sits at its repository's root
    },

    async loadStyle(_diagrams, link): Promise<DiagramStyle> {
      const file = styleFileOf(record);
      const own = await readStyle(run.files, folder, file);
      const system = link?.reach.state === "reached" ? link.reach.unit : null;
      const systemStyle =
        system === null
          ? null
          : await readStyle(run.files, system.folder, styleFileOf(system.record));
      const followed = followedStyle(
        record,
        {
          own: {
            kind: "file",
            file,
            shown: posix(path.relative(run.root, path.join(folder, file))),
            style: own,
          },
          system: systemStyle,
          absentPartial: null,
        },
        link === null
          ? null
          : {
              reach: link.reach,
              checkoutNoFolder: checkout.state === "no-folder" ? checkout.value : null,
              repositories: pointer === null ? [] : [pointer.repo],
            },
      );
      const { style } = followed;
      return {
        ...followed,
        sharing: { kind: "copy", own, system: systemStyle },
        includeLine: (page) => (style?.file == null ? null : relativeInclude(page, style.file)),
      };
    },

    entryFolder: path.posix.dirname(styleFileOf(record)).replace(/^\.$/u, ""),

    buildFile: () => nearestMkdocs(run.files, folder, run.root, run.repositories),

    // Only a page's header sets attributes: a plain Site renders each file on its own.
    attributes: () => Promise.resolve({ hard: new Map(), soft: new Map() }),

    renders: () => true,

    pageReference: (from, to) => path.posix.relative(path.posix.dirname(from), to),
  };
}
