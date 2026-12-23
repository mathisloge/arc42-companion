/**
 * A page of a documentation unit: headings, anchors, tables, description-list items,
 * source blocks and comments. Markdown and AsciiDoc pages are read into the same shape
 * by their `Format`. Lines are counted from 1.
 */

/** The name of a page format, as the Setup record's `format` writes it. */
export type FormatName = "markdown" | "asciidoc";

/**
 * A page format, as its adapter in `formats/` gives it. Code outside `document` asks a page's
 * `Format` (or the registry) and never branches on a format's name or suffix; the Antora Site
 * is the exception, because Antora pages are AsciiDoc (`scripts/check-format-locality.mjs`).
 * What the spec treats differently by format is a flag named for that fact (`styleCarrier`,
 * `presentationRoles`). Not all syntax sits here: `inline.ts` and `presentation.ts` also hold
 * patterns of their own, for the inline markup of both formats at once.
 */
export interface Format {
  readonly name: FormatName;
  /** The file suffixes of its pages, with the dot (`.md`). */
  readonly suffixes: readonly [string, ...string[]];
  /** Read a page's text into its structure; async because Asciidoctor.js is. */
  read(text: string): Promise<PageStructure>;
  /** A comment on a line of its own (the Not-yet-written marker, `arc42:ignore`). */
  comment(text: string): string;
  /** A diagram block of `kind` (`d2`) around its content lines; `id` names it where the format writes one. */
  diagramBlock(kind: string, id: string, lines: readonly string[]): string[];
  /** The line that includes the file at `target`; null where the format has no include. */
  include(target: string): string | null;
  /** A link to `target` (a page, with its `#anchor` where it names one) with its text. */
  link(target: string, text: string): string;
  /**
   * How a D2 diagram carries the unit's style (ADR 0006): `pasted` between `# arc42:style`
   * markers, or `include`d from the style file.
   */
  readonly styleCarrier: "pasted" | "include";
  /**
   * The block macros of a page's text without reading the page, which is much quicker: all of
   * `PageStructure.blockMacros`, and perhaps some that the reader finds in a literal text. Null
   * for a format without block macros.
   */
  readonly blockMacros: ((text: string) => readonly BlockMacro[]) | null;
  /** Whether its pages may carry `arc42-` roles (ADR 0025). */
  readonly presentationRoles: boolean;
  /**
   * The id the format generates for a section heading without an explicit id, from its
   * `idTitle`, under the document attributes `attribute` gives (a value, `null` where
   * unset, `undefined` where not set); `taken` says which ids the document already holds,
   * so a repeated id gets its number. Null where the format generates none (Markdown, or
   * AsciiDoc with `sectids` unset).
   */
  sectionId(
    idTitle: string,
    attribute: (name: string) => string | null | undefined,
    taken: (id: string) => boolean,
  ): string | null;
  /** How one line of its pages reads; outside `document`, for the `markup` subcommand. */
  readonly lines: LineSyntax;
}

/** The format's reading of a single line, for the line scan, the outline and `inline.ts`. */
export interface LineSyntax {
  /** Whether the line holds the `arc42:not-yet-written` marker as a comment of its own. */
  isMarker(text: string): boolean;
  /** Whether the line holds content: anything beyond a comment, an anchor, a heading or a blank. */
  isContent(text: string): boolean;
  /** The field name a content line starts with and the text after it; null when none. */
  fieldName(text: string): Omit<FieldName, "line"> | null;
  /** The line without the format's anchor markup. */
  withoutAnchors(text: string): string;
  /** The ids of the explicit anchors written in a text, in order. */
  anchors(text: string): string[];
  /** The links in a text, in the order written, their targets read as the page's links are. */
  links(text: string): TextLink[];
  /** The presentation markup on the line, if it holds any. */
  presentationMarks(text: string, line: number): PresentationMark[];
  /**
   * A text with each attribute reference replaced by the attribute's value (`value` gives
   * it; null where unknown), as the rendered page shows it; an unknown one by its name. The
   * text unchanged in a format without attributes.
   */
  withAttributes(text: string, value: (name: string) => string | null): string;
  /**
   * A prose line without its line markup, as it reads (a list item without its marker, a
   * block title without its dot; empty for a preprocessor line), and whether it opens a
   * paragraph of its own (a list item, a block title) rather than continuing the one above.
   */
  proseLine(text: string): { readonly text: string; readonly opens: boolean };
  /**
   * The page markup a line of chat text holds, as written, in the order found (AC-CHAT-01):
   * what reads as markup outside a rendered page. Inline code spans hold none, and a table
   * row is none by itself.
   */
  markup(text: string): string[];
}

/** Presentation markup on one line of a page: an attribute list, a role wrapper or a class. */
export interface PresentationMark {
  readonly line: number;
  /** The roles (AsciiDoc) or classes (Markdown) it names; may be empty for a Markdown mark. */
  readonly roles: readonly string[];
}

/**
 * Lines of a page that are not plain prose, from their first line to their last: front
 * matter, a code block, a comment over several lines, or the template's help block.
 */
export interface Region {
  readonly kind: "front-matter" | "code" | "comment" | "help";
  readonly start: number;
  readonly end: number;
}

/**
 * A section heading. `level` counts the `#` or `=` characters; `text` is the title without
 * the inline anchors at its start (AsciiDoc `== [[old-id]]Title`).
 */
export interface Heading {
  level: number;
  text: string;
  line: number;
  /** The first explicit anchor on or above the heading. */
  anchor: string | null;
  /**
   * Every explicit anchor on or above the heading, first to last: a brownfield alias kept
   * above a fixed anchor names the heading too, and the inline anchors in its title follow
   * the anchors above it.
   */
  anchors: string[];
  /**
   * The anchors on lines of their own above the heading where its format renders only the
   * last of them (AsciiDoc block anchors, first to last, CR-LNK-11); empty in a format that
   * renders each (Markdown).
   */
  blockAnchors: Anchor[];
  /**
   * The title as its format generates a section id from it (AsciiDoc: the title as
   * Asciidoctor converts it); null where the format generates no id for the heading (its id
   * is written, or Markdown).
   */
  idTitle: string | null;
  /** Whether it is the page's title (`= …`), which gets a generated id only in a page that includes it. */
  pageTitle: boolean;
  /** The reference text a natural cross reference may name it by (AsciiDoc `reftext`); null for none. */
  reftext: string | null;
}

/** Several block anchors above one block that is no heading, of which its format renders only the last (CR-LNK-11). */
export interface StackedAnchors {
  /** The block's first line after its anchors and attribute lines. */
  line: number;
  anchors: Anchor[];
}

/** An explicit anchor and the first line it is written on. */
export interface Anchor {
  id: string;
  line: number;
  /** The text a reference without its own shows for it (`[[term-pod,Pod]]`); absent for none. */
  reftext?: string;
}

export interface Cell {
  text: string;
  line: number;
}

export interface Row {
  cells: Cell[];
}

/** A table: its first row is the header, as the check reads it, and the rows below it. */
export interface Table {
  header: Row;
  rows: Row[];
}

/** An AsciiDoc `Term:: description` item. */
export interface DescriptionItem {
  term: string;
  line: number;
}

/** A line of a page as written, by its number. */
export interface PageLine {
  readonly number: number;
  readonly text: string;
}

/** A line of a block that includes a file, and the include's target as written. */
export interface Include {
  readonly line: number;
  readonly target: string;
  /** False when the check cannot tell what it adds: an attribute in the target, a partial include, or one inside a conditional. */
  readonly resolvable: boolean;
}

/**
 * A code block: its language or block style (`d2`, `java`), the line of its opening fence
 * and the text between its fences (in AsciiDoc, Asciidoctor's: an `include::` line reads as
 * its `link:…[role=include]` form).
 */
export interface SourceBlock {
  style: string;
  /**
   * The style the block itself is written with, in lower case: the first positional
   * attribute of an AsciiDoc block (`d2` for `[d2,id]`, `source` for `[source,d2]`), a
   * Markdown fence's language. A diagram renderer picks a diagram's type by it. Empty when
   * the block names none.
   */
  blockStyle: string;
  /** The id the block carries: AsciiDoc `[d2,<id>]`; a Markdown D2 fence's bridge marker id. */
  id: string | null;
  /** The opening delimiter or fence. */
  line: number;
  /** The block's first line: its attribute line (`[d2,id]`) where it has one, else `line`. */
  start: number;
  /** The closing delimiter or fence; the page's last line when the block is left open. */
  end: number;
  text: string;
  /** The lines between the delimiters, as written. */
  content: PageLine[];
  /** The content lines that include a file. */
  includes: Include[];
}

/** An image the page shows: its target as written, and its line. */
export interface Image {
  target: string;
  line: number;
}

/**
 * A block macro on a line of its own, `name::target[attributes]` (AsciiDoc; Kroki's
 * `d2::partial$tree.d2[svg]`). Includes, conditionals and images are not listed here.
 */
export interface BlockMacro {
  name: string;
  target: string;
  /** The text between the brackets, as written. */
  attributes: string;
  line: number;
}

/** A comment: the text between its delimiters, trimmed, and the line it starts on. */
export interface Comment {
  text: string;
  line: number;
}

/** A link as written in a page's prose: its target with any `#anchor`, and its line. */
export interface PageLink {
  target: string;
  line: number;
}

/**
 * A cross reference without a page part (AsciiDoc `<<id>>`, `<<id,text>>`, `xref:id[]`,
 * `xref:#id[]`): the id it names (a natural cross reference's holds a space, `<<Section
 * Title>>`), its text (empty when none) and its line.
 */
export interface CrossReference {
  readonly id: string;
  /**
   * Whether it may name a section title or reference text (`<<Section Title>>`): it holds a
   * space or an upper-case letter. Asciidoctor tries it as an id first.
   */
  readonly natural: boolean;
  readonly text: string;
  readonly line: number;
}

/**
 * A link in a text (a cell, a field value): its target as `PageLink` reads it, its text
 * (empty when none), and where its markup starts and ends in the text.
 */
export interface TextLink {
  readonly target: string;
  readonly label: string;
  readonly start: number;
  readonly end: number;
}

/** What a format's reader finds in a page's text. */
export interface PageStructure {
  headings: Heading[];
  anchors: Anchor[];
  /** Block anchors stacked above a block that is no heading (none in Markdown). */
  stackedAnchors: StackedAnchors[];
  tables: Table[];
  descriptionItems: DescriptionItem[];
  sourceBlocks: SourceBlock[];
  /** The images outside code blocks and comments: Markdown `![alt](target)`; AsciiDoc `image::target[]` and `image:target[]`. */
  images: Image[];
  /** The block macros outside code blocks and comments (none in Markdown). */
  blockMacros: BlockMacro[];
  comments: Comment[];
  /**
   * The links in the prose: Markdown `[text](target)`; AsciiDoc `xref:target[]`,
   * `link:target[]`, `url[text]` and the cross references `<<id>>`, `<<id,text>>` and
   * `<<page.adoc#id,text>>`. A target is as written, but a cross reference's is read as an
   * `xref:` target: `#id` for an anchor of its own page, `page.adoc#id` for another page
   * (`<<page#id>>` included). Code blocks, comments and code spans hold none.
   */
  links: PageLink[];
  /**
   * The cross references without a page part in the prose, read as `links` are; one whose
   * id holds an attribute reference is left out. None in Markdown.
   */
  crossReferences: CrossReference[];
  /** The include directives outside code blocks and comments, in line order. None in Markdown. */
  includes: Include[];
  /**
   * The attribute entries of the page header, by name: the value, or null where the entry
   * unsets it. Empty in Markdown.
   */
  headerAttributes: ReadonlyMap<string, string | null>;
  /** The regions that are not prose, each found once, by the reader that parses the page. */
  regions: Region[];
}

/** A field name: a label before a colon at the start of a line, a description-list term. */
export interface FieldName {
  name: string;
  line: number;
  /** The text after the name on its line (a table field: its second cell), as written; empty when none. */
  value: string;
}

/** A page: its structure, and what a scan of its lines adds (the same in both formats). */
export interface Page extends PageStructure {
  /** The format the page is written in. */
  format: Format;
  /** Every line as written, so line `n` is `lines[n - 1]`. */
  lines: string[];
  /** The lines outside front matter, code blocks and comments over several lines. */
  prose: number[];
  /** The lines that hold the `arc42:not-yet-written` marker as a comment of their own. */
  markers: number[];
  /**
   * The lines that hold content: anything beyond headings, anchors, comments, blank lines,
   * the AsciiDoc attribute line above a block and the template's `arc42help` blocks.
   */
  content: number[];
  /** Field names: labels before a colon, description-list terms, empty-header table rows. */
  fieldNames: FieldName[];
  /** The page outline (`outline.ts`): sections nested by heading, with their blocks. */
  outline: Outline;
}

/**
 * A section of the page outline: its heading, its span, its blocks and its sections below. The
 * one section type: `sectionAt` gives the outline's own section, and `domain` decorates it.
 */
export interface Section {
  /** Its heading; null for the page itself (its text before the first heading, and every section). */
  readonly heading: Heading | null;
  /** Its heading's level; 0 for the page. */
  readonly level: number;
  /** Its heading's line; 1 for the page. */
  readonly start: number;
  /**
   * Exclusive, the one section end: the line after its last non-blank line before the next
   * heading of the same or a higher level, or before the page's end. A line lies in it when
   * `start <= line < end`.
   */
  readonly end: number;
  /** The section around it; null for the page itself. */
  readonly parent: Section | null;
  /** Whether its heading is the page's title: the page's first heading, decided here once. */
  readonly title: boolean;
  /** The sections one level below it, in page order. */
  readonly sections: readonly Section[];
  /** The blocks it holds itself, outside its sections, in page order. */
  readonly blocks: readonly OutlineBlock[];
}

/** The page outline: the page as its outermost section. */
export type Outline = Section;

/** What a line brings into a page: an include, an image or a block macro. */
export type Brought =
  | { readonly kind: "include"; readonly include: Include }
  | { readonly kind: "image"; readonly image: Image }
  | { readonly kind: "macro"; readonly macro: BlockMacro };

/** A block of the page outline, from its first line to its last, both included. */
export type OutlineBlock =
  /** A body row of a table with a header row. */
  | {
      readonly kind: "row";
      readonly start: number;
      readonly end: number;
      readonly table: Table;
      readonly row: Row;
    }
  /**
   * A field: a row of a headerless table (`table`: `row`, its value cells in `values`), a
   * description-list entry `Name:: value` (`description`) or a Label line `Name: value`
   * (`label`); for the last two, its value, then each line it continues on, in `values`. A
   * field line that holds several fields separated by ` · ` gives one field per part that
   * names a field, all on its line.
   */
  | {
      readonly kind: "field";
      readonly start: number;
      readonly end: number;
      readonly written: "table" | "description" | "label";
      readonly name: string;
      readonly values: readonly string[];
      readonly row: Row | null;
    }
  /** A line that brings something in: an include, an image or a block macro. */
  | {
      readonly kind: "brought";
      readonly start: number;
      readonly end: number;
      readonly brought: Brought;
    }
  /**
   * A paragraph of prose, continuation lines included: each line as it reads, without its
   * line markup.
   */
  | {
      readonly kind: "paragraph";
      readonly start: number;
      readonly end: number;
      readonly lines: readonly string[];
    }
  /** A paragraph inside a help region, each line trimmed. */
  | {
      readonly kind: "help";
      readonly start: number;
      readonly end: number;
      readonly lines: readonly string[];
    }
  /** A source block, from its attribute line to its closing delimiter. */
  | {
      readonly kind: "source";
      readonly start: number;
      readonly end: number;
      readonly block: SourceBlock;
    };
