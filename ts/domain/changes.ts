/**
 * The Change summary of one page as the grouped model of ADR 0027 (tool-package.md, *The
 * Change summary*): what changed between two versions of a page, by Entry, nested as the
 * page's headings nest. An Entry is one on both sides when the two share an anchor (a table
 * row without one by its first cell); a changed field is split into word segments. Sections
 * are matched by anchor, else by title; the rest of the text by paragraph and table row,
 * grouped by section. A chapter not in plugin form on the new side is read line by line on
 * both sides, as section text. A restructure (the old side not in plugin form, the new side in
 * it) matches the old side's paragraphs and table cells, whole words in order, against the new
 * Entries; old text found nowhere is removed or reworded. Every name and value is its text
 * without markup. A D2 diagram is named and matched as `diagrams` names it (`diagramKey`,
 * `matchBefore`). The model says what changed, never how: `commands` words it (the said
 * model) and lays it out.
 */
import path from "node:path";

import { diagramKey, extractDiagrams, matchBefore, type Diagram } from "../diagrams/index.js";
import {
  proseLineOf,
  replaceLinks,
  withAttributeValues,
  type Page,
  type Table,
} from "../document/index.js";
import { groupOf, idToken } from "../entries/index.js";
import type { ChapterKey } from "../workspace/index.js";
import { chapters, type Availability } from "./chapters.js";
import { rowKindOf } from "./forms.js";
import {
  kindOf,
  outlineOf,
  type Block as OutlineBlock,
  type Section as OutlineSection,
} from "./outline.js";
import { attributesOf, readable, type PageAt } from "./place.js";
import { common, lineMap, segmentsOf } from "./sequences.js";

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
  /** Its line: on the new side, or on the old side (`old`) for a field the new side no longer has. */
  readonly line: number;
  readonly old: boolean;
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
  /** The template text's removed paragraphs, each as its text without markup. */
  readonly paragraphs: readonly string[] | null;
  /**
   * Its line on the old side (a removed, changed or template unit); null for an added one.
   * Units that land on the same new line keep their old order by it.
   */
  readonly oldLine: number | null;
}

export interface SectionTextItem extends Placed {
  readonly kind: "section_text";
  readonly title: string;
  readonly units: readonly TextUnit[];
}

export interface DiagramItem extends Placed {
  readonly kind: "diagram";
  readonly key: string;
  /** Added (no before), removed (no after) or changed. */
  readonly change: "added" | "removed" | "changed";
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

/**
 * The Change summary of a file that is no page, named `name`, from its text `before` to its
 * text `after` (null where it was not there or is gone): one item, whether it was added,
 * removed or changed; none when the texts are equal.
 */
export function fileChangesOf(
  name: string,
  before: string | null,
  after: string | null,
): FileSummary {
  if (before === after) return { items: [], reworded: [], counts: countsOf([]) };
  const change = before === null ? "added" : after === null ? "removed" : "changed";
  const old = change === "removed";
  const items: Item[] = [{ kind: "file", change, name, line: 1, old, order: 1 }];
  return { items, reworded: [], counts: countsOf(items) };
}

/** The counts of a file's items and of its old units found nowhere. */
function countsOf(items: readonly Item[], reworded = 0): Counts {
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

// ---------------------------------------------------------------------------------------
// One version of a page

/** One version of a page as the summary reads it: its decorated outline. */
interface PageVersion {
  /** The page; null where this version has none (a new or a deleted file). */
  readonly page: Page | null;
  /** Its decorated outline; null where it has no page. */
  readonly outline: OutlineSection | null;
  /** Whether a section is read line by line, as section text. */
  readonly byLine: (section: OutlineSection) => boolean;
  /**
   * Whether a section sits in the old side of a restructure: a chapter not in plugin form here
   * and in plugin form on the new side, read as units to match against the new Entries.
   */
  readonly restructured: (section: OutlineSection) => boolean;
  /** The value of a document attribute where the page is rendered; null where unknown. */
  readonly attribute: (name: string) => string | null;
  /** The page's diagrams, as `extractDiagrams` reads them. */
  readonly diagrams: readonly Diagram[];
  /** The Entry kind name of a table's anchorless row in a section. */
  readonly rowKind: (table: Table, section: OutlineSection) => string | null;
}

/** The availability of each chapter of a version's unit. */
function availabilityOf(at: PageAt): (key: ChapterKey | null) => Availability | null {
  const found = new Map((at.unit === undefined ? [] : chapters(at.unit)).map((c) => [c.key, c]));
  return (key) => (key === null ? null : (found.get(key)?.availability ?? null));
}

/** A version of a page, read through its decorated outline. */
function versionOf(at: PageAt, reading: Pick<PageVersion, "byLine" | "restructured">): PageVersion {
  const { unit, name, page } = at;
  const diagrams =
    page === null
      ? []
      : extractDiagrams(name, page, unit?.styleTarget ?? (() => false), unit?.diagramSources ?? [])
          .diagrams;
  const labels = unit !== undefined && unit.page(name) !== null ? unit.labels : null;
  return {
    page,
    outline: outlineOf(at),
    attribute: attributesOf(at),
    diagrams,
    rowKind: (table, section) => rowKindOf(table, section.chapter, labels)?.name ?? null,
    ...reading,
  };
}

/**
 * The two versions of a page and how each section is read. A section is read line by line
 * where its outline's reading mode says so. A chapter not in plugin form on the new side is
 * read line by line on both sides; one not in plugin form only on the old side is a
 * restructure when the new side is in plugin form, and is read line by line when the new side
 * has it in no form.
 */
function versionsOf(beforeAt: PageAt, afterAt: PageAt): [PageVersion, PageVersion] {
  const [was, now] = [availabilityOf(beforeAt), availabilityOf(afterAt)];
  const inForm = (section: OutlineSection): boolean => now(section.chapter) === "readable";
  const before = versionOf(beforeAt, {
    byLine: (section) =>
      (section.mode === "lines" && !inForm(section)) || now(section.chapter) === "not-in-form",
    restructured: (section) => section.mode === "lines" && inForm(section),
  });
  const after = versionOf(afterAt, {
    byLine: (section) =>
      section.mode === "lines" || (was(section.chapter) === "not-in-form" && !inForm(section)),
    restructured: () => false,
  });
  return [before, after];
}

/** The field of a heading Entry's prose, and of its title. */
const BODY = "Text";
const TITLE = "Heading";

// ---------------------------------------------------------------------------------------
// The model of a page: sections, Entries, section text, help text and diagrams

interface Section {
  readonly key: string;
  readonly title: string;
  readonly line: number;
  /** Its lines, sub-sections included: from its heading to its section end. */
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

/** Where the walk of the outline stands: what is open around a section's blocks. */
interface Around {
  /** The keys of the sections open around it, the page's title included. */
  readonly within: readonly string[];
  /** The innermost section open around it, the page's title included; null for none. */
  readonly section: Section | null;
  /** The innermost Entry or section around it, the page's title aside. */
  readonly parent: Entry | Section | null;
  /** The Entry whose field its text is, and the field; null outside an Entry's own text. */
  readonly open: { readonly entry: Entry; readonly field: string } | null;
  /** The innermost Entry around it. */
  readonly owner: Entry | null;
}

const emptyModel = (): Model => ({
  title: null,
  sections: new Map(),
  entries: [],
  loose: [],
  help: [],
  units: [],
  diagrams: new Map(),
});

const isIdToken = (word: string): boolean => idToken(word) !== null;

/** The words of a text that are compared in a restructure: all but its id tokens. */
const matchWords = (text: string): string[] =>
  text.split(/\s+/u).filter((word) => word !== "" && !isIdToken(word));

/** The id token a text opens with, without its colon; null when it opens with none. */
function openingId(text: string): string | null {
  const [first = ""] = text.trim().split(/\s+/u);
  return idToken(first);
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

/** What a block of the outline reads as in the summary. */
type Piece =
  | {
      readonly type: "row";
      readonly start: number;
      /** The table that holds it. */
      readonly table: Table;
      readonly anchors: readonly string[];
      readonly cells: readonly (readonly [string, string])[];
      /** The line of each cell. */
      readonly lines: readonly number[];
    }
  | {
      readonly type: "field";
      readonly start: number;
      readonly name: string;
      readonly value: string;
    }
  | { readonly type: "text"; readonly start: number; readonly key: string; readonly text: string }
  | { readonly type: "help"; readonly start: number; readonly text: string }
  | {
      readonly type: "diagram";
      readonly start: number;
      readonly diagram: Diagram;
      readonly key: string;
    };

/**
 * A block as the summary reads it, its texts shown without markup: a line that brings
 * something in (an include, an image, a block macro) reads as what it brings, a code block by
 * its length, a Label line as a field. Null for a paragraph without text.
 */
function pieceOf(
  page: Page,
  { block }: OutlineBlock,
  version: PageVersion,
  show: (text: string) => string,
): Piece | null {
  const join = (texts: readonly string[], by: string): string =>
    texts.map(show).filter(Boolean).join(by);
  switch (block.kind) {
    case "source": {
      const source = block.block;
      const diagram = version.diagrams.find(
        ({ kind, line, source: from }) => kind === "d2" && !from.adopted && line === source.start,
      );
      if (diagram !== undefined)
        return { type: "diagram", start: source.start, diagram, key: source.text };
      const text = `code block (${source.content.length} lines)`;
      return { type: "text", start: source.line, key: source.text, text };
    }
    case "row": {
      const { table, row, start, end } = block;
      const names = table.header.cells.map(({ text }) => show(text));
      const cells = row.cells.map(({ text }, column) => {
        const name = names[column] ?? "";
        return [name === "" ? `column ${column + 1}` : name, show(text)] as const;
      });
      const anchors = page.anchors
        .filter(({ line }) => start <= line && line <= end)
        .map(({ id }) => id);
      const lines = row.cells.map(({ line }) => line);
      return { type: "row", start, table, anchors, cells, lines };
    }
    case "field": {
      if (block.row !== null) {
        const value = block.values.map(show).join(" | ");
        return { type: "field", start: block.start, name: show(block.name), value };
      }
      const name = show(proseLineOf(block.name, page.format).text);
      return { type: "field", start: block.start, name, value: join(block.values, " ") };
    }
    case "help":
      return { type: "help", start: block.start, text: block.lines.map(show).join(" ") };
    case "paragraph":
      break;
  }
  // A paragraph.
  const { start, lines } = block;
  const brought = broughtIn(page, start);
  if (brought !== null) return { type: "text", start, key: brought, text: brought };
  const field = page.fieldNames.find(({ line }) => line === start);
  if (field !== undefined) {
    const name = show(proseLineOf(field.name, page.format).text);
    return { type: "field", start, name, value: join([field.value, ...lines.slice(1)], " ") };
  }
  const text = join(lines, " ");
  return text === "" ? null : { type: "text", start, key: "", text };
}

/** What a line brings in, as the summary names it; null for a line that brings nothing in. */
function broughtIn(page: Page, line: number): string | null {
  const include = page.includes.find((found) => found.line === line);
  if (include !== undefined) return `included file ${include.target}`;
  const image = page.images.find((found) => found.line === line);
  if (image !== undefined) return `image ${image.target}`;
  const macro = page.blockMacros.find((found) => found.line === line);
  return macro === undefined ? null : `${macro.name} ${macro.target}`;
}

/** The model of a version of a page, read by walking its decorated outline. */
function modelOf(version: PageVersion): Model {
  const { page, outline, attribute, restructured } = version;
  if (page === null || outline === null) return emptyModel();
  // The old side of a restructure has no Entries either: it is read as units.
  const byLine = (section: OutlineSection): boolean =>
    version.byLine(section) || restructured(section);
  // A link without a text of its own reads as its target.
  const show = (text: string): string =>
    readable(
      replaceLinks(withAttributeValues(text, page.format, attribute), ({ target, label }) =>
        label === "" ? target : label,
      ),
    );
  const title = page.headings[0];
  const model: Model = { ...emptyModel(), title: title === undefined ? null : show(title.text) };

  /** A section's own blocks with what is open around them. */
  const read = (section: OutlineSection, around: Around): void => {
    const looseOf = (key: string, text: string, line: number): Loose => ({
      section: around.section?.key ?? "",
      key: key || text,
      text,
      line,
      within: around.within,
    });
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
    const { open } = around;
    for (const block of section.blocks) {
      const piece = pieceOf(page, block, version, show);
      if (piece === null) continue;
      switch (piece.type) {
        case "row": {
          if (restructured(section)) {
            // A row opens with an id token when its first cell is one.
            const first = (piece.cells[0]?.[1] ?? "").trim();
            const id = idToken(first);
            for (const [index, [, cell]] of piece.cells.entries()) {
              const line = piece.lines[index] ?? piece.start;
              unitOf(cell, cell, { line, group: piece.start, id });
            }
            break;
          }
          if (byLine(section)) {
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
            // A row without an anchor takes the kind of its table form, else of its chapter.
            kind:
              anchors.length === 0
                ? version.rowKind(piece.table, section)
                : kindOf(anchors, section.chapter),
            name,
            row: true,
            line: piece.start,
            parent: around.parent,
            owner: around.owner,
            fields: new Map(
              piece.cells.map(([column, text]) => [column, { value: text, line: piece.start }]),
            ),
            within: around.within,
          });
          break;
        }
        case "field": {
          if (restructured(section)) paragraph(piece.value, piece.name, piece.start);
          else if (open !== null && !byLine(section))
            addField(open.entry, piece.name, piece.value, piece.start);
          else model.loose.push(looseOf("", `${piece.name}: ${piece.value}`, piece.start));
          break;
        }
        case "text": {
          if (restructured(section)) paragraph(piece.text, null, piece.start);
          else if (open !== null && !byLine(section))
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
          model.diagrams.set(diagram, { diagram, key, line: start, within: around.within });
          break;
        }
      }
    }
    for (const inner of section.sections) read(inner, opened(inner, around));
  };

  /**
   * What is open inside a section: a heading inside an Entry's own text that is no Entry is a
   * field of that Entry; an Entry read by Entries opens an Entry; any other heading a section.
   */
  const opened = (section: OutlineSection, around: Around): Around => {
    const heading = section.heading;
    if (heading === null) return around;
    const name = show(heading.text);
    if (around.open !== null && !section.entry && !section.title) {
      return { ...around, open: { entry: around.open.entry, field: name } };
    }
    if (section.entry && !byLine(section)) {
      const { anchors } = heading;
      const entry: Entry = {
        keys: anchors.map((anchor) => `#${anchor}`),
        id: anchors.find((id) => groupOf(id) === null) ?? anchors[0] ?? null,
        kind: section.entryKind,
        name,
        row: false,
        line: heading.line,
        parent: around.parent,
        owner: around.owner,
        fields: new Map(),
        within: around.within,
      };
      model.entries.push(entry);
      return { ...around, parent: entry, open: { entry, field: BODY }, owner: entry };
    }
    const key = unique(model.sections, heading.anchors[0] ?? `title:${name}`);
    const found: Section = {
      key,
      title: name,
      line: heading.line,
      lines: section.end - heading.line + 1,
      parent: section.title ? null : nearestSection(around),
      within: around.within,
    };
    model.sections.set(key, found);
    return {
      within: [...around.within, key],
      section: found,
      parent: section.title ? around.parent : found,
      open: null,
      owner: around.owner,
    };
  };

  read(outline, { within: [], section: null, parent: null, open: null, owner: null });
  return model;
}

/** The innermost section around, the page's title aside. */
function nearestSection(around: Around): Section | null {
  let parent = around.parent;
  while (parent !== null && !("title" in parent)) parent = parent.parent;
  return parent;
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
): DiagramItem => {
  const change = pair.before === null ? "added" : pair.after === null ? "removed" : "changed";
  return { kind: "diagram", ...placed, key, change, edgesAdded: null, edgesRemoved: null, ...pair };
};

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
    const segments = segmentsOf(was.name, now.name);
    changed.push({ field: TITLE, line: now.line, old: false, segments });
  }
  const names = [
    ...now.fields.keys(),
    ...[...was.fields.keys()].filter((name) => !now.fields.has(name)),
  ];
  for (const name of names) {
    const earlier = was.fields.get(name);
    const a = earlier?.value ?? "";
    const b = now.fields.get(name);
    if (a === (b?.value ?? "")) continue;
    changed.push({
      field: name,
      // A field the new side no longer has is placed on the old side, where it was.
      line: b?.line ?? earlier?.line ?? now.line,
      old: b === undefined && earlier !== undefined,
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
      fields.push({ field: name, line, old: false, segments });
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
  const [before, after] = versionsOf(beforeAt, afterAt);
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
      paragraphs: removed.map(({ text }) => text),
      oldLine: first.line,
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

/**
 * Units in the new side's page order; units that land on the same line in their old order,
 * and a unit with no old line (an added one) after those that have one.
 */
function byOrderOfUnits(a: TextUnit, b: TextUnit): number {
  if (a.order !== b.order) return a.order - b.order;
  if (a.oldLine !== null && b.oldLine !== null) return a.oldLine - b.oldLine;
  return a.oldLine === b.oldLine ? 0 : a.oldLine === null ? 1 : -1;
}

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
  const none = { text: null, before: null, after: null, paragraphs: null, oldLine: null };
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
            ? { kind: "removed", ...onOld(item.line), ...none, text: item.text, oldLine: item.line }
            : {
                kind: "changed",
                ...onNew(partner.line),
                ...none,
                before: item.text,
                after: partner.text,
                oldLine: item.line,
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
