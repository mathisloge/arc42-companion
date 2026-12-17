/**
 * The Antora Site: a playbook builds the units of a system into one site (ADR 0001). A unit
 * is an Antora component (`antora.yml`); a chapter page sits in a module's `pages/` folder;
 * units are joined by `xref:`s that name another component; a Subsystem documentation finds
 * its System documentation among its playbook's content sources; and the diagrams include
 * the style file as a partial, a Subsystem documentation's the system component's (ADR 0006).
 *
 * Another unit is found, in this order: a local content source of the playbook, then a
 * remote one read from a Subsystem documentation's `system_checkout`, then a shallow fetch of
 * a remote one (check-rules.md section 2). The checkout stands in for the repository of the
 * first remote source that leads to the System documentation in it, for every lookup of the
 * run (documentation-structure.md section 2, Local record).
 */
import path from "node:path";

import { d2Includes, STYLE_FILE, type Diagram, type IsStyleTarget } from "../../diagrams/index.js";
import {
  followedStyle,
  readStyle,
  type DiagramStyle,
  type MissingPartial,
} from "../diagram-style.js";
import { namesStylesheet, type BuildFile } from "../entry-stylesheet.js";
import { isDirectory, isFile, posix, sameRepo, splitTarget, URL_START } from "../paths.js";
import {
  fileBesidePage,
  found,
  localCheckoutOf,
  missing,
  once,
  systemUnit,
  type Outcome,
  type ResolvedTarget,
  type SystemOutcome,
} from "../reach.js";
import type { SiteRun, SiteUnit, UnitSite } from "../site.js";
import type { SetupRecord } from "../setup-record.js";
import type { Unverified } from "../unit.js";
import {
  asciidocAttributes,
  componentName,
  componentTitle,
  playbookSources,
  startFolders,
  supplementalFilesName,
  type Source,
} from "./antora-files.js";

/** `component:module:page` */
const XREF_PARTS = 3;
/** The module of a page path, `modules/<module>/pages/…`. */
const PAGE_MODULE = /^modules\/([^/]+)\/pages\//u;
/** A page path, `modules/<module>/pages/<page>`; none of its parts hidden (`_` or `.` first). */
const PAGE_PATH = /^modules\/([^/]+)\/pages\/((?:[^/_.][^/]*\/)*[^/_.][^/]*)$/u;
/** The module of a file of any family, `modules/<module>/…`. */
const FILE_MODULE = /^modules\/([^/]+)\//u;
/** The module Antora names `ROOT`, which a page id leaves out. */
const ROOT_MODULE = "ROOT";
const PARTIAL = "partial$";
/** The `diagram_style` that records "no style file yet" (documentation-structure.md section 2). */
const NO_STYLE_FILE = "none";
/** The resource families an include target can name, `partial$` and `example$`. */
const FAMILY = /(partial|example)\$/u;
/** Where a component keeps its style file and entry stylesheet. */
const ENTRY_FOLDER = "modules/ROOT/partials";

/**
 * An Antora include target `[component:][module:]partial$<file>` (or `example$`); component
 * null when the target names none.
 */
interface PartialTarget {
  readonly component: string | null;
  readonly module: string;
  /** The family's folder, `partials` or `examples`. */
  readonly family: string;
  readonly name: string;
}

/** Which D2 include is the style include, and where the style file is. */
interface StyleChoice {
  readonly isStyle: IsStyleTarget;
  /** The style file relative to the folder of the component that holds it; null while undecided. */
  readonly file: string | null;
  /** The include target of the style file; null while undecided. */
  readonly include: string | null;
  /** See `StyleSharing`'s `undecided`. */
  readonly undecided: readonly string[] | null;
}

/** The repository a `system_checkout` stands in for, and the checkout. */
interface Held {
  /** The checkout's folder, absolute. */
  readonly folder: string;
  /** The `url` of the remote content source that leads to the System documentation in it. */
  readonly url: string;
}

/** A page's path in its component: `modules/<module>/pages/<page>`, `ROOT` when no module is named. */
function modulePage(module: string, page: string): string {
  return `modules/${module === "" ? ROOT_MODULE : module}/pages/${page}`;
}

/** The component an xref's page id names, without its version (`version@component`). */
function componentOf(id: string): string {
  return id.slice(id.lastIndexOf("@") + 1);
}

/** The partial a target names; `module` is the module of the page it is written on, the default. */
function partialOf(target: string, pageModule = ROOT_MODULE): PartialTarget {
  const family = FAMILY.exec(target);
  const at = family?.index ?? -1;
  const head = at < 0 ? target : target.slice(0, at);
  const name = family === null ? "" : target.slice(at + family[0].length);
  const parts = head.replace(/:$/u, "").split(":");
  const [component, module] = parts.length === 1 ? [null, parts[0]] : [parts[0], parts[1]];
  return {
    component: component === undefined || component === "" ? null : component,
    module: module === undefined || module === "" ? pageModule : module,
    family: `${family?.[1] ?? "partial"}s`,
    name,
  };
}

/** The partial's path relative to its component's folder. */
const partialFile = ({ module, family, name }: PartialTarget): string =>
  path.posix.join("modules", module, family, name);

/** The target of every D2 include in the diagrams, the style include first within each. */
function includeTargets(diagrams: readonly Diagram[]): string[] {
  return diagrams.flatMap((diagram) => d2Includes(diagram).map(({ target }) => target));
}

/** The style choice of a unit whose style include target is `include`. */
function choiceOf(include: string, isStyle: IsStyleTarget): StyleChoice {
  return { isStyle, file: partialFile(partialOf(include)), include, undecided: null };
}

/**
 * The unit's style partial: the one the Setup record's `diagram_style` names, none for the
 * reserved `none` (no style file yet: the unit is held to no style); without that
 * field, the one `.d2` partial the diagrams include, whatever its name, and
 * `modules/ROOT/partials/diagram-style.d2` when the unit has no D2 diagram. Diagrams that
 * include several different partials, or none, leave it undecided (CR-STY-16).
 */
function chooseStyle(record: SetupRecord, diagrams: readonly Diagram[]): StyleChoice {
  const partials = [
    ...new Set(includeTargets(diagrams).filter((target) => target.includes(PARTIAL))),
  ];
  const recorded = record.diagram_style;
  if (recorded === NO_STYLE_FILE)
    return { isStyle: () => false, file: null, include: null, undecided: null };
  if (recorded !== undefined) {
    const isStyle = (target: string): boolean => partialOf(target).name === recorded;
    return choiceOf(partials.find(isStyle) ?? `${PARTIAL}${recorded}`, isStyle);
  }
  const [only] = partials;
  if (partials.length === 1 && only !== undefined) {
    return choiceOf(only, (target) => target === only);
  }
  if (partials.length === 0 && !diagrams.some((diagram) => diagram.kind === "d2")) {
    const fallback = `${PARTIAL}${STYLE_FILE}`;
    return choiceOf(fallback, (target) => target === fallback);
  }
  const names = [...new Set(partials.map((target) => partialOf(target).name))].toSorted();
  return { isStyle: () => false, file: null, include: null, undecided: names };
}

export async function openAntoraSite(unit: SiteUnit, run: SiteRun): Promise<UnitSite> {
  const { folder, record } = unit;
  const own = await componentName(folder);
  const written = record.site.playbook;
  const playbook = written === undefined || written === null ? null : path.resolve(folder, written);
  const checkout = await localCheckoutOf(folder, record);
  const located = once<Outcome>();
  const readOnce = once<Source[]>();
  const heldOnce = once<Held | null>();

  /** The playbook's content sources, read once. */
  const sources = (): Promise<Source[]> =>
    readOnce("", () => (playbook === null ? Promise.resolve([]) : playbookSources(playbook)));

  /**
   * What `system_checkout` stands in for: the first remote content source, in playbook order,
   * whose start paths, resolved in the checkout, lead to a unit with `mode: system`; null when
   * the checkout names no folder or no remote source leads there. Decided once.
   */
  const held = (): Promise<Held | null> =>
    heldOnce("", async () => {
      if (checkout.state !== "folder") return null;
      for (const source of (await sources()).filter(({ local }) => !local)) {
        for (const start of await startFolders(checkout.folder, source.startPaths)) {
          if (start === folder) continue;
          if ((await systemUnit(start, path.basename(start))).state === "found") {
            return { folder: checkout.folder, url: source.url };
          }
        }
      }
      return null;
    });

  /** The root folder of a local content source; a remote one is fetched. */
  async function sourceRoot(source: Source): Promise<Outcome> {
    if (!source.local || playbook === null) return run.reach.fetch(source.url, source.branch);
    const root = path.resolve(path.dirname(playbook), source.url);
    return (await isDirectory(root)) ? found(root) : missing(`${source.url} does not exist`);
  }

  /**
   * The folders of the playbook's content sources, in the resolution order: the local sources
   * where they are; the remote sources of the repository the checkout stands in for, read
   * from it; then, unless `fetch` is false, the other remote sources, fetched.
   */
  async function* sourceFolders(
    fetch = true,
  ): AsyncGenerator<{ source: Source; folder: string | Unverified }> {
    const checkedOut = await held();
    const inCheckout = (source: Source): boolean =>
      checkedOut !== null && !source.local && sameRepo(source.url, checkedOut.url);
    const all = await sources();
    const ordered = [
      ...all.filter(({ local }) => local),
      ...all.filter(inCheckout),
      ...(fetch ? all.filter((source) => !source.local && !inCheckout(source)) : []),
    ];
    for (const source of ordered) {
      const root =
        checkedOut !== null && inCheckout(source)
          ? found(checkedOut.folder)
          : await sourceRoot(source);
      if (root.state === "unverified") yield { source, folder: root };
      else if (root.state === "found") {
        for (const start of await startFolders(root.folder, source.startPaths)) {
          yield { source, folder: start };
        }
      }
    }
  }

  /** Find a component among the content sources of the unit's playbook. */
  function component(name: string): Promise<Outcome> {
    return located(name, async () => {
      let unreached: Unverified | null = null;
      for await (const { folder: candidate } of sourceFolders()) {
        if (typeof candidate !== "string") unreached ??= candidate;
        else if ((await componentName(candidate)) === name) return found(candidate);
      }
      return (
        unreached ?? {
          state: "unverified",
          target: `component ${name}`,
          reason: "not in the playbook's content sources",
        }
      );
    });
  }

  /**
   * The file a target on `page` names: a partial `[component:][module:]partial$<file>` (or
   * an `example$`), in the module of the file it is written in unless it names one; any
   * other target relative to that file. A partial of a component the playbook's sources do
   * not reach is unverified.
   */
  async function resolveTarget(
    page: string,
    target: string,
    isThere: (file: string) => Promise<boolean> = isFile,
  ): Promise<ResolvedTarget> {
    if (!FAMILY.test(target)) return fileBesidePage(folder, page, target, isThere);
    const pageModule = FILE_MODULE.exec(page)?.[1];
    const partial = partialOf(target, pageModule);
    let base = folder;
    if (partial.component !== null && partial.component !== own) {
      const outcome = await component(partial.component);
      if (outcome.state === "unverified") return outcome;
      if (outcome.state === "missing") {
        return {
          state: "unverified",
          target: `component ${partial.component}`,
          reason: outcome.reason,
        };
      }
      base = outcome.folder;
    }
    const file = path.join(base, partialFile(partial));
    return (await isThere(file))
      ? { state: "found", file }
      : { state: "missing", reason: `${partialFile(partial)} does not exist` };
  }

  return {
    pageFile(target) {
      const colon = target.page.lastIndexOf(":");
      return modulePage(colon < 0 ? "" : target.page.slice(0, colon), target.page.slice(colon + 1));
    },

    styleTarget: (diagrams) => chooseStyle(record, diagrams).isStyle,

    resolveTarget,

    /** `<module>` is that module's `pages/` folder, `<module>/<folder>` a folder inside it. */
    async adrFolder(named) {
      const slash = named.indexOf("/");
      const module = slash < 0 ? named : named.slice(0, slash);
      const inner = slash < 0 ? "" : named.slice(slash + 1);
      const pages = path.join(folder, modulePage(module, inner));
      if (!(await isDirectory(path.join(folder, "modules", module)))) {
        return { named, pages, shown: `module ${module}`, exists: false };
      }
      return inner === ""
        ? { named, pages, shown: `module ${module}`, exists: true }
        : {
            named,
            pages,
            shown: `folder ${inner} in module ${module}`,
            exists: await isDirectory(pages),
          };
    },

    linkedPage(page, target) {
      const { base } = splitTarget(target);
      if (base === "") return page;
      if (URL_START.test(base)) return null;
      const parts = base.split(":");
      if (parts.length > XREF_PARTS) return null;
      const name = parts.at(-1) ?? "";
      const [id, module] = parts.length === XREF_PARTS ? parts : [null, parts.at(-2)];
      if (id != null && componentOf(id) !== own) return null;
      return modulePage(module ?? PAGE_MODULE.exec(page)?.[1] ?? ROOT_MODULE, name);
    },

    leavingLink(_pageName, _page, link) {
      const { base, anchor } = splitTarget(link.target);
      if (URL_START.test(base)) return null;
      const parts = base.split(":");
      const [id = "", module = "", page = ""] = parts;
      if (parts.length !== XREF_PARTS || !page.endsWith(".adoc")) return null;
      const name = componentOf(id);
      if (name === "" || name === own) return null;
      return {
        page: modulePage(module, page),
        pageLabel: module === "" || module === ROOT_MODULE ? page : `${module}:${page}`,
        anchor,
        where: `component ${name}`,
        reach: () => component(name),
      };
    },

    /**
     * Look through the playbook's other sources for a System documentation. A checkout that
     * names a folder decides before any fetch: the system is in it, or missing.
     */
    async findSystem(): Promise<SystemOutcome | null> {
      if (record.mode !== "subsystem") return null;
      const file = written ?? "";
      let unreached: { folder: Unverified; line: number } | null = null;
      let firstOther: number | null = null;
      for await (const { source, folder: candidate } of sourceFolders(
        checkout.state !== "folder",
      )) {
        if (typeof candidate !== "string") {
          unreached ??= { folder: candidate, line: source.line };
        } else if (candidate !== folder) {
          firstOther ??= source.line;
          const system = await systemUnit(candidate, path.basename(candidate));
          if (system.state === "found") return { outcome: system, file, line: source.line };
        }
      }
      if (unreached !== null) return { outcome: unreached.folder, file, line: unreached.line };
      // The checkout is to blame only when a remote source was tried in it.
      const remote = (await sources()).find(({ local }) => !local);
      if (checkout.state === "folder" && remote !== undefined) {
        return {
          outcome: missing(
            `${checkout.folder} holds no unit with mode system at the start paths of the playbook's remote content sources`,
          ),
          file,
          line: remote.line,
        };
      }
      return {
        outcome: missing(`no content source of ${file} leads to a unit with mode system`),
        file,
        line: firstOther ?? 1,
      };
    },

    leadsHere(_systemPage, target) {
      const parts = splitTarget(target).base.split(":");
      return parts.length === XREF_PARTS && componentOf(parts[0] ?? "") === own;
    },

    async loadStyle(diagrams, link): Promise<DiagramStyle> {
      const choice = chooseStyle(record, diagrams);
      const named = choice.include === null ? null : partialOf(choice.include).component;
      const inSystem = named !== null && named !== own;
      const ownStyle = inSystem ? null : await readStyle(folder, choice.file);
      const system = link?.reach.state === "reached" ? link.reach.unit : null;
      let systemStyle = null;
      let absentPartial = null;
      if (system !== null) {
        const partOfSystem = inSystem && named === (await componentName(system.folder));
        const file = partOfSystem ? choice.file : chooseStyle(system.record, []).file;
        systemStyle = await readStyle(system.folder, file);
        if (partOfSystem && systemStyle === null) absentPartial = choice.include;
      }
      const missingPartials: MissingPartial[] = [];
      if (choice.include !== null) {
        for (const diagram of diagrams) {
          const target = diagram.styleInclude?.target ?? null;
          if (target === null) continue;
          const resolved = await resolveTarget(diagram.page, target);
          if (resolved.state === "missing") missingPartials.push({ diagram, target });
        }
      }
      const { include, undecided } = choice;
      const remote = (await sources()).filter(({ local }) => !local).map(({ url }) => url);
      const followed = followedStyle(
        record,
        {
          own: ownStyle,
          // A system that records `diagram_style: none` has no style file, and that is no gap.
          system:
            systemStyle === null && system?.record.diagram_style === NO_STYLE_FILE
              ? "none"
              : systemStyle,
          decided: undecided === null,
          absentPartial,
        },
        link === null
          ? null
          : {
              reach: link.reach,
              checkoutNoFolder: checkout.state === "no-folder" ? checkout.value : null,
              repositories: [...new Set(remote)],
            },
      );
      const { style } = followed;
      return {
        ...followed,
        sharing: { kind: "partial", include, undecided, missingPartials },
        // The style file is a partial, named by the include it decided; none while undecided.
        includeLine: () =>
          style?.file == null || include === null ? null : `include::${include}[]`,
      };
    },

    async title() {
      const title = await componentTitle(folder);
      return title === null ? null : { ...title, file: "antora.yml" };
    },

    entryFolder: ENTRY_FOLDER,

    async attributes() {
      const declared = await asciidocAttributes(path.join(folder, "antora.yml"));
      const site = await asciidocAttributes(playbook);
      // Set hard, the playbook's win; set soft, the component's (documentation-structure.md section 6).
      return {
        hard: new Map([...declared.hard, ...site.hard]),
        soft: new Map([...site.soft, ...declared.soft]),
      };
    },

    renders: (file) => PAGE_PATH.test(file),

    pageReference(from, to) {
      const target = PAGE_PATH.exec(to);
      if (target === null) return to;
      const [, module = ROOT_MODULE, page = ""] = target;
      return module === (PAGE_MODULE.exec(from)?.[1] ?? ROOT_MODULE) ? page : `${module}:${page}`;
    },

    async buildFile(): Promise<BuildFile | null> {
      if (playbook === null) return null;
      const references = await supplementalFilesName(playbook, namesStylesheet);
      return references === null
        ? null
        : {
            shown: posix(path.relative(run.root, playbook)),
            field: "ui.supplemental_files",
            references,
          };
    },
  };
}
