/**
 * What `openWorkspace` hands out: a documentation unit and the other units its links and
 * pointer lead to, all as plain data read in the load phase.
 */
import type {
  Bridge,
  D2Check,
  Diagram,
  DiagramSourceFile,
  IsStyleTarget,
} from "../diagrams/index.js";
import type { Page, PageLink } from "../document/index.js";
import type { Labels } from "../labels/index.js";
import type { ChapterSection } from "./chapters.js";
import type { DiagramStyle } from "./diagram-style.js";
import type { EntryStylesheet } from "./entry-stylesheet.js";
import type { Repository } from "./repository.js";
import type { ChapterKey, ChapterTarget, RecordFile, SetupRecord } from "./setup-record.js";

/** Where a Finding sits: a file relative to the unit folder and a line, or the unit as a whole. */
export interface Location {
  file: string | null;
  line: number | null;
}

/** No step of the resolution order reached the other unit; never counted as a pass (CR-LNK-08). */
export interface Unverified {
  readonly state: "unverified";
  /** What to name in the report. */
  readonly target: string;
  readonly reason: string;
}

/** The place the pointer names was reached and holds no such unit. */
export interface Missing {
  readonly state: "missing";
  readonly reason: string;
}

/** The other unit as a link reaches it: its folder, and the page the link names in it. */
export interface Reached {
  readonly state: "reached";
  readonly folder: string;
  /** The linked page, or null when it is no page: absent, or a file of another kind. */
  readonly page: Page | null;
  /** Whether the linked path is a file at all (an image, say) when it is no page. */
  readonly isFile: boolean;
}

/** A link from a page of a unit into a page of another unit. */
export interface CrossLink {
  /** The page holding the link, relative to its unit folder. */
  readonly file: string;
  readonly line: number;
  /** The target as written. */
  readonly text: string;
  /** The linked page, relative to the other unit's folder. */
  readonly page: string;
  /** The linked page as the unit's Site names it (an Antora page id has its module). */
  readonly pageLabel: string;
  readonly anchor: string | null;
  /** The other unit as a message names it. */
  readonly where: string;
  readonly reach: Unverified | Missing | Reached;
}

/** A Subsystem documentation's pointer to its System documentation, resolved. */
export interface SystemLink {
  /** `reached`: the unit with `mode: system`, opened as it sees itself. */
  readonly reach:
    | Unverified
    | Missing
    | {
        readonly state: "reached";
        readonly folder: string;
        readonly unit: DocumentationUnit;
        /** Whether the System documentation is a unit of this run, which the check reports on itself. */
        readonly inRun: boolean;
        /** The links on the System documentation's pages that lead to this unit. */
        readonly linkedBy: readonly Location[];
      };
  /** Where the pointer is written, relative to the unit folder. */
  readonly file: string;
  readonly line: number;
}

/** A custom ADR template file as the Setup record names it. */
export interface AdrTemplateFile {
  /** The path as written in `adr_template`. */
  readonly path: string;
  /** Whether a file is there. */
  readonly exists: boolean;
  /** The file read as a page; null when it does not exist or is no page file. */
  readonly page: Page | null;
}

/** The ADR folder the Setup record's `adr_pages` names (documentation-structure.md section 12, ADR pages). */
export interface AdrFolder {
  /** The value of `adr_pages`. */
  readonly named: string;
  /** The folder that holds its pages, absolute. */
  readonly pages: string;
  /** How a message names it: `folder adr`, `module adr`, `folder adr in module ROOT`. */
  readonly shown: string;
  /** Whether the folder (plain), or the module and the folder inside it (Antora), exist. */
  readonly exists: boolean;
}

/**
 * An ADR page: a page of the ADR folder whose file name starts with a number, whose title
 * carries an ADR id, or that the chapter 9 page links; never the chapter 9 page or the
 * custom ADR template file.
 */
export interface AdrPage {
  /** The page relative to the unit folder (`../` when the ADR folder sits outside it). */
  readonly file: string;
  readonly page: Page;
  /** The links in chapter 9 that name the page, with or without a fragment, in line order. */
  readonly linkedBy: readonly PageLink[];
}

/**
 * A unit's title as written: under Antora the `title` in `antora.yml`, otherwise the level-1
 * heading of its navigation page (documentation-structure.md section 7, Shared elements).
 */
export interface UnitTitle {
  readonly text: string;
  /** Where it is written, relative to the unit folder. */
  readonly file: string;
  readonly line: number;
}

/**
 * Document attributes the Site sets for every page, by name: the value, or null where it
 * unsets the attribute. A page's header overrides one set soft, not one set hard.
 */
export interface SiteAttributes {
  readonly hard: ReadonlyMap<string, string | null>;
  readonly soft: ReadonlyMap<string, string | null>;
}

/** An include directive of a page, or of a file a page includes, resolved by the unit's Site and read. */
export interface IncludedFile {
  /** The directive's line in the including file. */
  readonly line: number;
  /** The target as written. */
  readonly target: string;
  /**
   * The included file relative to the unit folder (`../` where it lies outside); null when
   * the check cannot resolve the target: an attribute in it, a URL, a missing file.
   */
  readonly file: string | null;
  /** The included file read as a page; null when it is unresolved or no page file. */
  readonly page: Page | null;
}

/** A chapter-map entry that names a page: the target as the record writes it, and its page. */
export interface ChapterMapTarget {
  readonly key: ChapterKey;
  readonly target: ChapterTarget;
  /** The target's page relative to the unit folder, as the unit's Site places it. */
  readonly pageName: string;
}

/**
 * A detected unit the check does not read until `arc42-setup` records it, because only the
 * record says where its pages are (an Antora candidate, check-rules.md section 2).
 */
export interface WaitingForSetup {
  /** The files that show its Site, relative to the working directory. */
  readonly evidence: readonly string[];
  /** Where its CR-SET-01 sits: the first evidence file, relative to the unit folder. */
  readonly at: Location;
}

/** One documentation unit and the pages in its folder. */
export interface DocumentationUnit {
  /** The unit folder relative to the working directory, POSIX. */
  readonly name: string;
  /** The unit folder, absolute. */
  readonly folder: string;
  /** The Setup record the check runs on: the unit's own when valid, else the detected values. */
  readonly record: SetupRecord;
  /** The unit's `arc42.yml` as read; null when the folder holds none. */
  readonly recordFile: RecordFile | null;
  /** Whether the check runs on detected values instead of a valid record. */
  readonly detected: boolean;
  /** Set when the unit waits for its Setup record before the check reads it; null otherwise. */
  readonly waitingForSetup: WaitingForSetup | null;
  /** Every page of the unit outside other units' folders, and the pages of its ADR folder, by path relative to the unit folder, sorted. */
  readonly pages: ReadonlyMap<string, Page>;
  /**
   * The custom ADR template file the unit's own `adr_template` names, resolved in the unit
   * folder; null when the record names none, or one of the plugin's templates.
   */
  readonly adrTemplateFile: AdrTemplateFile | null;
  /** The ADR folder the unit's own `adr_pages` names; null without one. */
  readonly adrFolder: AdrFolder | null;
  /** The unit's ADR pages, in file order; their pages are in `pages` too. Empty without `adr_pages`. */
  readonly adrPages: readonly AdrPage[];
  /** The page at a path relative to the unit folder, if it exists. */
  page(name: string): Page | null;
  /** The unit-relative path of a chapter-map target's page. */
  chapterPageName(target: ChapterTarget): string;
  /**
   * The chapter-map entries that name a page, in chapter-key order. An `absent` entry names
   * none, and neither does a `1.1` key the record leaves out: `chapter("1.1")` then finds
   * 1.1 by its heading.
   */
  readonly chapterTargets: readonly ChapterMapTarget[];
  /**
   * A chapter or section by its chapter-map key, resolved once in the load phase; null when
   * it is absent or its heading is not found. A record without a `1.1` key has 1.1 where
   * chapter 1 holds its heading (documentation-structure.md section 5).
   */
  chapter(key: ChapterKey): ChapterSection | null;
  /**
   * Where findings about the unit as a whole sit: the heading of chapter 1, so such a
   * finding has a section to put an `arc42:ignore` comment in.
   */
  readonly location: Location;
  /** The unit's title; null when it has none. */
  readonly title: UnitTitle | null;
  /** Every link from this unit's pages into another unit, in page and line order, resolved. */
  readonly crossLinks: readonly CrossLink[];
  /** A Subsystem documentation's System documentation; null for any other unit. */
  readonly system: SystemLink | null;
  /** The Labels of the unit: the English ones, with its System documentation's `labels:` and then its own on top. */
  readonly labels: Labels;
  /**
   * Every `d2::` diagram macro of the unit's pages, in chapter-map order (page order within a
   * chapter, a macro outside every chapter last), with the file it names, resolved by the
   * unit's Site and read (or why it is unresolved): the D2 source of that diagram.
   */
  readonly diagramSources: readonly DiagramSourceFile[];
  /**
   * The `d2::` macros of a version of the page `name` (relative to the unit folder), such as
   * git's index holds, in line order, each with the file its target resolves to on that page
   * through the unit's Site, read in `version` (on disk without one).
   */
  macroFiles(name: string, page: Page, version?: FileVersion): Promise<DiagramSourceFile[]>;
  /**
   * The units of the run whose `d2::` macros name the adopted D2 file `file` (relative to the
   * unit folder), in report order, this unit among them; empty for any other file. A file
   * several units reference is checked once, in the first of them (conventions-and-diagrams.md
   * section 5, One file, several pages).
   */
  adopters(file: string): readonly Adopter[];
  /** Every diagram of the unit's pages, in page order. */
  readonly diagrams: readonly Diagram[];
  /** Every Diagram bridge of the unit's pages (their `arc42:d2` markers), in page order. */
  readonly bridges: readonly Bridge[];
  /** Which D2 include of the unit's pages is the style include, as its Site decides. */
  readonly styleTarget: IsStyleTarget;
  /** The names of the `.svg` files in the unit's `diagrams/` folder, sorted. */
  readonly svgFiles: readonly string[];
  /** The style the unit's diagrams follow, and the files around it; a Subsystem documentation without a style file of its own reads its System documentation's. */
  readonly diagramStyle: DiagramStyle;
  /** The entry stylesheet files the unit holds where its style file sits, and its readable build file. */
  readonly entryStylesheet: EntryStylesheet;
  /**
   * What D2.js said about each D2 diagram, validated with the style expanded. A System
   * documentation reached through a pointer has only its context diagram checked (CR-VIEW-01);
   * its others are `skipped`.
   */
  readonly diagramChecks: ReadonlyMap<Diagram, D2Check>;
  /** The git repository that holds the unit; null outside one, or without git. */
  readonly repository: Repository | null;
  /**
   * The include directives outside code blocks of the unit's pages and, transitively, of the
   * files they include, by including file (relative to the unit folder), in line order. A
   * file without includes has no entry.
   */
  readonly includes: ReadonlyMap<string, readonly IncludedFile[]>;
  /** The document attributes the unit's Site sets for every page. */
  readonly siteAttributes: SiteAttributes;
  /**
   * The value of a document attribute where the page `file` (relative to the unit folder) is
   * rendered, null where unknown: the Site's hard value, the page header's, that of a file it
   * includes, then the Site's soft value; an entry that unsets it is passed over.
   */
  attributesAt(file: string): (attribute: string) => string | null;
  /** Whether the unit's Site renders a page (relative to the unit folder) as a document of its own. */
  rendersPage(file: string): boolean;
  /** How a cross reference on page `from` names page `to` in the unit's Site (`UnitSite.pageReference`). */
  pageReference(from: string, to: string): string;
}

/** A unit as read from its folder, before its links, system pointer and diagram style are resolved. */
export type UnitBase = Omit<
  DocumentationUnit,
  "crossLinks" | "system" | "labels" | "diagramStyle" | "diagramChecks" | "adopters"
>;

/** A unit whose links and System documentation are resolved, before D2.js has looked at its diagrams. */
export type ResolvedUnit = Omit<DocumentationUnit, "diagramChecks" | "adopters">;

/** A unit D2.js has looked at, before the run knows which other units share its adopted D2 files. */
export type CheckedUnit = Omit<DocumentationUnit, "adopters">;

/**
 * Where a diagram file's text is read: `text` gives a file's text (absolute path) in that
 * version, null for none, and `lacks` says why there is none (`<file> <lacks>`).
 */
export interface FileVersion {
  text(file: string): Promise<string | null>;
  readonly lacks: string;
}

/** A unit that references an adopted D2 file, and the effective style it holds the file to. */
export interface Adopter {
  /** The unit folder, relative to the working directory, as reports name it. */
  readonly unit: string;
  readonly effective: DiagramStyle["effective"];
}

export interface Workspace {
  /** Every unit under the working directory, ordered by folder. */
  readonly units: readonly DocumentationUnit[];
}
