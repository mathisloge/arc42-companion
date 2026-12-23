/** The model of the Change summary: what changed, as facts, never how it is said. */
import type { Diagram } from "../../diagrams/index.js";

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

/** A changed field of an Entry on both sides: its words on each side, its segments, its changed runs. */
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

/** A field of a restructured Entry with text found nowhere on the old side: that text is `add`. */
export interface FieldAddition {
  readonly field: FieldName;
  readonly line: number;
  readonly after: Words;
  readonly segments: readonly Segment[];
  /** Each stretch of added words. */
  readonly added: readonly Span[];
}

/** A field of an added or removed Entry: its name and its value. */
export interface FieldValue {
  readonly field: FieldName;
  readonly value: Words;
}

/** Where an item lives: its line on its side, and where it sorts among the new side's lines. */
export interface Placed {
  readonly line: number;
  /** Whether `line` is a line of the old side (a removed item), which is never a link. */
  readonly old: boolean;
  /** Its place in the new side's page order. */
  readonly order: number;
}

/** The parent section an item left and the one it is in now, by their titles. */
export interface Route {
  readonly from: string;
  readonly to: string;
}

/** What happened to one Entry, by kind. */
export type EntryFacts = Placed & {
  /** `Glossary term`, `Quality goal`, …; null where neither form nor anchor names one. */
  readonly entryKind: string | null;
  readonly name: string;
} & (
    | {
        readonly kind: "added" | "removed";
        /** Its fields after its name on its one side, in page order. */
        readonly values: readonly FieldValue[];
      }
    | { readonly kind: "changed"; readonly fields: readonly FieldChange[] }
    | {
        readonly kind: "renamed";
        /** Its old id. */
        readonly was: string;
        /** Null when it kept its parent section. */
        readonly moved: Route | null;
        readonly fields: readonly FieldChange[];
      }
    | { readonly kind: "moved"; readonly moved: Route; readonly fields: readonly FieldChange[] }
    | {
        readonly kind: "restructured";
        /** The old line of its first matched long unit. */
        readonly from: number;
        /** The id token that opens that unit's paragraph or row; null for none. */
        readonly was: string | null;
        readonly fields: readonly FieldAddition[];
      }
  );

/** A changed Entry, with its changed child Entries. */
export type EntryChange = EntryFacts & { readonly children: readonly EntryChange[] };

export type SectionItem = Placed & { readonly title: string } & (
    | { readonly kind: "section_added" }
    /** `lines`: its lines, its sub-sections included. */
    | { readonly kind: "section_removed"; readonly lines: number }
    | { readonly kind: "section_moved"; readonly moved: Route }
  );

/** One paragraph or table row of section text, or the section's removed template text. */
export type TextUnit = Placed &
  (
    | { readonly kind: "added" | "removed"; readonly text: Words }
    | { readonly kind: "changed"; readonly before: Words; readonly after: Words }
    /** `paragraphs`: the removed paragraphs, each as its text without markup. */
    | { readonly kind: "template"; readonly paragraphs: readonly string[] }
  );

export interface SectionTextItem extends Placed {
  readonly kind: "section_text";
  readonly title: string;
  readonly units: readonly TextUnit[];
}

/** A changed diagram's versions: an added one has no before, a removed one no after. */
export type DiagramSides =
  | { readonly change: "added"; readonly before: null; readonly after: Diagram }
  | { readonly change: "removed"; readonly before: Diagram; readonly after: null }
  | { readonly change: "changed"; readonly before: Diagram; readonly after: Diagram };

export type DiagramItem = Placed & {
  readonly kind: "diagram";
  readonly key: string;
} & DiagramSides;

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
export const onNew = (line: number): Placed => ({ line, old: false, order: line });

export const byOrder = <T extends Placed & { readonly kind: Item["kind"] }>(a: T, b: T): number =>
  a.order - b.order || RANK[a.kind] - RANK[b.kind];
