/**
 * The Change summary of one page as the grouped model of ADR 0027 (tool-package.md, *The
 * Change summary*): what changed between two versions of a page, by Entry, nested as the
 * page's headings nest. An Entry is one on both sides when the two share an anchor (a table
 * row without one by its first cell); a changed field is split into word segments. Sections
 * are matched by anchor, else by title; the rest of the text by paragraph and table row,
 * grouped by section. A chapter not in plugin form on the new side is read line by line on
 * both sides, as section text. A restructure (the old side not in plugin form, the new side in
 * it) matches the old side's paragraphs and table cells, whole words in order, against the new
 * Entries; old text found nowhere is removed or reworded. Every name and value is its text without markup. A D2 diagram is named and matched as
 * `diagrams` names it (`diagramKey`, `matchBefore`). The model is data only: `commands`
 * renders it.
 */
import path from "node:path";

import { diagramKey, extractDiagrams, matchBefore, type Diagram } from "../diagrams/index.js";
import {
  isMarkupLine,
  proseLineOf,
  replaceLinks,
  withAttributeValues,
  type Heading,
  type Page,
} from "../document/index.js";
import { chapterAt, type DocumentationUnit } from "../workspace/index.js";
import { chapters, type Availability } from "./chapters.js";
import { attributesOf, isEntry, readable, rowEnd, type PageAt } from "./place.js";
import { rowLine } from "./readers.js";
import { common, lineMap, segmentsOf, span } from "./sequences.js";

// ---------------------------------------------------------------------------------------
// The model

/** A run of words of a changed field: the same on both sides, added, or deleted. */
export interface Segment {
  readonly op: "same" | "add" | "del";
  readonly text: string;
}

/** A changed field of an Entry: its words as segments. */
export interface FieldChange {
  readonly field: string;
  readonly line: number;
  readonly segments: readonly Segment[];
}

/** Where an item lives: its line on its side, and where it sorts among the new side's lines. */
interface Placed {
  readonly line: number;
  /** Whether `line` is a line of the old side (a removed item), which is never a link. */
  readonly old: boolean;
  /** Its place in the new side's page order. */
  readonly order: number;
}

export type EntryChangeKind =
  "added" | "removed" | "changed" | "renamed" | "moved" | "restructured";

/** A changed Entry, with its changed child Entries. */
export interface EntryChange extends Placed {
  readonly kind: EntryChangeKind;
  /** `Glossary term`, `Quality goal`, …; null where neither form nor anchor names one. */
  readonly entryKind: string | null;
  readonly name: string;
  /**
   * An added Entry's fields after its name, joined with ` · `, or a removed one's on the old
   * side; null for none or another kind.
   */
  readonly text: string | null;
  /** A renamed Entry's old id; a restructured one's id token on the old side, if any. */
  readonly was: string | null;
  /** A restructured Entry's old line: that of its first matched long unit. */
  readonly from: number | null;
  /** A moved Entry's old and new parent section; null when it did not move. */
  readonly fromSection: string | null;
  readonly toSection: string | null;
  readonly fields: readonly FieldChange[];
  readonly children: Item[];
}

export interface SectionItem extends Placed {
  readonly kind: "section_added" | "section_removed" | "section_moved";
  readonly title: string;
  /** A removed section's lines, its sub-sections included. */
  readonly lines: number | null;
  readonly fromSection: string | null;
  readonly toSection: string | null;
}

/** One paragraph or table row of section text, or the section's removed template text. */
export interface TextUnit extends Placed {
  readonly kind: "changed" | "added" | "removed" | "template";
  /** An added or removed unit's text. */
  readonly text: string | null;
  readonly before: string | null;
  readonly after: string | null;
  /** The template text's paragraphs. */
  readonly paragraphs: number | null;
}

export interface SectionTextItem extends Placed {
  readonly kind: "section_text";
  readonly title: string;
  readonly units: readonly TextUnit[];
}

export interface DiagramItem extends Placed {
  readonly kind: "diagram";
  readonly key: string;
  /** The edges added and removed, as `d2 preview` counts them; null where D2 read it not. */
  readonly edgesAdded: number | null;
  readonly edgesRemoved: number | null;
  /** Its line, `Diagram <key>: …`, as `withEdgeCounts` builds it. */
  readonly text: string;
  readonly before: Diagram | null;
  readonly after: Diagram | null;
}

/** A file that is no page, changed as a whole. */
export interface FileItem extends Placed {
  readonly kind: "file";
  readonly change: "added" | "removed" | "changed";
  readonly name: string;
}

export type Item = EntryChange | SectionItem | SectionTextItem | DiagramItem | FileItem;

/** One count per kind of change, child Entries included. */
export interface Counts {
  readonly added: number;
  readonly changed: number;
  readonly renamed: number;
  readonly moved: number;
  readonly removed: number;
  readonly restructured: number;
  readonly reworded: number;
  readonly sectionsAdded: number;
  readonly sectionsRemoved: number;
  readonly sectionsMoved: number;
  readonly diagramsChanged: number;
  readonly sectionTextChanged: boolean;
}

/** Old text of a restructure found nowhere on the new side: removed or reworded. */
export interface Reworded {
  /** The id token its paragraph or row opens with; null when it opens with none. */
  readonly id: string | null;
  readonly text: string;
  /** Its line on the old side. */
  readonly line: number;
}

/** The Change summary of one file: its items in the new side's page order, and the counts. */
export interface FileSummary {
  readonly items: readonly Item[];
  readonly reworded: readonly Reworded[];
  readonly counts: Counts;
}

/** The counts of a file's items and of its old units found nowhere. */
export function countsOf(items: readonly Item[], reworded = 0): Counts {
  const all: Item[] = [];
  const visit = (item: Item): void => {
    all.push(item);
    if ("children" in item) item.children.forEach(visit);
  };
  items.forEach(visit);
  const count = (kind: Item["kind"]): number => all.filter((item) => item.kind === kind).length;
  return {
    added: count("added"),
    changed: count("changed"),
    renamed: count("renamed"),
    moved: count("moved"),
    removed: count("removed"),
    restructured: count("restructured"),
    reworded,
    sectionsAdded: count("section_added"),
    sectionsRemoved: count("section_removed"),
    sectionsMoved: count("section_moved"),
    diagramsChanged: count("diagram"),
    sectionTextChanged: count("section_text") > 0,
  };
}

/**
 * A changed diagram with its edges added and removed, as `d2 preview` counts them, and its
 * line: `Diagram <key>: <n> edges added, <m> removed`, or `Diagram <key>: changed` where
 * they are not counted (`counts` null). The one builder of that line.
 */
export function withEdgeCounts(
  item: Omit<DiagramItem, "edgesAdded" | "edgesRemoved" | "text">,
  counts: { readonly added: number; readonly removed: number } | null,
): DiagramItem {
  if (counts === null) {
    return { ...item, edgesAdded: null, edgesRemoved: null, text: `Diagram ${item.key}: changed` };
  }
  const { added, removed } = counts;
  const edges = `${added} ${added === 1 ? "edge" : "edges"} added, ${removed} removed`;
  return {
    ...item,
    edgesAdded: added,
    edgesRemoved: removed,
    text: `Diagram ${item.key}: ${edges}`,
  };
}

// ---------------------------------------------------------------------------------------
// One version of a page

/** One version of a page as the summary reads it. */
interface PageVersion {
  /** The page; null where this version has none (a new or a deleted file). */
  readonly page: Page | null;
  /** Whether the line sits in a chapter read line by line, as section text. */
  readonly byLine: (line: number) => boolean;
  /**
   * Whether the line sits in the old side of a restructure: a chapter not in plugin form here
   * and in plugin form on the new side, read as units to match against the new Entries.
   */
  readonly restructured: (line: number) => boolean;
  /** The value of a document attribute where the page is rendered; null where unknown. */
  readonly attribute: (name: string) => string | null;
  /** The page's diagrams, as `extractDiagrams` reads them. */
  readonly diagrams: readonly Diagram[];
}

/** The keys of a unit's chapters with an availability. */
function keysOf(unit: DocumentationUnit | undefined, availability: Availability): Set<string> {
  if (unit === undefined) return new Set();
  return new Set(
    chapters(unit)
      .filter((chapter) => chapter.availability === availability)
      .map(({ key }) => key),
  );
}

/**
 * How each chapter is read. A chapter not in plugin form on the new side is read line by line
 * on both sides. One not in plugin form only on the old side is a restructure when the new
 * side is in plugin form; when the new side has no such chapter, it is read line by line too.
 */
function readingOf(before: DocumentationUnit | undefined, after: DocumentationUnit | undefined) {
  const [old, now] = [keysOf(before, "not-in-form"), keysOf(after, "not-in-form")];
  const inForm = keysOf(after, "readable");
  const restructured = new Set([...old].filter((key) => inForm.has(key)));
  const byLine = new Set([...now, ...[...old].filter((key) => !inForm.has(key))]);
  return { byLine, restructured };
}

/** A version of a page; only a page of a unit has chapters, and so lines read otherwise. */
function versionOf(
  at: PageAt,
  { byLine, restructured }: { byLine: ReadonlySet<string>; restructured: ReadonlySet<string> },
): PageVersion {
  const { unit, name, page } = at;
  const ofUnit = unit !== undefined && unit.page(name) !== null ? unit : undefined;
  const keyAt = (line: number): string | null =>
    ofUnit === undefined ? null : chapterAt(ofUnit, name, line);
  const diagrams =
    page === null
      ? []
      : extractDiagrams(name, page, unit?.styleTarget ?? (() => false), unit?.diagramSources ?? [])
          .diagrams;
  return {
    page,
    attribute: attributesOf(at),
    diagrams,
    byLine: (line) => {
      const key = keyAt(line);
      return key !== null && byLine.has(key);
    },
    restructured: (line) => {
      const key = keyAt(line);
      return key !== null && restructured.has(key);
    },
  };
}

/** The Entry kinds, by the prefix of their anchor (documentation-structure.md section 6). */
const KINDS: Readonly<Record<string, string>> = {
  qg: "Quality goal",
  qs: "Quality scenario",
  sa: "Approach",
  bb: "Building block",
  rs: "Runtime scenario",
  concept: "Concept",
  adr: "Decision",
  risk: "Risk",
  cp: "Communication partner",
  if: "Interface",
  node: "Deployment node",
  term: "Glossary term",
  sh: "Stakeholder",
  con: "Constraint",
};
const ANCHOR_PREFIX = /^([a-z]+)-/u;
/** A group heading's anchor: the group `scenarios-qg-nn` belongs to the Entry `qg-nn`. */
const GROUP = /^scenarios-/u;
/** The field of a heading Entry's prose, and of its title. */
const BODY = "Text";
const TITLE = "Heading";
/** A line of help text that holds a word, not only delimiters. */
const WORD = /[\p{L}\p{N}]/u;

// ---------------------------------------------------------------------------------------
// The pieces of a page

type Piece =
  | { readonly type: "heading"; readonly start: number; readonly heading: Heading }
  | {
      readonly type: "row";
      readonly start: number;
      readonly anchors: readonly string[];
      readonly cells: readonly (readonly [string, string])[];
      /** The line of each cell. */
      readonly lines: readonly number[];
    }
  | { readonly type: "field"; readonly start: number; readonly name: string; value: string }
  | { readonly type: "text"; readonly start: number; readonly key: string; text: string }
  | { readonly type: "help"; readonly start: number; readonly text: string }
  | {
      readonly type: "diagram";
      readonly start: number;
      readonly diagram: Diagram;
      readonly key: string;
    };

/** The paragraphs of a page's help blocks: their lines between the block's first and last. */
function helpPieces(page: Page, show: (text: string) => string): Piece[] {
  const pieces: Piece[] = [];
  for (const { kind, start, end } of page.regions) {
    if (kind !== "help") continue;
    let open: { start: number; lines: string[] } | null = null;
    for (const line of span(start + 1, end - 1)) {
      const text = (page.lines[line - 1] ?? "").trim();
      if (text === "" || isMarkupLine(text) || !WORD.test(text)) {
        if (open !== null)
          pieces.push({ type: "help", start: open.start, text: open.lines.join(" ") });
        open = null;
      } else if (open === null) {
        open = { start: line, lines: [show(text)] };
      } else {
        open.lines.push(show(text));
      }
    }
    if (open !== null) pieces.push({ type: "help", start: open.start, text: open.lines.join(" ") });
  }
  return pieces;
}

/**
 * The page cut into headings, table rows, fields, diagrams, paragraphs and help paragraphs,
 * in line order; `diagrams` are its diagrams, of which an inline D2 one is a diagram piece.
 */
function piecesOf(
  page: Page,
  diagrams: readonly Diagram[],
  show: (text: string) => string,
): Piece[] {
  const pieces: Piece[] = helpPieces(page, show);
  const used = new Set<number>();
  for (const heading of page.headings) {
    pieces.push({ type: "heading", start: heading.line, heading });
    used.add(heading.line);
  }
  for (const region of page.regions)
    for (const line of span(region.start, region.end)) used.add(line);
  for (const block of page.sourceBlocks) {
    for (const line of span(block.start, block.end)) used.add(line);
    const diagram = diagrams.find(
      ({ kind, line, source }) => kind === "d2" && !source.adopted && line === block.start,
    );
    if (diagram !== undefined) {
      pieces.push({ type: "diagram", start: block.start, diagram, key: block.text });
    } else {
      const text = `code block (${block.content.length} lines)`;
      pieces.push({ type: "text", start: block.line, key: block.text, text });
    }
  }
  for (const { header, rows } of page.tables) {
    for (const cell of header.cells) used.add(cell.line);
    const names = header.cells.map(({ text }) => show(text));
    const fieldBlock = names.every((name) => name === "");
    for (const [index, row] of rows.entries()) {
      const lines = span(rowLine(row), rowEnd(rows, index));
      for (const line of lines) used.add(line);
      const cells = row.cells.map(({ text }) => show(text));
      if (fieldBlock) {
        const value = cells.slice(1).join(" | ");
        pieces.push({ type: "field", start: rowLine(row), name: cells[0] ?? "", value });
      } else {
        const anchors = page.anchors.filter(({ line }) => lines.includes(line)).map(({ id }) => id);
        const named = cells.map((text, column) => {
          const name = names[column] ?? "";
          return [name === "" ? `column ${column + 1}` : name, text] as const;
        });
        const at = row.cells.map(({ line }) => line);
        pieces.push({ type: "row", start: rowLine(row), anchors, cells: named, lines: at });
      }
    }
  }
  // Includes and block macros (images, diagrams of a file) read as what they bring in.
  const brought = [
    ...page.includes.map(({ line, target }) => ({ line, text: `included file ${target}` })),
    ...page.images.map(({ line, target }) => ({ line, text: `image ${target}` })),
    ...page.blockMacros.map(({ line, name, target }) => ({ line, text: `${name} ${target}` })),
  ];
  for (const { line, text } of brought) {
    if (used.has(line) || !page.content.includes(line)) continue;
    used.add(line);
    pieces.push({ type: "text", start: line, key: text, text });
  }
  const content = new Set(page.content);
  const free = (line: number): boolean =>
    content.has(line) && !used.has(line) && !isMarkupLine((page.lines[line - 1] ?? "").trim());
  const fields = new Map(page.fieldNames.map((field) => [field.line, field]));
  let open: Extract<Piece, { type: "field" | "text" }> | null = null;
  for (const line of page.content) {
    if (!free(line)) {
      open = null;
      continue;
    }
    const prose = proseLineOf(page.lines[line - 1] ?? "", page.format);
    const field = fields.get(line);
    if (field !== undefined) {
      const name = show(proseLineOf(field.name, page.format).text);
      open = { type: "field", start: line, name, value: show(field.value) };
      pieces.push(open);
    } else if (open !== null && free(line - 1) && !prose.opens) {
      const more = show(prose.text);
      if (open.type === "field") open.value = [open.value, more].filter(Boolean).join(" ");
      else open.text = [open.text, more].filter(Boolean).join(" ");
    } else {
      open = { type: "text", start: line, key: "", text: show(prose.text) };
      pieces.push(open);
    }
  }
  return pieces
    .filter((piece) => piece.type !== "text" || piece.text !== "")
    .toSorted((a, b) => a.start - b.start);
}

// ---------------------------------------------------------------------------------------
// The model of a page: sections, Entries, section text, help text and diagrams

interface Section {
  readonly key: string;
  readonly title: string;
  readonly line: number;
  /** Its lines, sub-sections included, without the blank lines after it. */
  readonly lines: number;
  /** The section around it; null directly under the page's title. */
  readonly parent: Section | null;
  readonly within: readonly string[];
}

interface Entry {
  /** What it is matched by: its anchors, or for a row without one, its first cell. */
  readonly keys: readonly string[];
  /** Its own id: its first anchor that is not a group's; null for a row without anchors. */
  readonly id: string | null;
  readonly kind: string | null;
  readonly name: string;
  /** Whether it is a table row, whose first cell is its name; else a heading. */
  readonly row: boolean;
  readonly line: number;
  /** The innermost heading around it, Entry or section, the page's title aside. */
  readonly parent: Entry | Section | null;
  /** The innermost Entry around it. */
  readonly owner: Entry | null;
  readonly fields: Map<string, { value: string; line: number }>;
  readonly within: readonly string[];
}

/** A paragraph or table row outside every Entry, or a paragraph of help text. */
interface Loose {
  readonly section: string;
  readonly key: string;
  readonly text: string;
  readonly line: number;
  readonly within: readonly string[];
}

/**
 * A unit of the old side of a restructure: a paragraph, or one cell of a table row. Its words
 * are those it is matched by: without markup, Labels and id tokens.
 */
interface OldUnit extends Loose {
  readonly words: readonly string[];
  /** The line of the paragraph or row it belongs to, which its short units share. */
  readonly group: number;
  /** The id token that opens its paragraph or row; null when there is none. */
  readonly id: string | null;
}

interface DiagramPiece {
  readonly diagram: Diagram;
  /** Its source block's text: a diagram whose text differs changed. */
  readonly key: string;
  readonly line: number;
  readonly within: readonly string[];
}

interface Model {
  readonly title: string | null;
  readonly sections: Map<string, Section>;
  readonly entries: Entry[];
  readonly loose: Loose[];
  readonly help: Loose[];
  /** The units of the old side of a restructure. */
  readonly units: OldUnit[];
  readonly diagrams: Map<Diagram, DiagramPiece>;
}

type Open =
  | { readonly heading: Heading; readonly section: Section }
  | { readonly heading: Heading; readonly entry: Entry; readonly field: string };

const emptyModel = (): Model => ({
  title: null,
  sections: new Map(),
  entries: [],
  loose: [],
  help: [],
  units: [],
  diagrams: new Map(),
});

/**
 * An id token: letters, an optional hyphen and a number (`QS02`, `QG-01`, `ADR-0007`); a
 * colon after it (`QS02:`) belongs to no word.
 */
const ID_TOKEN = /^\p{Lu}\p{L}*-?\d+(?:[.-]\d+)*:?$/u;

const isIdToken = (word: string): boolean => ID_TOKEN.test(word);

/** The words of a text that are compared in a restructure: all but its id tokens. */
const matchWords = (text: string): string[] =>
  text.split(/\s+/u).filter((word) => word !== "" && !isIdToken(word));

/** The id token a text opens with, without its colon; null when it opens with none. */
function openingId(text: string): string | null {
  const [first = ""] = text.trim().split(/\s+/u);
  return isIdToken(first) ? first.replace(/:$/u, "") : null;
}

/** An Entry's kind from its anchors: a group's anchor names the kind of the Entry it belongs to. */
function kindOf(anchors: readonly string[]): string | null {
  const anchor = anchors.find((id) => !GROUP.test(id)) ?? anchors[0]?.replace(GROUP, "");
  const prefix = anchor === undefined ? undefined : ANCHOR_PREFIX.exec(anchor)?.[1];
  return prefix === undefined ? null : (KINDS[prefix] ?? null);
}

/**
 * The last line of the section a heading opens, sub-sections included: its last heading,
 * content or code line before the next heading of its level or above.
 */
function sectionEnd(page: Page, heading: Heading): number {
  const next = page.headings.find(
    (other) => other.line > heading.line && other.level <= heading.level,
  );
  const limit = next === undefined ? page.lines.length : next.line - 1;
  const inside = (line: number): boolean => line > heading.line && line <= limit;
  const lines = [
    ...page.content,
    ...page.headings.map(({ line }) => line),
    ...page.sourceBlocks.map(({ end }) => end),
  ];
  return Math.max(heading.line, ...lines.filter(inside));
}

/** `key`, or, when `map` holds it already, `key#2`, `key#3`, … */
function unique(map: ReadonlyMap<string, unknown>, key: string): string {
  let candidate = key;
  for (let n = 2; map.has(candidate); n += 1) candidate = `${key}#${n}`;
  return candidate;
}

/** Add a value to an Entry's field; a field met again (a paragraph more of its text) grows. */
function addField(entry: Entry, name: string, value: string, line: number): void {
  const known = entry.fields.get(name);
  if (known === undefined) entry.fields.set(name, { value, line });
  else known.value = `${known.value} ${value}`.trim();
}

function modelOf(version: PageVersion): Model {
  const { page, attribute, restructured } = version;
  if (page === null) return emptyModel();
  // The old side of a restructure has no Entries either: it is read as units.
  const byLine = (line: number): boolean => version.byLine(line) || restructured(line);
  // A link without a text of its own reads as its target.
  const show = (text: string): string =>
    readable(
      replaceLinks(withAttributeValues(text, page.format, attribute), ({ target, label }) =>
        label === "" ? target : label,
      ),
    );
  const title = page.headings[0];
  const model: Model = { ...emptyModel(), title: title === undefined ? null : show(title.text) };
  const stack: Open[] = [];
  const within = (): string[] =>
    stack.flatMap((open) => ("section" in open ? [open.section.key] : []));
  const parent = (): Entry | Section | null => {
    const top = stack.findLast((open) => open.heading !== title);
    if (top === undefined) return null;
    return "section" in top ? top.section : top.entry;
  };
  const section = (): Section | null => {
    const top = stack.findLast((open) => "section" in open && open.heading !== title);
    return top !== undefined && "section" in top ? top.section : null;
  };
  const inEntry = (): Extract<Open, { entry: Entry }> | null => {
    const top = stack.at(-1);
    return top !== undefined && "entry" in top ? top : null;
  };
  const owner = (): Entry | null => {
    const top = stack.findLast((open) => "entry" in open);
    return top !== undefined && "entry" in top ? top.entry : null;
  };
  const looseOf = (key: string, text: string, line: number): Loose => {
    const top = stack.findLast((open) => "section" in open);
    const sectionKey = top !== undefined && "section" in top ? top.section.key : "";
    return { section: sectionKey, key: key || text, text, line, within: within() };
  };
  /**
   * A unit of a restructure's old side, compared by the words of `compared`; one without a
   * word to compare (only an id token, or empty) is none.
   */
  const unitOf = (
    text: string,
    compared: string,
    at: { line: number; group: number; id: string | null },
  ): void => {
    const words = matchWords(compared);
    if (words.length === 0) return;
    model.units.push({ ...looseOf("", text, at.line), words, group: at.group, id: at.id });
  };
  /** A paragraph unit: the id token it opens with is no part of its text. */
  const paragraph = (text: string, label: string | null, line: number): void => {
    const id = label === null ? openingId(text) : null;
    const shown = id === null ? text : text.trim().replace(/^\S+\s*/u, "");
    const prefix = label === null ? "" : `${label}: `;
    unitOf(`${prefix}${shown}`, shown, { line, group: line, id });
  };
  for (const piece of piecesOf(page, version.diagrams, show)) {
    switch (piece.type) {
      case "heading": {
        const { heading } = piece;
        while ((stack.at(-1)?.heading.level ?? 0) >= heading.level) stack.pop();
        const name = show(heading.text);
        const open = inEntry();
        if (open !== null && !isEntry(heading)) {
          stack.push({ heading, entry: open.entry, field: name });
        } else if (heading !== title && isEntry(heading) && !byLine(heading.line)) {
          const { anchors } = heading;
          const entry: Entry = {
            keys: anchors.map((anchor) => `#${anchor}`),
            id: anchors.find((id) => !GROUP.test(id)) ?? anchors[0] ?? null,
            kind: kindOf(anchors),
            name,
            row: false,
            line: heading.line,
            parent: parent(),
            owner: owner(),
            fields: new Map(),
            within: within(),
          };
          model.entries.push(entry);
          stack.push({ heading, entry, field: BODY });
        } else {
          const key = unique(model.sections, heading.anchors[0] ?? `title:${name}`);
          const end = sectionEnd(page, heading);
          const found: Section = {
            key,
            title: name,
            line: heading.line,
            lines: end - heading.line + 1,
            parent: section(),
            within: within(),
          };
          model.sections.set(key, found);
          stack.push({ heading, section: found });
        }
        break;
      }
      case "row": {
        if (restructured(piece.start)) {
          // A row opens with an id token when its first cell is one.
          const first = (piece.cells[0]?.[1] ?? "").trim();
          const id = isIdToken(first) ? first.replace(/:$/u, "") : null;
          for (const [index, [, cell]] of piece.cells.entries()) {
            const line = piece.lines[index] ?? piece.start;
            unitOf(cell, cell, { line, group: piece.start, id });
          }
          break;
        }
        if (byLine(piece.start)) {
          const text = piece.cells.map(([, cell]) => cell).join(" | ");
          model.loose.push(looseOf("", text, piece.start));
          break;
        }
        const [first] = piece.cells;
        const name = first?.[1] ?? "";
        const { anchors } = piece;
        model.entries.push({
          keys:
            anchors.length > 0
              ? anchors.map((anchor) => `#${anchor}`)
              : [`row:${first?.[0]}:${name}`],
          id: anchors[0] ?? null,
          // A row without an anchor is named by its first column's header and cell: `Rank 1`.
          kind: anchors.length === 0 ? (first?.[0] ?? null) : kindOf(anchors),
          name,
          row: true,
          line: piece.start,
          parent: parent(),
          owner: owner(),
          fields: new Map(
            piece.cells.map(([column, text]) => [column, { value: text, line: piece.start }]),
          ),
          within: within(),
        });
        break;
      }
      case "field": {
        const open = inEntry();
        if (restructured(piece.start)) paragraph(piece.value, piece.name, piece.start);
        else if (open !== null && !byLine(piece.start))
          addField(open.entry, piece.name, piece.value, piece.start);
        else model.loose.push(looseOf("", `${piece.name}: ${piece.value}`, piece.start));
        break;
      }
      case "text": {
        const open = inEntry();
        if (restructured(piece.start)) paragraph(piece.text, null, piece.start);
        else if (open !== null && !byLine(piece.start))
          addField(open.entry, open.field, piece.text, piece.start);
        else model.loose.push(looseOf(piece.key, piece.text, piece.start));
        break;
      }
      case "help": {
        model.help.push(looseOf("", piece.text, piece.start));
        break;
      }
      case "diagram": {
        const { diagram, key, start } = piece;
        model.diagrams.set(diagram, { diagram, key, line: start, within: within() });
        break;
      }
    }
  }
  return model;
}

// ---------------------------------------------------------------------------------------
// The summary

/** The order of items on the same line: what goes before what comes. */
const RANK: Readonly<Record<Item["kind"], number>> = {
  section_removed: 0,
  removed: 1,
  moved: 2,
  section_moved: 2,
  renamed: 3,
  restructured: 3,
  changed: 3,
  section_text: 3,
  diagram: 3,
  file: 3,
  section_added: 4,
  added: 5,
};

/** An item on the new side, in page order at its own line. */
const onNew = (line: number): Placed => ({ line, old: false, order: line });

/** A changed diagram, its edges not counted yet. */
const diagram = (
  key: string,
  placed: Placed,
  pair: { before: Diagram | null; after: Diagram | null },
): DiagramItem => withEdgeCounts({ kind: "diagram", ...placed, key, ...pair }, null);

const byOrder = <T extends Placed & { readonly kind: Item["kind"] }>(a: T, b: T): number =>
  a.order - b.order || RANK[a.kind] - RANK[b.kind];

/** An Entry's fields after its name (a row's cells after its first), joined with ` · `. */
function textOf(entry: Entry): string | null {
  const values = [...entry.fields.values()].slice(entry.row ? 1 : 0).map(({ value }) => value);
  const shown = values.filter((value) => value !== "");
  return shown.length === 0 ? null : shown.join(" · ");
}

/** The fields of an Entry that differ between its two versions. */
function changedFields(was: Entry, now: Entry): FieldChange[] {
  const changed: FieldChange[] = [];
  if (!now.row && was.name !== now.name) {
    changed.push({ field: TITLE, line: now.line, segments: segmentsOf(was.name, now.name) });
  }
  const names = [
    ...now.fields.keys(),
    ...[...was.fields.keys()].filter((name) => !now.fields.has(name)),
  ];
  for (const name of names) {
    const a = was.fields.get(name)?.value ?? "";
    const b = now.fields.get(name);
    if (a === (b?.value ?? "")) continue;
    changed.push({
      field: name,
      line: b?.line ?? now.line,
      segments: segmentsOf(a, b?.value ?? ""),
    });
  }
  return changed;
}

/** A new Entry that took old text in a restructure. */
interface Taken {
  /** The old line of its first matched long unit. */
  readonly from: number;
  /** The id token that opens that unit's paragraph or row. */
  readonly was: string | null;
  /** Its fields that hold text found nowhere on the old side, as `same` and `add` segments. */
  readonly fields: readonly FieldChange[];
}

/** The fewest words of a long unit; a unit with fewer is short. */
const LONG_UNIT = 4;

/** The words of an Entry's text in order, each with the field it stands in (null: its name). */
function entryWords(entry: Entry): { words: string[]; spots: [string | null, number][] } {
  const parts: [string | null, string][] = [
    ...(entry.row ? [] : [[null, entry.name] as [null, string]]),
    ...[...entry.fields].map(([name, { value }]): [string, string] => [name, value]),
  ];
  const words: string[] = [];
  const spots: [string | null, number][] = [];
  for (const [field, value] of parts) {
    for (const [index, word] of value.split(/\s+/u).filter(Boolean).entries()) {
      if (isIdToken(word)) continue;
      words.push(word);
      spots.push([field, index]);
    }
  }
  return { words, spots };
}

/** Where `run` stands in `words` as a whole, unchanged and in order; -1 where it does not. */
function runAt(words: readonly string[], run: readonly string[]): number {
  for (let start = 0; start + run.length <= words.length; start += 1) {
    if (run.every((word, index) => words[start + index] === word)) return start;
  }
  return -1;
}

/**
 * A restructure (tool-package.md, *Chapters not in plugin form*): each long unit goes to the
 * first new Entry in page order whose text holds it; a short unit goes only to the Entry that
 * took a long unit of its row or paragraph, and only when it equals one of that Entry's whole
 * field values. The rest of the old units is found in no Entry.
 */
function restructure(
  units: readonly OldUnit[],
  candidates: readonly Entry[],
): { taken: Map<Entry, Taken>; unmatched: OldUnit[] } {
  const texts = new Map(candidates.map((entry) => [entry, entryWords(entry)]));
  const covered = new Map<Entry, Set<string>>();
  const cover = (entry: Entry, field: string | null, index: number): void => {
    const found = covered.get(entry) ?? new Set();
    found.add(`${field}\u0000${index}`);
    covered.set(entry, found);
  };
  const first = new Map<Entry, OldUnit>();
  const byGroup = new Map<number, Entry>();
  const matched = new Set<OldUnit>();
  for (const unit of units) {
    if (unit.words.length < LONG_UNIT) continue;
    for (const entry of candidates) {
      const { words, spots } = texts.get(entry) ?? { words: [], spots: [] };
      const start = runAt(words, unit.words);
      if (start === -1) continue;
      for (const [field, index] of spots.slice(start, start + unit.words.length))
        cover(entry, field, index);
      if (!first.has(entry)) first.set(entry, unit);
      if (!byGroup.has(unit.group)) byGroup.set(unit.group, entry);
      matched.add(unit);
      break;
    }
  }
  for (const unit of units) {
    const entry = byGroup.get(unit.group);
    if (unit.words.length >= LONG_UNIT || entry === undefined) continue;
    const short = unit.words.join(" ");
    for (const [name, { value }] of entry.fields) {
      if (matchWords(value).join(" ") !== short) continue;
      for (const index of value.split(/\s+/u).filter(Boolean).keys()) cover(entry, name, index);
      matched.add(unit);
      break;
    }
  }
  const taken = new Map<Entry, Taken>();
  for (const [entry, unit] of first) {
    const found = covered.get(entry) ?? new Set();
    const fields: FieldChange[] = [];
    for (const [name, { value, line }] of entry.fields) {
      const ops = value
        .split(/\s+/u)
        .filter(Boolean)
        .map((word, index) => ({
          word,
          op: isIdToken(word) || found.has(`${name}\u0000${index}`) ? "same" : "add",
        }));
      if (ops.every(({ op }) => op === "same")) continue;
      const segments: Segment[] = [];
      for (const { word, op } of ops) {
        const last = segments.at(-1);
        if (last?.op === op) segments[segments.length - 1] = { op, text: `${last.text} ${word}` };
        else segments.push({ op: op === "add" ? "add" : "same", text: word });
      }
      fields.push({ field: name, line, segments });
    }
    taken.set(entry, { from: unit.line, was: unit.id, fields });
  }
  return { taken, unmatched: units.filter((unit) => !matched.has(unit)) };
}

/**
 * The Change summary of a page from `before` to `after`, two versions of one file. A chapter
 * not in plugin form on the new side is read line by line on both sides; one not in plugin
 * form only on the old side is a restructure.
 */
export function changesOf(beforeAt: PageAt, afterAt: PageAt): FileSummary {
  const reading = readingOf(beforeAt.unit, afterAt.unit);
  const before = versionOf(beforeAt, reading);
  const after = versionOf(afterAt, { byLine: reading.byLine, restructured: new Set() });
  const old = modelOf(before);
  const now = modelOf(after);
  const at = lineMap(before.page, after.page);
  // A page without a title is named by its file name, as `place` names it.
  const untitled = path.posix.basename(afterAt.name);
  const removedSections = new Set([...old.sections.keys()].filter((key) => !now.sections.has(key)));
  const gone = (within: readonly string[]): boolean =>
    within.some((key) => removedSections.has(key));
  const top: Item[] = [];
  const onOld = (line: number): Placed => ({ line, old: true, order: at(line) });
  const titleOf = (node: Entry | Section | null, model: Model): string =>
    node === null ? (model.title ?? "") : "title" in node ? node.title : node.name;

  // Entries: one on both sides by a shared anchor.
  const pairs = new Map<Entry, Entry>();
  const taken = new Set<Entry>();
  for (const entry of now.entries) {
    const was = old.entries.find(
      (candidate) =>
        !taken.has(candidate) && candidate.keys.some((key) => entry.keys.includes(key)),
    );
    if (was === undefined) continue;
    pairs.set(entry, was);
    taken.add(was);
  }
  const pairedNew = new Map([...pairs].map(([entry, was]) => [was, entry]));
  const sameNode = (was: Entry | Section | null, node: Entry | Section | null): boolean => {
    if (was === null || node === null) return was === node;
    if ("title" in was) return "title" in node && was.key === node.key;
    return pairedNew.get(was) === node;
  };

  const items = new Map<Entry, EntryChange>();
  const base = (entry: Entry) => ({
    entryKind: entry.kind,
    name: entry.name,
    text: null,
    was: null,
    from: null,
    fromSection: null,
    toSection: null,
    fields: [],
    children: [],
  });
  for (const entry of old.entries) {
    if (pairedNew.has(entry) || gone(entry.within)) continue;
    const text = textOf(entry);
    items.set(entry, { kind: "removed", ...onOld(entry.line), ...base(entry), text });
  }
  // A restructure: the old units matched against the new Entries without an old one.
  const restructured = restructure(
    old.units,
    now.entries.filter((entry) => !pairs.has(entry)),
  );
  for (const entry of now.entries) {
    const was = pairs.get(entry);
    const took = restructured.taken.get(entry);
    if (took !== undefined) {
      const { from, was: id, fields } = took;
      const item = { ...base(entry), was: id, from, fields };
      items.set(entry, { kind: "restructured", ...onNew(entry.line), ...item });
      continue;
    }
    if (was === undefined) {
      const text = textOf(entry);
      items.set(entry, { kind: "added", ...onNew(entry.line), ...base(entry), text });
      continue;
    }
    const fields = changedFields(was, entry);
    const moved = !sameNode(was.parent, entry.parent);
    const renamed = entry.id !== null && was.id !== null && entry.id !== was.id;
    if (!moved && !renamed && fields.length === 0) continue;
    items.set(entry, {
      kind: renamed ? "renamed" : moved ? "moved" : "changed",
      ...onNew(entry.line),
      ...base(entry),
      was: renamed ? was.id : null,
      fromSection: moved ? titleOf(was.parent, old) : null,
      toSection: moved ? titleOf(entry.parent, now) : null,
      fields,
    });
  }
  // Each item under the nearest Entry around it that has one, on its own side.
  for (const [entry, item] of items) {
    let owner = entry.owner;
    let holder: EntryChange | undefined;
    while (owner !== null && holder === undefined) {
      holder = items.get(owner) ?? items.get(pairedNew.get(owner) ?? owner);
      owner = owner.owner;
    }
    if (holder === undefined) top.push(item);
    else holder.children.push(item);
  }
  for (const item of items.values()) item.children.sort(byOrder);

  // Sections.
  for (const section of old.sections.values()) {
    if (!removedSections.has(section.key) || gone(section.within)) continue;
    top.push({
      kind: "section_removed",
      ...onOld(section.line),
      title: section.title,
      lines: section.lines,
      fromSection: null,
      toSection: null,
    });
  }
  const moved = movedSections(old, now, sameNode);
  for (const section of now.sections.values()) {
    const was = old.sections.get(section.key);
    if (was !== undefined && !moved.has(section.key)) continue;
    top.push({
      kind: was === undefined ? "section_added" : "section_moved",
      ...onNew(section.line),
      title: section.title,
      lines: null,
      fromSection: was === undefined ? null : titleOf(was.parent, old),
      toSection: was === undefined ? null : titleOf(section.parent, now),
    });
  }

  // Old units in no Entry: unchanged section text when the new side holds them in the same
  // section, else removed or reworded.
  const same: Loose[] = [];
  const reworded: Reworded[] = [];
  const free = [...now.loose];
  for (const unit of restructured.unmatched) {
    const index = free.findIndex(
      (item) => item.section === unit.section && item.text === unit.text,
    );
    if (index !== -1) {
      free.splice(index, 1);
      same.push(unit);
    } else {
      reworded.push({ id: unit.id, text: unit.text, line: unit.line });
    }
  }

  // Section text, and the template text removed with it.
  const units = sectionText(
    [...old.loose.filter((item) => !gone(item.within)), ...same].toSorted(
      (a, b) => a.line - b.line,
    ),
    now.loose,
    onOld,
  );
  const help = new Map<string, string[]>();
  for (const item of now.help)
    help.set(item.section, [...(help.get(item.section) ?? []), item.text]);
  const template = new Map<string, Loose[]>();
  for (const item of old.help) {
    if (gone(item.within)) continue;
    const kept = help.get(item.section) ?? [];
    const index = kept.indexOf(item.text);
    if (index !== -1) kept.splice(index, 1);
    else template.set(item.section, [...(template.get(item.section) ?? []), item]);
  }
  for (const [section, removed] of template) {
    const [first] = removed;
    if (first === undefined) continue;
    const unit: TextUnit = {
      kind: "template",
      ...onOld(first.line),
      text: null,
      before: null,
      after: null,
      paragraphs: removed.length,
    };
    units.set(section, [...(units.get(section) ?? []), unit]);
  }
  for (const [section, found] of units) {
    const sorted = found.toSorted(byOrderOfUnits);
    const [first] = sorted;
    if (first === undefined) continue;
    const [kept, was] = [now.sections.get(section), old.sections.get(section)];
    const title = kept?.title ?? was?.title ?? now.title ?? old.title ?? untitled;
    // Its place: its first unit on the new side, else its heading there, else on the old side.
    const line = sorted.find((unit) => !unit.old)?.line ?? kept?.line;
    const placed = line === undefined ? { ...onOld(was?.line ?? first.line) } : { ...onNew(line) };
    top.push({ kind: "section_text", ...placed, order: first.order, title, units: sorted });
  }

  // Diagrams.
  const matched = matchBefore(after.diagrams, before.diagrams);
  const kept = new Set(matched.values());
  for (const item of old.diagrams.values()) {
    if (kept.has(item.diagram) || gone(item.within)) continue;
    const key = diagramKey(before.diagrams, item.diagram);
    top.push(diagram(key, onOld(item.line), { before: item.diagram, after: null }));
  }
  for (const item of now.diagrams.values()) {
    const matchedBefore = matched.get(item.diagram) ?? null;
    const was = matchedBefore === null ? undefined : old.diagrams.get(matchedBefore);
    if (was !== undefined && was.key === item.key) continue;
    const key = diagramKey(after.diagrams, item.diagram);
    top.push(diagram(key, onNew(item.line), { before: was?.diagram ?? null, after: item.diagram }));
  }

  const sorted = top.toSorted(byOrder);
  return { items: sorted, reworded, counts: countsOf(sorted, reworded.length) };
}

const byOrderOfUnits = (a: TextUnit, b: TextUnit): number =>
  a.order - b.order || (a.old === b.old ? 0 : a.old ? -1 : 1);

/**
 * The sections on both sides that moved: under a different parent section, or to another
 * place among their sibling sections.
 */
function movedSections(
  old: Model,
  now: Model,
  sameNode: (was: Entry | Section | null, node: Entry | Section | null) => boolean,
): Set<string> {
  const moved = new Set<string>();
  const siblings = new Map<string, { old: string[]; now: string[] }>();
  const group = (parent: Section | null) => {
    const key = parent?.key ?? "";
    const found = siblings.get(key) ?? { old: [], now: [] };
    siblings.set(key, found);
    return found;
  };
  for (const section of now.sections.values()) {
    const was = old.sections.get(section.key);
    if (was === undefined) continue;
    if (!sameNode(was.parent, section.parent)) moved.add(section.key);
    else group(section.parent).now.push(section.key);
  }
  for (const section of old.sections.values()) {
    if (now.sections.has(section.key) && !moved.has(section.key)) {
      const kept = group(section.parent);
      if (kept.now.includes(section.key)) kept.old.push(section.key);
    }
  }
  for (const { old: a, now: b } of siblings.values()) {
    const same = new Set(common(a.length, b.length, (i, j) => a[i] === b[j]).map(([, j]) => j));
    for (const [index, key] of b.entries()) if (!same.has(index)) moved.add(key);
  }
  return moved;
}

/**
 * The paragraphs and table rows outside Entries, section by section: matched in order, and a
 * removed one next to an added one is a changed one. A section that moved keeps its text.
 */
function sectionText(
  old: readonly Loose[],
  now: readonly Loose[],
  onOld: (line: number) => Placed,
): Map<string, TextUnit[]> {
  const units = new Map<string, TextUnit[]>();
  const none = { text: null, before: null, after: null, paragraphs: null };
  for (const section of new Set([...old, ...now].map((item) => item.section))) {
    const a = old.filter((item) => item.section === section);
    const b = now.filter((item) => item.section === section);
    const found: TextUnit[] = [];
    let i = 0;
    let j = 0;
    const pairs = common(a.length, b.length, (x, y) => a[x]?.key === b[y]?.key);
    for (const [mi, mj] of [...pairs, [a.length, b.length] as const]) {
      const gone = a.slice(i, mi);
      const come = b.slice(j, mj);
      for (const [index, item] of gone.entries()) {
        const partner = come[index];
        found.push(
          partner === undefined
            ? { kind: "removed", ...onOld(item.line), ...none, text: item.text }
            : {
                kind: "changed",
                ...onNew(partner.line),
                ...none,
                before: item.text,
                after: partner.text,
              },
        );
      }
      for (const item of come.slice(gone.length)) {
        found.push({ kind: "added", ...onNew(item.line), ...none, text: item.text });
      }
      i = mi + 1;
      j = mj + 1;
    }
    if (found.length > 0) units.set(section, found);
  }
  return units;
}
