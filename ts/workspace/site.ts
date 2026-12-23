/**
 * The Site seam: how a documentation unit is published and joined to the other units of
 * its system (GLOSSARY.md, ADR 0001). Plain and Antora are its two adapters
 * (`sites/plain.ts`, `sites/antora.ts`); one system uses one Site for all its units.
 *
 * A Site answers only what differs between Sites: where a chapter page sits, where an include
 * or macro target leads (`partial$…` or a path relative to the page), which D2
 * include is the style include, which links leave the unit and where they lead, where a
 * Subsystem documentation's System documentation is, which links of the System
 * documentation lead to the unit, how the diagram style is shared, where the entry
 * stylesheet sits and which build file should reference it. What every Site does
 * alike (reading a linked page, opening the System documentation, the Labels) stays in
 * `resolve.ts`. Everything here runs in the load phase; nothing outside `workspace` sees a
 * Site, only the data it produced.
 *
 * A Subsystem documentation's Site also reads its System documentation's side (where the
 * system's style file is, which of its links lead back), because one system uses one Site
 * (ADR 0001). A system whose units use different Sites is not decided by the check yet.
 *
 * Rejected: one `join(unit)` call per Site instead of one method per question. Each adapter
 * would repeat what every Site does alike, and the two copies would drift.
 */
import type { Diagram, IsStyleTarget } from "../diagrams/index.js";
import type { Page, PageLink } from "../document/index.js";
import type { DiagramStyle } from "./diagram-style.js";
import type { Discovery } from "./discovery.js";
import type { BuildFile } from "./entry-stylesheet.js";
import type { Files } from "./files.js";
import type { Repositories } from "./repository.js";
import type { Outcome, Reach, ResolvedTarget, SystemOutcome } from "./reach.js";
import type { ChapterTarget, RecordFile, SetupRecord } from "./setup-record.js";
import type { AdrFolder, SiteAttributes, SystemLink, UnitTitle } from "./unit.js";

/** A unit as its Site opens it: before its pages are read. */
export interface SiteUnit {
  /** The unit folder, absolute. */
  readonly folder: string;
  readonly record: SetupRecord;
  readonly recordFile: RecordFile | null;
}

/** What the Sites of one run share. */
export interface SiteRun {
  /** The working directory, absolute. */
  readonly root: string;
  /** Which folders under the working directory are units. */
  readonly discovery: Discovery;
  readonly reach: Reach;
  readonly repositories: Repositories;
  readonly files: Files;
}

/** A link of a unit's page that leads into another unit, before that unit is reached. */
export interface LeavingLink {
  /** The linked page, relative to the other unit's folder. */
  readonly page: string;
  /** The linked page as the Site names it in a message. */
  readonly pageLabel: string;
  readonly anchor: string | null;
  /** The other unit as a message names it. */
  readonly where: string;
  /** Find the other unit's folder through the resolution order (check-rules.md section 2). */
  reach(): Promise<Outcome>;
}

/** The Site side of one unit. */
export interface UnitSite {
  /** The unit-relative path of a chapter-map target's page. */
  pageFile(target: ChapterTarget): string;
  /**
   * Which D2 include target is the style include: one that names the style file the Site
   * fixes or the Setup record names (a Subsystem documentation's under Antora: its System
   * documentation's), never one decided from what the diagrams include (ADR 0029). While the
   * style file is not recorded, no include is.
   */
  styleTarget(): Promise<IsStyleTarget>;
  /**
   * The file an include or macro target on a page names (`page` relative to the unit
   * folder): `partial$…` under Antora, a path relative to the page on a plain Site. One
   * method serves the style file's include and the `d2::` diagram macros. `isThere` says
   * whether a file (absolute) exists in the version it is read in; without it, in the run's.
   */
  resolveTarget(
    page: string,
    target: string,
    isThere?: (file: string) => Promise<boolean>,
  ): Promise<ResolvedTarget>;
  /**
   * Where the ADR folder `adr_pages` names keeps its pages: a folder relative to the unit
   * folder on a plain Site; under Antora a module's `pages/` folder, or a folder inside it
   * for `<module>/<folder>`.
   */
  adrFolder(named: string): Promise<AdrFolder>;
  /**
   * The page of the unit's repository a link on `page` names, relative to the unit folder
   * (`../` where it leaves the unit folder); null for a URL, a link into another component,
   * or a target that names no page path.
   */
  linkedPage(page: string, target: string): string | null;
  /** The link as one into another unit; null when it does not leave the unit toward a unit the check can name. */
  leavingLink(pageName: string, page: Page, link: PageLink): Promise<LeavingLink | null>;
  /**
   * The unit's title: under Antora the component's `title`, otherwise the level-1 heading of
   * its navigation page (`README.md` or `README.adoc`, read through `page`); null when it
   * has none.
   */
  title(page: (name: string) => Page | null): Promise<UnitTitle | null>;
  /** A Subsystem documentation's System documentation, found but not yet opened; null for any other unit. */
  findSystem(): Promise<SystemOutcome | null>;
  /**
   * Whether a link on a page of the System documentation (`systemPage`, relative to its
   * folder) leads to this unit, a Subsystem documentation whose pages are `ownPages`.
   */
  leadsHere(systemPage: string, target: string, ownPages: ReadonlyMap<string, Page>): boolean;
  /**
   * The unit's diagram style; `system` is a Subsystem documentation's System documentation as
   * the resolution order left it (null for any other unit), so the style says why it cannot
   * read the system's when it cannot.
   */
  loadStyle(diagrams: readonly Diagram[], system: SystemLink | null): Promise<DiagramStyle>;
  /** The folder where the unit's style file and entry stylesheet sit, relative to the unit folder ("" for the unit folder). */
  readonly entryFolder: string;
  /** The build file the check can read for the entry stylesheet (CR-STY-31); null when there is none. */
  buildFile(): Promise<BuildFile | null>;
  /**
   * The document attributes the Site sets for every page: under Antora the
   * `asciidoc.attributes` of the playbook and of `antora.yml`; none on a plain Site.
   */
  attributes(): Promise<SiteAttributes>;
  /**
   * Whether the Site renders `file` (relative to the unit folder) as a page of its own: every
   * page on a plain Site, under Antora a page in a module's `pages/` folder.
   */
  renders(file: string): boolean;
  /**
   * How a cross reference on page `from` names page `to` (both relative to the unit folder):
   * under Antora `glossary.adoc`, or `<module>:glossary.adoc` from another module; on a plain
   * Site the path relative to `from`.
   */
  pageReference(from: string, to: string): string;
}
