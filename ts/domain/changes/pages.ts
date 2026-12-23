/**
 * Two versions of a page read for the Change summary (`readPages`): each one's sections,
 * Entries with their fields, text outside Entries, help text and diagrams, from its decorated
 * outline. How a chapter is read is decided across both sides: a chapter not in plugin form on
 * the new side is read line by line on both; one not in plugin form only on the old side is a
 * restructure, whose old side is read as units to match against the new Entries.
 */
import path from "node:path";

import { extractDiagrams, type Diagram } from "../../diagrams/index.js";
import {
  isFieldBlock,
  proseLineOf,
  rowLine,
  sectionsBelow,
  titleOf,
  type Brought,
  type Page,
} from "../../document/index.js";
import { groupOf, idToken } from "../../entries/index.js";
import type { ChapterKey } from "../../workspace/index.js";
import { readingMode, type ReadingMode } from "../chapters.js";
import {
  outlineOf,
  sectionOf,
  type Block as OutlineBlock,
  type Entry as OutlineEntry,
  type Section as OutlineSection,
} from "../outline.js";
import { shownIn, type PageAt } from "../text.js";
import type { Fact, FieldName, Placed, Word, Words } from "./model.js";
import { lineMap } from "./sequences.js";
import { fieldKey, keyOf, textKey, wordsOf } from "./words.js";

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
  /** The adopted D2 file a diagram is drawn from, absolute; null for an inline one. */
  readonly fileOf: (diagram: Diagram) => string | null;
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
    fileOf: ({ source }) =>
      source.adopted && unit !== undefined ? path.join(unit.folder, source.file) : null,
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

const PROSE: FieldName = { kind: "prose" };

/** A field value of an Entry, by its name. */
interface Field {
  readonly name: FieldName;
  value: Words;
  readonly line: number;
}

// ---------------------------------------------------------------------------------------
// The model of a page: sections, Entries, section text, help text and diagrams

/** A section of the model: a heading that is no Entry, matched by anchor, else by title. */
export interface SectionNode {
  readonly key: string;
  readonly title: string;
  readonly line: number;
  /** Its lines, sub-sections included: from its heading to its section end. */
  readonly lines: number;
  /** The section around it; null directly under the page's title. */
  readonly parent: SectionNode | null;
  readonly within: readonly string[];
}

export interface Entry {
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
export interface Help {
  readonly section: string;
  readonly text: string;
  readonly line: number;
  readonly within: readonly string[];
}

/** A paragraph or table row outside every Entry, a table's header row among them. */
export interface Loose extends Omit<Help, "text"> {
  readonly key: string;
  readonly text: Words;
  /** Whether it is the header row of a table, which is compared with header rows only. */
  readonly header: boolean;
}

/**
 * A unit of the old side of a restructure: a paragraph, or one cell of a table row. Its words
 * are those it is matched by: without markup, Labels and id tokens.
 */
export interface OldUnit extends Loose {
  readonly words: readonly string[];
  /** The line of the paragraph or row it belongs to, which its short units share. */
  readonly group: number;
  /** The id token that opens its paragraph or row; null when there is none. */
  readonly id: string | null;
}

export interface DiagramPiece {
  readonly diagram: Diagram;
  /** Its source block's text: a diagram whose text differs changed. */
  readonly key: string;
  /** The adopted D2 file it is drawn from, absolute; null for an inline one. */
  readonly file: string | null;
  readonly line: number;
  readonly within: readonly string[];
}

export interface PageModel {
  readonly title: string | null;
  readonly sections: Map<string, SectionNode>;
  readonly entries: Entry[];
  readonly loose: Loose[];
  readonly help: Help[];
  /** The units of the old side of a restructure. */
  readonly units: OldUnit[];
  readonly diagrams: Map<Diagram, DiagramPiece>;
  /** Every diagram of the page, as `diagramKey` and `matchBefore` take them. */
  readonly drawn: readonly Diagram[];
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

const emptyModel = (): PageModel => ({
  title: null,
  sections: new Map(),
  entries: [],
  loose: [],
  help: [],
  units: [],
  diagrams: new Map(),
  drawn: [],
});

export const isIdToken = (word: Word): boolean =>
  typeof word === "string" && idToken(word) !== null;

/** The words of a text that are compared in a restructure, as keys: all but its id tokens. */
export const matchWords = (text: Words): string[] =>
  text.filter((word) => !isIdToken(word)).map(keyOf);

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
function modelOf(version: PageVersion): PageModel {
  const { page, outline, show, restructured } = version;
  if (page === null || outline === null) return emptyModel();
  // The old side of a restructure has no Entries either: it is read as units.
  const byLine = (section: OutlineSection): boolean =>
    version.byLine(section) || restructured(section);
  const title = titleOf(outline)?.heading ?? null;
  const model: PageModel = {
    ...emptyModel(),
    drawn: version.diagrams,
    title: title === null ? null : show(title.text),
  };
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
          model.diagrams.set(diagram, {
            diagram,
            key,
            file: version.fileOf(diagram),
            line: start,
            within: around.within,
          });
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

/** The two versions of a page, read for comparing. */
export interface Pages {
  readonly old: PageModel;
  readonly now: PageModel;
  /** What the page is called: its title, or its file name where it has none. */
  readonly name: string;
  /** The language its sentences are read in; English for a page in no unit. */
  readonly language: string;
  /** The place of a line of the old side, sorted where it lands on the new side. */
  readonly onOld: (line: number) => Placed;
}

/** Read the two versions of a page. */
export function readPages(beforeAt: PageAt, afterAt: PageAt): Pages {
  const [before, after] = versionsOf(beforeAt, afterAt);
  const [old, now] = [modelOf(before), modelOf(after)];
  const lands = lineMap(before.page, after.page);
  return {
    old,
    now,
    name: now.title ?? old.title ?? path.posix.basename(afterAt.name),
    language: (afterAt.unit ?? beforeAt.unit)?.labels.language ?? "en",
    onOld: (line) => ({ line, old: true, order: lands(line) }),
  };
}
