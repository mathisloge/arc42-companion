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

import { d2Includes, type Diagram } from "../../diagrams/index.js";
import {
  followedStyle,
  readStyle,
  type DiagramStyle,
  type MissingPartial,
  type OwnStyle,
  type StyleRead,
} from "../diagram-style.js";
import { namesStylesheet, type BuildFile } from "../entry-stylesheet.js";
import { isDirectory, posix, sameRepo, splitTarget, URL_START } from "../paths.js";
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
/** The `diagram_style` earlier versions wrote for "no style file yet"; it names no partial (ADR 0029). */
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

/**
 * The partial a target names. Without a component, a target without a module is in the
 * module of the page it is written on (`pageModule`); with one (`shop::partial$x`), in
 * that component's ROOT module, as Antora resolves it.
 */
function partialOf(target: string, pageModule = ROOT_MODULE): PartialTarget {
  const family = FAMILY.exec(target);
  const at = family?.index ?? -1;
  const head = at < 0 ? target : target.slice(0, at);
  const name = family === null ? "" : target.slice(at + family[0].length);
  const parts = head.replace(/:$/u, "").split(":");
  const [component, module] = parts.length === 1 ? [null, parts[0]] : [parts[0], parts[1]];
  return {
    component: component === undefined || component === "" ? null : component,
    module:
      module !== undefined && module !== ""
        ? module
        : component !== null && component !== undefined && component !== ""
          ? ROOT_MODULE
          : pageModule,
    family: `${family?.[1] ?? "partial"}s`,
    name,
  };
}

/** The partial's path relative to its component's folder. */
const partialFile = ({ module, family, name }: PartialTarget): string =>
  path.posix.join("modules", module, family, name);

/** The style file of a component, the partial `<name>` pinned to its ROOT module (ADR 0029). */
const stylePartial = (name: string): string => `${ENTRY_FOLDER}/${name}`;

/**
 * The style partial a unit's diagrams include, as a Setup record names it: the unit's own
 * `diagram_style`, or a Subsystem documentation's System documentation's, in the system's
 * component (`component`; null for the unit's own). `name` is null while the record names
 * none: no field (`unrecorded`), or `none`.
 */
interface RecordedStyle {
  readonly component: string | null;
  readonly name: string | null;
  readonly unrecorded: boolean;
}

/** The style partial `record` names, in `component`. */
const recordedIn = (record: SetupRecord, component: string | null): RecordedStyle => ({
  component,
  name: recordedName(record),
  unrecorded: record.diagram_style === undefined,
});

/** The partial a Setup record's `diagram_style` names; null when it names none, `none` included. */
function recordedName(record: SetupRecord): string | null {
  const name = record.diagram_style;
  return name === undefined || name === NO_STYLE_FILE ? null : name;
}

/** The one `.d2` partial the unit's D2 diagrams include, by name; null when not exactly one. */
function onlyIncluded(diagrams: readonly Diagram[]): string | null {
  const names = new Set(
    diagrams.flatMap((diagram) =>
      d2Includes(diagram)
        .filter(({ target }) => target.includes(PARTIAL))
        .map(({ target }) => partialOf(target).name),
    ),
  );
  const [only] = names;
  return names.size === 1 && only !== undefined ? only : null;
}

/** The unit's own style file as its record names it (check-rules.md, STY). */
function ownStyleOf(
  record: SetupRecord,
  diagrams: readonly Diagram[],
  shown: (file: string) => string,
): OwnStyle {
  if (record.mode === "subsystem") return { kind: "system" };
  if (record.diagram_style === NO_STYLE_FILE) return { kind: "recorded-none" };
  const name = recordedName(record);
  return name === null
    ? { kind: "unrecorded", included: onlyIncluded(diagrams) }
    : { kind: "file", file: stylePartial(name), shown: shown(stylePartial(name)), style: null };
}

export async function openAntoraSite(unit: SiteUnit, run: SiteRun): Promise<UnitSite> {
  const { folder, record } = unit;
  const own = await componentName(run.files, folder);
  const written = record.site.playbook;
  const playbook = written === undefined || written === null ? null : path.resolve(folder, written);
  const checkout = await localCheckoutOf(run.files, folder, record);
  const located = once<Outcome>();
  const readOnce = once<Source[]>();
  const heldOnce = once<Held | null>();
  const systemOnce = once<SystemOutcome | null>();
  const recordedOnce = once<RecordedStyle | null>();

  /** The playbook's content sources, read once. */
  const sources = (): Promise<Source[]> =>
    readOnce("", () =>
      playbook === null ? Promise.resolve([]) : playbookSources(run.files, playbook),
    );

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
          if ((await systemUnit(run.files, start, path.basename(start))).state === "found") {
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
        else if ((await componentName(run.files, candidate)) === name) return found(candidate);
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
    isThere: (file: string) => Promise<boolean> = (file) => run.files.isFile(file),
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

  /**
   * Look through the playbook's other sources for a System documentation. A checkout that
   * names a folder decides before any fetch: the system is in it, or missing. Decided once.
   */
  const findSystem = (): Promise<SystemOutcome | null> =>
    systemOnce("", async () => {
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
          const system = await systemUnit(run.files, candidate, path.basename(candidate));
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
    });

  /**
   * The style partial the unit's diagrams include, as the records name it (ADR 0029): its
   * own `diagram_style`, or a Subsystem documentation's System documentation's, in the
   * system's component, from the record `findSystem` read; null while the system or its
   * component is not found.
   */
  const recordedStyle = (): Promise<RecordedStyle | null> =>
    recordedOnce("", async () => {
      if (record.mode !== "subsystem") return recordedIn(record, null);
      const system = await findSystem();
      if (system?.outcome.state !== "found") return null;
      const systemComponent = await componentName(run.files, system.outcome.folder);
      return systemComponent === null ? null : recordedIn(system.outcome.record, systemComponent);
    });

  /** Whether a target on a page names the recorded partial, in the ROOT module (ADR 0029). */
  const isRecorded = (recorded: RecordedStyle | null) => (target: string, page: string) => {
    if (recorded?.name == null) return false;
    const partial = partialOf(target, FILE_MODULE.exec(page)?.[1]);
    const named = partial.component === own ? null : partial.component;
    return (
      partial.family === "partials" &&
      partial.module === ROOT_MODULE &&
      partial.name === recorded.name &&
      named === recorded.component
    );
  };

  return {
    pageFile(target) {
      const colon = target.page.lastIndexOf(":");
      return modulePage(colon < 0 ? "" : target.page.slice(0, colon), target.page.slice(colon + 1));
    },

    async styleTarget() {
      return isRecorded(await recordedStyle());
    },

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
      if (URL_START.test(base)) return Promise.resolve(null);
      const parts = base.split(":");
      const [id = "", module = "", page = ""] = parts;
      if (parts.length !== XREF_PARTS || !page.endsWith(".adoc")) return Promise.resolve(null);
      const name = componentOf(id);
      if (name === "" || name === own) return Promise.resolve(null);
      return Promise.resolve({
        page: modulePage(module, page),
        pageLabel: module === "" || module === ROOT_MODULE ? page : `${module}:${page}`,
        anchor,
        where: `component ${name}`,
        reach: () => component(name),
      });
    },

    findSystem,

    leadsHere(_systemPage, target) {
      const parts = splitTarget(target).base.split(":");
      return parts.length === XREF_PARTS && componentOf(parts[0] ?? "") === own;
    },

    async loadStyle(diagrams, link): Promise<DiagramStyle> {
      const recorded = await recordedStyle();
      const ownFile = ownStyleOf(record, diagrams, (file) =>
        posix(path.relative(run.root, path.join(folder, file))),
      );
      const ownRead: OwnStyle =
        ownFile.kind === "file"
          ? { ...ownFile, style: await readStyle(run.files, folder, ownFile.file) }
          : ownFile;
      const system = link?.reach.state === "reached" ? link.reach.unit : null;
      let systemStyle: StyleRead["system"] = null;
      let absentPartial = null;
      if (system !== null) {
        // The partial the system's record names, as `styleTarget` matches it; `none` names none.
        const named = recorded?.name ?? null;
        systemStyle =
          named !== null
            ? await readStyle(run.files, system.folder, stylePartial(named))
            : recorded?.unrecorded === true
              ? "unrecorded"
              : null;
        if (systemStyle === null) {
          absentPartial =
            diagrams.find(({ styleInclude }) => styleInclude !== null)?.styleInclude?.target ??
            null;
        }
      }
      const missingPartials: MissingPartial[] = [];
      for (const diagram of diagrams) {
        const target = diagram.styleInclude?.target ?? null;
        if (target === null) continue;
        const resolved = await resolveTarget(diagram.page, target);
        if (resolved.state === "missing") missingPartials.push({ diagram, target });
      }
      const remote = (await sources()).filter(({ local }) => !local).map(({ url }) => url);
      const followed = followedStyle(
        record,
        { own: ownRead, system: systemStyle, absentPartial },
        link === null
          ? null
          : {
              reach: link.reach,
              checkoutNoFolder: checkout.state === "no-folder" ? checkout.value : null,
              repositories: [...new Set(remote)],
            },
      );
      return {
        ...followed,
        sharing: { kind: "partial", missingPartials },
        // The recorded partial, from a page of ROOT, of another module or of a subsystem.
        includeLine: (page) => {
          if (followed.style === null || recorded?.name == null) return null;
          const module = FILE_MODULE.exec(page)?.[1] ?? ROOT_MODULE;
          const head =
            recorded.component !== null
              ? `${recorded.component}:${ROOT_MODULE}:`
              : module === ROOT_MODULE
                ? ""
                : `${ROOT_MODULE}:`;
          return `include::${head}${PARTIAL}${recorded.name}[]`;
        },
      };
    },

    async title() {
      const title = await componentTitle(run.files, folder);
      return title === null ? null : { ...title, file: "antora.yml" };
    },

    entryFolder: ENTRY_FOLDER,

    async attributes() {
      const declared = await asciidocAttributes(run.files, path.join(folder, "antora.yml"));
      const site = await asciidocAttributes(run.files, playbook);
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
      const references = await supplementalFilesName(run.files, playbook, namesStylesheet);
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
