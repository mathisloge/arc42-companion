/**
 * The Change summary of one page as the grouped model of ADR 0027 (tool-package.md, *The
 * Change summary*): what changed between two versions of a page, by Entry, nested as the
 * page's headings nest. An Entry is one on both sides when the two share an anchor (a table
 * row without one by its first cell); a changed field is split into word segments, by its
 * sentences first. Sections are matched by anchor, else by title; the rest of the text by
 * paragraph and table row, grouped by section. A chapter not in plugin form on the new side is read line by line on
 * both sides, as section text. A restructure (the old side not in plugin form, the new side in
 * it) matches the old side's paragraphs and table cells, whole words in order, against the new
 * Entries; old text found nowhere is removed or reworded. Every name and value is its text
 * without markup, and a line with no prose its facts (`Fact`), never words. A D2 diagram is named and matched as `diagrams` names it (`diagramKey`,
 * `matchBefore`). The model says what changed, never how: `commands` words it (the said
 * model) and lays it out.
 */
import path from "node:path";

import { diagramKey, extractDiagrams, matchBefore, type Diagram } from "../diagrams/index.js";
import {
  isFieldBlock,
  proseLineOf,
  rowLine,
  sectionsBelow,
  titleOf,
  type Brought,
  type Page,
} from "../document/index.js";
import { groupOf, idToken } from "../entries/index.js";
import type { ChapterKey } from "../workspace/index.js";
import { readingMode, type ReadingMode } from "./chapters.js";
import {
  outlineOf,
  sectionOf,
  type Block as OutlineBlock,
  type Entry as OutlineEntry,
  type Section as OutlineSection,
} from "./outline.js";
import { shownIn, type PageAt } from "./text.js";
import { common, lineMap, segmentsOf } from "./sequences.js";

// ---------------------------------------------------------------------------------------
// The model

/**
 * A line with no prose, as its facts: what it brings in (an include, an image, another block
 * macro with its name) and its target, or a code block's line count.
 */
export type Fact =
  | { readonly kind: "include" | "image"; readonly target: string }
  | { readonly kind: "macro"; readonly name: string; readonly target: string }
  | { readonly kind: "code"; readonly lines: number };

/** A word of a text: a word of prose, or a line with no prose as its facts. */
export type Word = string | Fact;

/** A text as its words, in order. */
export type Words = readonly Word[];

/**
 * A field's name: as the page names it, or, where the page names none, a fact: a cell's
 * column under an empty header (counted from 1), a heading Entry's title, or its prose.
 */
export type FieldName =
  | string
  | { readonly kind: "column"; readonly column: number }
  | { readonly kind: "title" | "prose" };

/** A run of words of a changed field: the same on both sides, added, or deleted. */
export interface Segment {
  readonly op: "same" | "add" | "del";
  readonly words: Words;
}

/** A stretch of one side's words: from `from` up to, not including, `to`. */
export interface Span {
  readonly from: number;
  readonly to: number;
}

/**
 * A changed run: a longest stretch of segments that are not `same`, as the span of the words
 * it holds on each side. A side with no words in the run has an empty span where they would
 * be, so the words around it on that side are that side's own.
 */
export interface Run {
  readonly before: Span;
  readonly after: Span;
}

/**
 * A changed field of an Entry: its words on each side, as segments, and its changed runs. A
 * restructured Entry's field has no old side of its own: `before` holds its words not marked
 * added (those found on the old side, and id tokens), no reader uses it, and every run has an
 * empty `before` span.
 */
export interface FieldChange {
  readonly field: FieldName;
  /** Its line: on the new side, or on the old side (`old`) for a field the new side no longer has. */
  readonly line: number;
  readonly old: boolean;
  readonly before: Words;
  readonly after: Words;
  readonly segments: readonly Segment[];
  readonly runs: readonly Run[];
}

/** A field of an added or removed Entry: its name and its value. */
export interface FieldValue {
  readonly field: FieldName;
  readonly value: Words;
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
   * An added Entry's fields after its name, or a removed one's on the old side, in page
   * order, each with its name; empty for none or another kind.
   */
  readonly values: readonly FieldValue[];
  /** A renamed Entry's old id; a restructured one's id token on the old side, if any. */
  readonly was: string | null;
  /** A restructured Entry's old line: that of its first matched long unit. */
  readonly from: number | null;
  /** A moved Entry's old and new parent section; null when it did not move. */
  readonly fromSection: string | null;
  readonly toSection: string | null;
  readonly fields: readonly FieldChange[];
  readonly children: EntryChange[];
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
  readonly text: Words | null;
  readonly before: Words | null;
  readonly after: Words | null;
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
  readonly text: Words;
  /** Its line on the old side. */
  readonly line: number;
}

/** The Change summary of one file: its items in the new side's page order, and the counts. */
export interface FileSummary {
  readonly items: readonly Item[];
  readonly reworded: readonly Reworded[];
  readonly counts: Counts;
  /**
   * The line its first change is at, on the new side or, for old text, where that lands there:
   * the first item's, or with no item the first reworded text's. Null only when nothing changed.
   */
  readonly firstLine: number | null;
}

/** A summary from its sorted items and its old texts found nowhere; `at` lands an old line. */
function summaryOf(
  items: readonly Item[],
  reworded: readonly Reworded[] = [],
  at: (line: number) => number = (line) => line,
): FileSummary {
  const [item] = items;
  const [text] = reworded;
  const ofText = text === undefined ? null : at(text.line);
  const firstLine = item === undefined ? ofText : item.old ? item.order : item.line;
  return { items, reworded, counts: countsOf(items, reworded.length), firstLine };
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
  if (before === after) return summaryOf([]);
  const change = before === null ? "added" : after === null ? "removed" : "changed";
  const old = change === "removed";
  return summaryOf([{ kind: "file", change, name, line: 1, old, order: 1 }]);
}

/**
 * The Change summary of an adopted D2 file (one a `d2::` macro names), from its text `before`
 * to its text `after`: one diagram item keyed `key`, as its owning page's macro names it, with
 * its diagrams on each side (null where the file was not there or is gone), at the file's line
 * 1; none when the texts are equal.
 */
export function adoptedChangesOf(
  key: string,
  texts: { readonly before: string | null; readonly after: string | null },
  pair: { readonly before: Diagram | null; readonly after: Diagram | null },
): FileSummary {
  if (texts.before === texts.after) return summaryOf([]);
  return summaryOf([diagram(key, { line: 1, old: pair.after === null, order: 1 }, pair)]);
}

/** The counts of a file's items and of its old units found nowhere. */
function countsOf(items: readonly Item[], reworded: number): Counts {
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
  /** How the version shows a text of its own as text. */
  readonly show: (text: string) => string;
  /** The page's diagrams, as `extractDiagrams` reads them. */
  readonly diagrams: readonly Diagram[];
}

/** The reading mode of each chapter a version's decorated outline holds, by chapter key. */
function modesOf(
  at: PageAt,
  outline: OutlineSection | null,
): (key: ChapterKey | null) => ReadingMode | null {
  const held = new Set<ChapterKey>();
  for (const section of outline === null ? [] : [outline, ...sectionsBelow(outline)])
    if (section.chapter !== null) held.add(section.chapter);
  return (key) => (key === null || !held.has(key) ? null : readingMode(at.unit, key));
}

/** A version of a page, read through its decorated outline. */
function versionOf(
  at: PageAt,
  outline: OutlineSection | null,
  reading: Pick<PageVersion, "byLine" | "restructured">,
): PageVersion {
  const { unit, name, page } = at;
  const diagrams =
    page === null
      ? []
      : extractDiagrams(name, page, unit?.styleTarget ?? (() => false), unit?.diagramSources ?? [])
          .diagrams;
  return {
    page,
    outline,
    show: page === null ? (text) => text : shownIn(at, page),
    diagrams,
    ...reading,
  };
}

/**
 * The two versions of a page and how each section is read. Each side's reading mode is its
 * outline's; the one rule across the two sides is the summary's own. A chapter read line by
 * line on the new side is read line by line on both sides; one read line by line only on the
 * old side is a restructure there when the new side reads it by Entries.
 */
function versionsOf(beforeAt: PageAt, afterAt: PageAt): [PageVersion, PageVersion] {
  const [was, now] = [outlineOf(beforeAt), outlineOf(afterAt)];
  const nowMode = modesOf(afterAt, now);
  const wasMode = (section: OutlineSection): ReadingMode =>
    readingMode(beforeAt.unit, section.chapter);
  const isMode = (section: OutlineSection): ReadingMode =>
    readingMode(afterAt.unit, section.chapter);
  const before = versionOf(beforeAt, was, {
    byLine: (section) =>
      (wasMode(section) === "lines" && nowMode(section.chapter) !== "entries") ||
      nowMode(section.chapter) === "lines",
    restructured: (section) =>
      wasMode(section) === "lines" && nowMode(section.chapter) === "entries",
  });
  const after = versionOf(afterAt, now, {
    byLine: (section) => isMode(section) === "lines",
    restructured: () => false,
  });
  return [before, after];
}

/** The field of a heading Entry's prose, and of its title. */
const PROSE: FieldName = { kind: "prose" };
const TITLE: FieldName = { kind: "title" };

/** A text's words: separated by whitespace. */
const wordsOf = (text: string): string[] => text.split(/\s+/u).filter(Boolean);

/** What a word is compared by: its prose, or its facts. */
const keyOf = (word: Word): string =>
  typeof word === "string" ? word : `\u0000${JSON.stringify(word)}`;

/**
 * A text as its sentences, each a stretch of whole words: those the Unicode sentence rules find
 * in its words joined by single spaces (an end inside a word does not count), and each line
 * with no prose on its own.
 */
function sentencesOf(text: Words, language: string): Words[] {
  const segmenter = new Intl.Segmenter(language, { granularity: "sentence" });
  const sentences: Words[] = [];
  let prose: string[] = [];
  const close = (): void => {
    const starts = new Set([...segmenter.segment(prose.join(" "))].map(({ index }) => index));
    let sentence: string[] = [];
    let at = 0;
    for (const word of prose) {
      if (starts.has(at)) {
        sentence = [];
        sentences.push(sentence);
      }
      sentence.push(word);
      at += word.length + 1;
    }
    prose = [];
  };
  for (const word of text) {
    if (typeof word === "string") {
      prose.push(word);
      continue;
    }
    close();
    sentences.push([word]);
  }
  close();
  return sentences;
}

/** What a text is compared by. */
const textKey = (words: Words): string => words.map(keyOf).join(" ");

/** What a field is told apart by within its Entry. */
const fieldKey = (name: FieldName): string =>
  typeof name === "string" ? name : `\u0000${JSON.stringify(name)}`;

/** A field value of an Entry, by its name. */
interface Field {
  readonly name: FieldName;
  value: Words;
  readonly line: number;
}

// ---------------------------------------------------------------------------------------
// The model of a page: sections, Entries, section text, help text and diagrams

/** A section of the model: a heading that is no Entry, matched by anchor, else by title. */
interface SectionNode {
  readonly key: string;
  readonly title: string;
  readonly line: number;
  /** Its lines, sub-sections included: from its heading to its section end. */
  readonly lines: number;
  /** The section around it; null directly under the page's title. */
  readonly parent: SectionNode | null;
  readonly within: readonly string[];
}

interface Entry {
  /** What it is matched by: its anchors, or for a row without one, the cell that names it. */
  readonly keys: readonly string[];
  /** Its own id: its first anchor that is not a group's; null for a row without anchors. */
  readonly id: string | null;
  readonly kind: string | null;
  readonly name: string;
  /** The field (`fieldKey`) that holds a table row's name; null for a heading. */
  readonly nameField: string | null;
  readonly line: number;
  /** The innermost heading around it, Entry or section, the page's title aside. */
  readonly parent: Entry | SectionNode | null;
  /** The innermost Entry around it. */
  readonly owner: Entry | null;
  /** Its fields, by `fieldKey`. */
  readonly fields: Map<string, Field>;
  readonly within: readonly string[];
}

/** A paragraph of help text. */
interface Help {
  readonly section: string;
  readonly text: string;
  readonly line: number;
  readonly within: readonly string[];
}

/** A paragraph or table row outside every Entry, a table's header row among them. */
interface Loose extends Omit<Help, "text"> {
  readonly key: string;
  readonly text: Words;
  /** Whether it is the header row of a table, which is compared with header rows only. */
  readonly header: boolean;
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
  readonly sections: Map<string, SectionNode>;
  readonly entries: Entry[];
  readonly loose: Loose[];
  readonly help: Help[];
  /** The units of the old side of a restructure. */
  readonly units: OldUnit[];
  readonly diagrams: Map<Diagram, DiagramPiece>;
}

/** Where the walk of the outline stands: what is open around a section's blocks. */
interface Around {
  /** The keys of the sections open around it, the page's title included. */
  readonly within: readonly string[];
  /** The innermost section open around it, the page's title included; null for none. */
  readonly section: SectionNode | null;
  /** The innermost Entry or section around it, the page's title aside. */
  readonly parent: Entry | SectionNode | null;
  /** The Entry whose field its text is, and the field; null outside an Entry's own text. */
  readonly open: { readonly entry: Entry; readonly field: FieldName } | null;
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

const isIdToken = (word: Word): boolean => typeof word === "string" && idToken(word) !== null;

/** The words of a text that are compared in a restructure, as keys: all but its id tokens. */
const matchWords = (text: Words): string[] => text.filter((word) => !isIdToken(word)).map(keyOf);

/** The id token a text opens with, without its colon; null when it opens with none. */
function openingId([first]: Words): string | null {
  return typeof first === "string" ? idToken(first) : null;
}

/** `key`, or, when `map` holds it already, `key#2`, `key#3`, … */
function unique(map: ReadonlyMap<string, unknown>, key: string): string {
  let candidate = key;
  for (let n = 2; map.has(candidate); n += 1) candidate = `${key}#${n}`;
  return candidate;
}

/** Add a value to an Entry's field; a field met again (a paragraph more of its text) grows. */
function addField(entry: Entry, name: FieldName, value: Words, line: number): void {
  const known = entry.fields.get(fieldKey(name));
  if (known === undefined) entry.fields.set(fieldKey(name), { name, value, line });
  else known.value = [...known.value, ...value];
}

/** What a block of the outline reads as in the summary. */
type Piece =
  | {
      readonly type: "row";
      readonly start: number;
      /** Its Entry kind name, as the outline decorates the row. */
      readonly entryKind: string | null;
      readonly anchors: readonly string[];
      /** The index of the cell that names its Entry. */
      readonly naming: number;
      readonly cells: readonly (readonly [FieldName, string])[];
      /** The line of each cell. */
      readonly lines: readonly number[];
    }
  | {
      readonly type: "field";
      readonly start: number;
      readonly name: string;
      readonly value: Words;
    }
  | { readonly type: "text"; readonly start: number; readonly key: string; readonly text: Words }
  | { readonly type: "help"; readonly start: number; readonly text: string }
  | {
      readonly type: "diagram";
      readonly start: number;
      readonly diagram: Diagram;
      readonly key: string;
    };

/** What a line brings in, as its facts. */
function factOf(brought: Brought): Fact {
  switch (brought.kind) {
    case "include":
      return { kind: "include", target: brought.include.target };
    case "image":
      return { kind: "image", target: brought.image.target };
    case "macro":
      return { kind: "macro", name: brought.macro.name, target: brought.macro.target };
    default:
      return brought satisfies never;
  }
}

/**
 * A block as the summary reads it, its texts shown without markup: a line that brings
 * something in (an include, an image, a block macro) reads as its facts, a code block as its
 * length. Null for a paragraph without text.
 */
function pieceOf(page: Page, block: OutlineBlock, version: PageVersion): Piece | null {
  const { show } = version;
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
      const text = [{ kind: "code", lines: source.content.length } as const];
      return { type: "text", start: source.line, key: source.text, text };
    }
    case "row": {
      const { table, row, start, anchors, entryKind } = block;
      const names = table.header.cells.map(({ text }) => show(text));
      const cells = row.cells.map(({ text }, column): readonly [FieldName, string] => {
        const name = names[column] ?? "";
        return [name === "" ? { kind: "column", column: column + 1 } : name, show(text)];
      });
      const lines = row.cells.map(({ line }) => line);
      const nameCell = block.holder?.nameCell ?? null;
      const naming = nameCell === null ? 0 : row.cells.indexOf(nameCell);
      return { type: "row", start, anchors, entryKind, naming, cells, lines };
    }
    case "field": {
      if (block.row !== null) {
        const value = wordsOf(block.values.map(show).join(" | "));
        return { type: "field", start: block.start, name: show(block.name), value };
      }
      const name = show(proseLineOf(block.name, page.format).text);
      return { type: "field", start: block.start, name, value: wordsOf(join(block.values, " ")) };
    }
    case "brought": {
      const fact = factOf(block.brought);
      // A `d2::` macro draws a diagram from its adopted D2 file: a diagram, keyed by its line,
      // so it changes exactly when its macro line is added or removed.
      const diagram = version.diagrams.find(
        ({ kind, line, source }) => kind === "d2" && source.adopted && line === block.start,
      );
      if (diagram !== undefined)
        return { type: "diagram", start: block.start, diagram, key: keyOf(fact) };
      return { type: "text", start: block.start, key: keyOf(fact), text: [fact] };
    }
    case "help":
      return { type: "help", start: block.start, text: block.lines.map(show).join(" ") };
    case "paragraph": {
      const text = wordsOf(join(block.lines, " "));
      return text.length === 0 ? null : { type: "text", start: block.start, key: "", text };
    }
    default:
      return block satisfies never;
  }
}

/** The model of a version of a page, read by walking its decorated outline. */
function modelOf(version: PageVersion): Model {
  const { page, outline, show, restructured } = version;
  if (page === null || outline === null) return emptyModel();
  // The old side of a restructure has no Entries either: it is read as units.
  const byLine = (section: OutlineSection): boolean =>
    version.byLine(section) || restructured(section);
  const title = titleOf(outline)?.heading ?? null;
  const model: Model = { ...emptyModel(), title: title === null ? null : show(title.text) };
  /** The model's Entry of each row Entry of the outline, for the parts of its detail block. */
  const rowEntries = new Map<OutlineEntry, Entry>();

  /** The header rows of the page's tables, in page order: a field block has none. */
  const headers = page.tables.flatMap((table) => {
    const text = wordsOf(table.header.cells.map((cell) => show(cell.text)).join(" | "));
    return isFieldBlock(table) ? [] : [{ line: rowLine(table.header), text }];
  });

  /** A section's own blocks with what is open around them. */
  const read = (section: OutlineSection, around: Around): void => {
    const looseOf = (key: string, text: Words, line: number): Loose => ({
      section: around.section?.key ?? "",
      key: key || textKey(text),
      text,
      header: false,
      line,
      within: around.within,
    });
    /**
     * A unit of a restructure's old side, compared by the words of `compared`; one without a
     * word to compare (only an id token, or empty) is none.
     */
    const unitOf = (
      text: Words,
      compared: Words,
      at: { line: number; group: number; id: string | null },
    ): void => {
      const words = matchWords(compared);
      if (words.length === 0) return;
      model.units.push({ ...looseOf("", text, at.line), words, group: at.group, id: at.id });
    };
    /** A paragraph unit: the id token it opens with is no part of its text. */
    const paragraph = (text: Words, label: string | null, line: number): void => {
      const id = label === null ? openingId(text) : null;
      const shown = id === null ? text : text.slice(1);
      const prefix = label === null ? [] : wordsOf(`${label}:`);
      unitOf([...prefix, ...shown], shown, { line, group: line, id });
    };
    const { open } = around;
    // A header row belongs to no Entry, so it is section text, also where an Entry is open around it.
    const above = headers.filter(({ line }) => sectionOf(outline, line) === section);
    const headersBefore = (line: number): void => {
      while (above[0] !== undefined && above[0].line < line) {
        const { text, line: at } = above[0];
        model.loose.push({ ...looseOf(`header:${textKey(text)}`, text, at), header: true });
        above.shift();
      }
    };
    for (const block of section.blocks) {
      headersBefore(block.start);
      const piece = pieceOf(page, block, version);
      if (piece === null) continue;
      // A block of a detail block is a part of its row's Entry (`Detail`, `outline.ts`).
      const part =
        block.kind !== "row" && block.holder?.row != null && !byLine(section)
          ? rowEntries.get(block.holder)
          : undefined;
      switch (piece.type) {
        case "row": {
          if (restructured(section)) {
            // A row opens with an id token when its first cell is one.
            const id = idToken((piece.cells[0]?.[1] ?? "").trim());
            for (const [index, [, cell]] of piece.cells.entries()) {
              const line = piece.lines[index] ?? piece.start;
              unitOf(wordsOf(cell), wordsOf(cell), { line, group: piece.start, id });
            }
            break;
          }
          if (byLine(section)) {
            const text = wordsOf(piece.cells.map(([, cell]) => cell).join(" | "));
            model.loose.push(looseOf("", text, piece.start));
            break;
          }
          const [column, name] = piece.cells[piece.naming] ?? ["", ""];
          const nameField = fieldKey(column);
          const { anchors } = piece;
          const entry: Entry = {
            keys:
              anchors.length > 0
                ? anchors.map((anchor) => `#${anchor}`)
                : [`row:${nameField}:${name}`],
            id: anchors[0] ?? null,
            kind: piece.entryKind,
            name,
            nameField,
            line: piece.start,
            parent: around.parent,
            owner: around.owner,
            fields: new Map(
              piece.cells.map(([cellName, text]) => [
                fieldKey(cellName),
                { name: cellName, value: wordsOf(text), line: piece.start },
              ]),
            ),
            within: around.within,
          };
          model.entries.push(entry);
          if (block.holder !== null) rowEntries.set(block.holder, entry);
          break;
        }
        case "field": {
          if (restructured(section)) paragraph(piece.value, piece.name, piece.start);
          else if (part !== undefined) addField(part, piece.name, piece.value, piece.start);
          else if (open !== null && !byLine(section))
            addField(open.entry, piece.name, piece.value, piece.start);
          else {
            const text = [...wordsOf(`${piece.name}:`), ...piece.value];
            model.loose.push(looseOf("", text, piece.start));
          }
          break;
        }
        case "text": {
          if (restructured(section)) paragraph(piece.text, null, piece.start);
          // A detail block's title is no field of its Entry: its fields are its field blocks.
          else if (part !== undefined) break;
          else if (open !== null && !byLine(section))
            addField(open.entry, open.field, piece.text, piece.start);
          else model.loose.push(looseOf(piece.key, piece.text, piece.start));
          break;
        }
        case "help": {
          const { text, start: line } = piece;
          model.help.push({
            section: around.section?.key ?? "",
            text,
            line,
            within: around.within,
          });
          break;
        }
        case "diagram": {
          const { diagram, key, start } = piece;
          model.diagrams.set(diagram, { diagram, key, line: start, within: around.within });
          break;
        }
      }
    }
    headersBefore(Infinity);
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
    // An id heading is no Entry of the Change summary (`Entry`, `outline.ts`).
    const isEntry = section.entry !== null && !section.entry.idHeading;
    if (around.open !== null && !isEntry && !section.title) {
      return { ...around, open: { entry: around.open.entry, field: name } };
    }
    if (isEntry && !byLine(section)) {
      const { anchors } = heading;
      const entry: Entry = {
        keys: anchors.map((anchor) => `#${anchor}`),
        id: anchors.find((id) => groupOf(id) === null) ?? anchors[0] ?? null,
        kind: section.entryKind,
        name,
        nameField: null,
        line: heading.line,
        parent: around.parent,
        owner: around.owner,
        fields: new Map(),
        within: around.within,
      };
      model.entries.push(entry);
      return { ...around, parent: entry, open: { entry, field: PROSE }, owner: entry };
    }
    const key = unique(model.sections, heading.anchors[0] ?? `title:${name}`);
    const found: SectionNode = {
      key,
      title: name,
      line: heading.line,
      lines: section.end - section.start,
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
function nearestSection(around: Around): SectionNode | null {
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

/** A changed diagram. */
const diagram = (
  key: string,
  placed: Placed,
  pair: { before: Diagram | null; after: Diagram | null },
): DiagramItem => {
  const change = pair.before === null ? "added" : pair.after === null ? "removed" : "changed";
  const { before, after } = pair;
  return {
    kind: "diagram",
    ...placed,
    key,
    change,
    before,
    after,
  };
};

const byOrder = <T extends Placed & { readonly kind: Item["kind"] }>(a: T, b: T): number =>
  a.order - b.order || RANK[a.kind] - RANK[b.kind];

/** An Entry's fields beside its name (a row's cells but the one that names it) that hold a value. */
const valuesOf = (entry: Entry): FieldValue[] =>
  [...entry.fields]
    .filter(([key, { value }]) => key !== entry.nameField && value.length > 0)
    .map(([, { name, value }]) => ({ field: name, value }));

/**
 * A changed field from its segments: each side's words, and each changed run as a span of
 * both sides. The one place a run is cut, so no reader of a run can mix the two sides.
 */
function fieldChange(
  place: Pick<FieldChange, "field" | "line" | "old">,
  segments: readonly Segment[],
): FieldChange {
  const before: Word[] = [];
  const after: Word[] = [];
  const runs: Run[] = [];
  let start: { before: number; after: number } | null = null;
  const close = (): void => {
    if (start === null) return;
    runs.push({
      before: { from: start.before, to: before.length },
      after: { from: start.after, to: after.length },
    });
    start = null;
  };
  for (const { op, words } of segments) {
    if (op === "same") close();
    else start ??= { before: before.length, after: after.length };
    if (op !== "add") before.push(...words);
    if (op !== "del") after.push(...words);
  }
  close();
  return { ...place, before, after, segments, runs };
}

/** The fields of an Entry that differ between its two versions, their sentences read in `language`. */
function changedFields(was: Entry, now: Entry, language: string): FieldChange[] {
  const compared = (a: Words, b: Words): Segment[] =>
    segmentsOf(sentencesOf(a, language), sentencesOf(b, language), keyOf);
  const changed: FieldChange[] = [];
  if (now.nameField === null && was.name !== now.name) {
    const segments = compared(wordsOf(was.name), wordsOf(now.name));
    changed.push(fieldChange({ field: TITLE, line: now.line, old: false }, segments));
  }
  const keys = [
    ...now.fields.keys(),
    ...[...was.fields.keys()].filter((key) => !now.fields.has(key)),
  ];
  for (const key of keys) {
    const earlier = was.fields.get(key);
    const a = earlier?.value ?? [];
    const b = now.fields.get(key);
    if (textKey(a) === textKey(b?.value ?? [])) continue;
    const place = {
      field: b?.name ?? earlier?.name ?? key,
      // A field the new side no longer has is placed on the old side, where it was.
      line: b?.line ?? earlier?.line ?? now.line,
      old: b === undefined && earlier !== undefined,
    };
    changed.push(fieldChange(place, compared(a, b?.value ?? [])));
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

/**
 * The words of an Entry's text in order, as keys, each with the field it stands in (by
 * `fieldKey`; null: its name).
 */
function entryWords(entry: Entry): { words: string[]; spots: [string | null, number][] } {
  const parts: [string | null, Words][] = [
    ...(entry.nameField !== null ? [] : [[null, wordsOf(entry.name)] as [null, Words]]),
    ...[...entry.fields].map(([key, { value }]): [string, Words] => [key, value]),
  ];
  const words: string[] = [];
  const spots: [string | null, number][] = [];
  for (const [field, value] of parts) {
    for (const [index, word] of value.entries()) {
      if (isIdToken(word)) continue;
      words.push(keyOf(word));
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
    for (const [key, { value }] of entry.fields) {
      if (matchWords(value).join(" ") !== short) continue;
      for (const index of value.keys()) cover(entry, key, index);
      matched.add(unit);
      break;
    }
  }
  const taken = new Map<Entry, Taken>();
  for (const [entry, unit] of first) {
    const found = covered.get(entry) ?? new Set();
    const fields: FieldChange[] = [];
    for (const [key, { name, value, line }] of entry.fields) {
      const ops = value.map((word, index) => ({
        word,
        op: isIdToken(word) || found.has(`${key}\u0000${index}`) ? "same" : "add",
      }));
      if (ops.every(({ op }) => op === "same")) continue;
      const segments: Segment[] = [];
      for (const { word, op } of ops) {
        const last = segments.at(-1);
        if (last?.op === op) segments[segments.length - 1] = { op, words: [...last.words, word] };
        else segments.push({ op: op === "add" ? "add" : "same", words: [word] });
      }
      fields.push(fieldChange({ field: name, line, old: false }, segments));
    }
    taken.set(entry, { from: unit.line, was: unit.id, fields });
  }
  return { taken, unmatched: units.filter((unit) => !matched.has(unit)) };
}

/**
 * The Change summary of a page from `before` to `after`, two versions of one file. A chapter
 * not in plugin form on the new side is read line by line on both sides; one not in plugin
 * form only on the old side is a restructure. A diagram drawn from an adopted D2 file in
 * `reviewedElsewhere` (absolute paths: files the write adds or removes, reviewed as their
 * own items) is left out.
 */
export function changesOf(
  beforeAt: PageAt,
  afterAt: PageAt,
  { reviewedElsewhere = new Set() }: { reviewedElsewhere?: ReadonlySet<string> } = {},
): FileSummary {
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
  const nameOf = (node: Entry | SectionNode | null, model: Model): string =>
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
  const sameNode = (was: Entry | SectionNode | null, node: Entry | SectionNode | null): boolean => {
    if (was === null || node === null) return was === node;
    if ("title" in was) return "title" in node && was.key === node.key;
    return pairedNew.get(was) === node;
  };

  // The words of a page in no unit are read as English.
  const language = (afterAt.unit ?? beforeAt.unit)?.labels.language ?? "en";
  const items = new Map<Entry, EntryChange>();
  const base = (entry: Entry) => ({
    entryKind: entry.kind,
    name: entry.name,
    values: [],
    was: null,
    from: null,
    fromSection: null,
    toSection: null,
    fields: [],
    children: [],
  });
  for (const entry of old.entries) {
    if (pairedNew.has(entry) || gone(entry.within)) continue;
    const values = valuesOf(entry);
    items.set(entry, { kind: "removed", ...onOld(entry.line), ...base(entry), values });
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
      const values = valuesOf(entry);
      items.set(entry, { kind: "added", ...onNew(entry.line), ...base(entry), values });
      continue;
    }
    const fields = changedFields(was, entry, language);
    const moved = !sameNode(was.parent, entry.parent);
    const renamed = entry.id !== null && was.id !== null && entry.id !== was.id;
    if (!moved && !renamed && fields.length === 0) continue;
    items.set(entry, {
      kind: renamed ? "renamed" : moved ? "moved" : "changed",
      ...onNew(entry.line),
      ...base(entry),
      was: renamed ? was.id : null,
      fromSection: moved ? nameOf(was.parent, old) : null,
      toSection: moved ? nameOf(entry.parent, now) : null,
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
      fromSection: was === undefined ? null : nameOf(was.parent, old),
      toSection: was === undefined ? null : nameOf(section.parent, now),
    });
  }

  // Old units in no Entry: unchanged section text when the new side holds them in the same
  // section, else removed or reworded.
  const same: Loose[] = [];
  const reworded: Reworded[] = [];
  const free = [...now.loose];
  for (const unit of restructured.unmatched) {
    const index = free.findIndex(
      (item) => item.section === unit.section && textKey(item.text) === textKey(unit.text),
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
  const template = new Map<string, Help[]>();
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

  // Diagrams. One whose adopted D2 file the write adds or removes is left out: the file's own
  // item says so.
  const elsewhere = (drawn: Diagram, { unit }: PageAt): boolean =>
    drawn.source.adopted &&
    unit !== undefined &&
    reviewedElsewhere.has(path.join(unit.folder, drawn.source.file));
  const matched = matchBefore(after.diagrams, before.diagrams);
  const kept = new Set(matched.values());
  for (const item of old.diagrams.values()) {
    if (kept.has(item.diagram) || gone(item.within) || elsewhere(item.diagram, beforeAt)) continue;
    const key = diagramKey(before.diagrams, item.diagram);
    top.push(diagram(key, onOld(item.line), { before: item.diagram, after: null }));
  }
  for (const item of now.diagrams.values()) {
    const matchedBefore = matched.get(item.diagram) ?? null;
    const was = matchedBefore === null ? undefined : old.diagrams.get(matchedBefore);
    if (was !== undefined && was.key === item.key) continue;
    if (elsewhere(item.diagram, afterAt)) continue;
    const key = diagramKey(after.diagrams, item.diagram);
    top.push(diagram(key, onNew(item.line), { before: was?.diagram ?? null, after: item.diagram }));
  }

  return summaryOf(top.toSorted(byOrder), reworded, at);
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
  sameNode: (was: Entry | SectionNode | null, node: Entry | SectionNode | null) => boolean,
): Set<string> {
  const moved = new Set<string>();
  const siblings = new Map<string, { old: string[]; now: string[] }>();
  const group = (parent: SectionNode | null) => {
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
      for (const item of gone) {
        // The first one left of its kind: a header row is never the other version of a text.
        const at = come.findIndex(({ header }) => header === item.header);
        const [partner] = at === -1 ? [] : come.splice(at, 1);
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
      for (const item of come) {
        found.push({ kind: "added", ...onNew(item.line), ...none, text: item.text });
      }
      i = mi + 1;
      j = mj + 1;
    }
    if (found.length > 0) units.set(section, found);
  }
  return units;
}
