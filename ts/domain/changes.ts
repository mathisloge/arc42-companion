/**
 * The Change summary of one page as the grouped model of ADR 0027 (tool-package.md, *The
 * Change summary*): what changed between two versions of a page, by Entry, nested as the
 * page's headings nest. An Entry is one on both sides when the two share an anchor (a table
 * row without one by its first cell); a changed field is split into word segments. Sections
 * are matched by anchor, else by title; the rest of the text by paragraph and table row,
 * grouped by section. A chapter not in plugin form is read line by line, as section text.
 * Every name and value is its text without markup. A D2 diagram is named and matched as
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
import { chapters } from "./chapters.js";
import { attributesOf, isEntry, readable, rowEnd, type PageAt } from "./place.js";
import { rowLine } from "./readers.js";
import { common, lineMap, segmentsOf, span, type Segment } from "./sequences.js";

export type { Segment } from "./sequences.js";

// ---------------------------------------------------------------------------------------
// The model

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

export type EntryChangeKind = "added" | "removed" | "changed" | "renamed" | "moved";

/** A changed Entry, with its changed child Entries. */
export interface EntryItem extends Placed {
  readonly kind: EntryChangeKind;
  /** `Glossary term`, `Quality goal`, …; null where neither form nor anchor names one. */
  readonly entryKind: string | null;
  readonly name: string;
  /** An added Entry's fields after its name, joined with ` · `; null for none or another kind. */
  readonly text: string | null;
  /** A renamed Entry's old id. */
  readonly was: string | null;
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
  readonly before: Diagram | null;
  readonly after: Diagram | null;
}

/** A file that is no page, changed as a whole. */
export interface FileItem extends Placed {
  readonly kind: "file";
  readonly change: "added" | "removed" | "changed";
  readonly name: string;
}

export type Item = EntryItem | SectionItem | SectionTextItem | DiagramItem | FileItem;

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

/** The Change summary of one file: its items in the new side's page order, and the counts. */
export interface FileSummary {
  readonly items: readonly Item[];
  readonly counts: Counts;
}

/** The counts of a file's items. */
export function countsOf(items: readonly Item[]): Counts {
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
    restructured: 0,
    reworded: 0,
    sectionsAdded: count("section_added"),
    sectionsRemoved: count("section_removed"),
    sectionsMoved: count("section_moved"),
    diagramsChanged: count("diagram"),
    sectionTextChanged: count("section_text") > 0,
  };
}

/** A changed diagram with its edges added and removed, as `d2 preview` counts them. */
export function withEdgeCounts(
  item: DiagramItem,
  counts: { readonly added: number; readonly removed: number },
): DiagramItem {
  return { ...item, edgesAdded: counts.added, edgesRemoved: counts.removed };
}

// ---------------------------------------------------------------------------------------
// One version of a page

/** One version of a page as the summary reads it. */
interface PageVersion {
  /** The page; null where this version has none (a new or a deleted file). */
  readonly page: Page | null;
  /** Whether the line sits in a chapter not in plugin form, which is read line by line. */
  readonly byLine: (line: number) => boolean;
  /** The value of a document attribute where the page is rendered; null where unknown. */
  readonly attribute: (name: string) => string | null;
  /** The page's diagrams, as `extractDiagrams` reads them. */
  readonly diagrams: readonly Diagram[];
}

/** The chapters not in plugin form in either version's unit, by key. */
function byLineKeys(units: readonly (DocumentationUnit | undefined)[]): Set<string> {
  return new Set(
    units.flatMap((unit) =>
      unit === undefined
        ? []
        : chapters(unit)
            .filter(({ availability }) => availability === "not-in-form")
            .map(({ key }) => key),
    ),
  );
}

/** A version of a page; only a page of a unit has chapters, and so lines read line by line. */
function versionOf(at: PageAt, keys: ReadonlySet<string>): PageVersion {
  const { unit, name, page } = at;
  const ofUnit = unit !== undefined && unit.page(name) !== null ? unit : undefined;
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
      const key = ofUnit === undefined ? null : chapterAt(ofUnit, name, line);
      return key !== null && keys.has(key);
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
        pieces.push({ type: "row", start: rowLine(row), anchors, cells: named });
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
  diagrams: new Map(),
});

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
  const { page, byLine, attribute } = version;
  if (page === null) return emptyModel();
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
        if (open !== null && !byLine(piece.start))
          addField(open.entry, piece.name, piece.value, piece.start);
        else model.loose.push(looseOf("", `${piece.name}: ${piece.value}`, piece.start));
        break;
      }
      case "text": {
        const open = inEntry();
        if (open !== null && !byLine(piece.start))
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
): DiagramItem => ({
  kind: "diagram",
  ...placed,
  key,
  edgesAdded: null,
  edgesRemoved: null,
  ...pair,
});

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

/**
 * The Change summary of a page from `before` to `after`, two versions of one file. A chapter
 * not in plugin form in either version's unit is read line by line.
 */
export function changesOf(beforeAt: PageAt, afterAt: PageAt): FileSummary {
  const keys = byLineKeys([beforeAt.unit, afterAt.unit]);
  const before = versionOf(beforeAt, keys);
  const after = versionOf(afterAt, keys);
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

  const items = new Map<Entry, EntryItem>();
  const base = (entry: Entry) => ({
    entryKind: entry.kind,
    name: entry.name,
    text: null,
    was: null,
    fromSection: null,
    toSection: null,
    fields: [],
    children: [],
  });
  for (const entry of old.entries) {
    if (pairedNew.has(entry) || gone(entry.within)) continue;
    items.set(entry, { kind: "removed", ...onOld(entry.line), ...base(entry) });
  }
  for (const entry of now.entries) {
    const was = pairs.get(entry);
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
    let holder: EntryItem | undefined;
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

  // Section text, and the template text removed with it.
  const units = sectionText(
    old.loose.filter((item) => !gone(item.within)),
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
  return { items: sorted, counts: countsOf(sorted) };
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
