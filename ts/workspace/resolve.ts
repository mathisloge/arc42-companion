/**
 * Resolving what a unit links to: for each cross-document link the other unit and the page
 * in it, and for a Subsystem documentation its System documentation, all in the load phase.
 * What differs between Sites is asked of the unit's Site (`site.ts`); what every Site does
 * alike is here. The result is plain data on the `DocumentationUnit` (`crossLinks`,
 * `system`, `labels` and the `diagramStyle`, which may be its System documentation's).
 */
import { stat } from "node:fs/promises";
import path from "node:path";

import type { Page } from "../document/index.js";
import { labelsFor, type Labels } from "../labels/index.js";
import { isWithin } from "./paths.js";
import type { Outcome, Reach } from "./reach.js";
import { requirementsOverview, type ChapterSection } from "./chapters.js";
import { CHAPTER_KEYS, type ChapterKey } from "./setup-record.js";
import type { UnitSite } from "./site.js";
import type {
  CrossLink,
  DocumentationUnit,
  Location,
  ResolvedUnit,
  SystemLink,
  UnitBase,
} from "./unit.js";

/** Everything the resolution of one run shares. */
export interface Run {
  /** The working directory, absolute. */
  root: string;
  /** Reads a page once, however many units ask for it; null when the file is no page. */
  cache: { read(file: string): Promise<Page | null> };
  reach: Reach;
  /** The folders of every unit of the run, in discovery order. */
  folders: readonly string[];
  /** The unit in a folder, opened as it sees itself; null when the folder holds none. */
  peer(folder: string): Promise<DocumentationUnit | null>;
}

/** A link's target page in the other unit, once that unit is on disk. */
async function targetOf(run: Run, outcome: Outcome, page: string): Promise<CrossLink["reach"]> {
  if (outcome.state === "missing") return { state: "missing", reason: outcome.reason };
  if (outcome.state === "unverified") return outcome;
  const file = path.join(outcome.folder, page);
  const found = await run.cache.read(file);
  const isFile = found !== null || (await stat(file).catch(() => null))?.isFile() === true;
  return { state: "reached", folder: outcome.folder, page: found, isFile };
}

/** Every page a unit reads: those in its folder and the chapter-map targets outside it. */
function pagesOf(unit: DocumentationUnit): Map<string, Page> {
  const pages = new Map(unit.pages);
  for (const { pageName } of unit.chapterTargets) {
    const page = unit.page(pageName);
    if (page !== null && !pages.has(pageName)) pages.set(pageName, page);
  }
  return pages;
}

/**
 * The links on the System documentation's pages that lead to the unit. A unit that sits
 * inside the System documentation's folder is among its pages; its own links are left out.
 */
function linkedBy(site: UnitSite, unit: UnitBase, system: DocumentationUnit): Location[] {
  const own = (file: string): boolean => isWithin(path.join(system.folder, file), unit.folder);
  return [...pagesOf(system)].flatMap(([file, page]) =>
    own(file)
      ? []
      : page.links
          .filter((link) => site.leadsHere(file, link.target, unit.pages))
          .map((link) => ({ file, line: link.line })),
  );
}

/** A Subsystem documentation's System documentation, found by its Site and opened. */
async function systemOf(run: Run, site: UnitSite, unit: UnitBase): Promise<SystemLink | null> {
  const system = await site.findSystem();
  if (system === null) return null;
  const { outcome, file, line } = system;
  if (outcome.state === "found") {
    // The Site has checked that the folder holds a valid Setup record, so a unit opens there.
    const peer = await run.peer(outcome.folder);
    const reach =
      peer === null
        ? { state: "missing" as const, reason: `${outcome.folder} holds no unit` }
        : {
            state: "reached" as const,
            folder: outcome.folder,
            unit: peer,
            inRun: run.folders.includes(outcome.folder),
            linkedBy: linkedBy(site, unit, peer),
          };
    return { reach, file, line };
  }
  const reach =
    outcome.state === "missing" ? { state: "missing" as const, reason: outcome.reason } : outcome;
  return { reach, file, line };
}

/** The Labels of a unit: the English ones, with its System documentation's `labels:` and then its own on top. */
function labelsOf(unit: UnitBase, system: DocumentationUnit | null): Labels {
  return labelsFor(unit.record.language, { ...system?.record.labels, ...unit.record.labels });
}

/**
 * Resolve a unit that other units reach (a System documentation): it is opened as it sees
 * itself, with no links or System documentation of its own to follow.
 */
export async function resolvePeer(site: UnitSite, unit: UnitBase): Promise<ResolvedUnit> {
  const labels = labelsOf(unit, null);
  return Object.freeze({
    ...unit,
    chapter: chapterWith(unit, labels),
    crossLinks: Object.freeze([]),
    system: null,
    labels,
    diagramStyle: await site.loadStyle(unit.diagrams, null),
  });
}

/** Resolve the cross-document links and the system pointer of one unit of the run. */
export async function resolveUnit(run: Run, site: UnitSite, unit: UnitBase): Promise<ResolvedUnit> {
  const crossLinks: CrossLink[] = [];
  for (const [file, page] of unit.pages) {
    for (const link of page.links) {
      const leaving = site.leavingLink(file, page, link);
      if (leaving === null) continue;
      crossLinks.push({
        file,
        line: link.line,
        text: link.target,
        page: leaving.page,
        pageLabel: leaving.pageLabel,
        anchor: leaving.anchor,
        where: leaving.where,
        reach: await targetOf(run, await leaving.reach(), leaving.page),
      });
    }
  }
  const system = await systemOf(run, site, unit);
  const reached = system?.reach.state === "reached" ? system.reach.unit : null;
  const labels = labelsOf(unit, reached);
  return Object.freeze({
    ...unit,
    chapter: chapterWith(unit, labels),
    crossLinks: Object.freeze(crossLinks),
    system,
    labels,
    diagramStyle: await site.loadStyle(unit.diagrams, reached),
  });
}

/**
 * The unit's chapter map resolved into one answer per key, its Labels known: the section an
 * entry names, or null. The one place that tells a missing key from `absent`: a record
 * without a `1.1` key finds 1.1 by its heading on chapter 1's page, by the unit's Label
 * `section.1.1` (its System documentation's included); without such a heading 1.1 is absent.
 */
function chapterWith(unit: UnitBase, labels: Labels): UnitBase["chapter"] {
  const byHeading = unit.record.chapters["1.1"] === undefined;
  const sectionOf = (key: ChapterKey): ChapterSection | null => {
    if (key !== "1.1" || !byHeading) return unit.chapter(key);
    const chapter1 = unit.chapter("1");
    return chapter1 === null ? null : requirementsOverview(chapter1, labels);
  };
  const sections = new Map(CHAPTER_KEYS.map((key) => [key, sectionOf(key)]));
  return (key) => sections.get(key) ?? null;
}
