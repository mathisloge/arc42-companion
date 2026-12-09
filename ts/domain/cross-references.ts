/**
 * The cross references without a page part, each against the document it renders in
 * (check-rules.md CR-LNK-13). The document of a page is the page and every file it
 * includes, transitively; a page another file of the unit includes is part of that file's
 * document, not one of its own, and a file the Site does not render on its own (an Antora
 * partial) is none. A document with an include the check cannot resolve is not decided.
 *
 * A document defines every explicit anchor of its files, the id generated for each section
 * heading without a block anchor (the page format's `sectionId`, under the attributes the
 * Site sets hard, the page header, then those it sets soft), and, for a natural cross
 * reference, each section title.
 */
import type { CrossReference, Format, Heading, Page } from "../document/index.js";
import type { DocumentationUnit } from "../workspace/index.js";
import { perUnit } from "./memo.js";

/** A cross reference whose id its document does not define. */
export interface UnresolvedReference {
  /** The file that holds it, relative to the unit folder. */
  readonly file: string;
  readonly line: number;
  readonly id: string;
  /**
   * The first page in path order whose document defines the id: as a cross reference on the
   * referencing page names it, and the link to write instead, with the reference's text.
   * Null when no document of the unit defines it.
   */
  readonly elsewhere: { readonly page: string; readonly link: string } | null;
}

interface Located {
  readonly file: string;
  readonly reference: CrossReference;
}

interface PageDocument {
  /** The page that renders it, relative to the unit folder. */
  readonly page: string;
  readonly format: Format;
  readonly decided: boolean;
  readonly ids: ReadonlySet<string>;
  /** Each section title, with the section's id. */
  readonly titles: ReadonlyMap<string, string>;
  /** The text a reference without its own shows for an id: its reftext, else its section title. */
  readonly labels: ReadonlyMap<string, string>;
  readonly references: readonly Located[];
}

/** The id a document gives a reference's target; null when it defines none. */
function targetIn(document: PageDocument, { id, natural }: CrossReference): string | null {
  if (document.ids.has(id)) return id;
  return natural ? (document.titles.get(id) ?? null) : null;
}

/** The document a page renders: its files in document order, read once each. */
function documentOf(unit: DocumentationUnit, page: string, root: Page): PageDocument {
  const files: [string, Page][] = [];
  const headings: { format: Format; heading: Heading; own: boolean }[] = [];
  let decided = true;
  const walk = (file: string, read: Page): void => {
    if (files.some(([seen]) => seen === file)) return;
    files.push([file, read]);
    const included = [...(unit.includes.get(file) ?? [])];
    // The included files' headings come where their include directive stands.
    const enterBefore = (line: number): void => {
      for (let next = included[0]; next !== undefined && next.line < line; next = included[0]) {
        included.shift();
        if (next.file === null) decided = false;
        else if (next.page !== null) walk(next.file, next.page);
      }
    };
    for (const heading of read.headings) {
      enterBefore(heading.line);
      headings.push({ format: read.format, heading, own: file === page });
    }
    enterBefore(Number.POSITIVE_INFINITY);
  };
  walk(page, root);
  const ids = new Set(files.flatMap(([, read]) => read.anchors.map(({ id }) => id)));
  const { hard, soft } = unit.siteAttributes;
  const attribute = (name: string): string | null | undefined =>
    hard.has(name)
      ? hard.get(name)
      : root.headerAttributes.has(name)
        ? root.headerAttributes.get(name)
        : soft.get(name);
  const titles = new Map<string, string>();
  const labels = new Map(
    files.flatMap(([, read]) =>
      read.anchors.flatMap(({ id, reftext }): [string, string][] =>
        reftext === undefined ? [] : [[id, reftext]],
      ),
    ),
  );
  for (const { format, heading, own } of headings) {
    let id = heading.blockAnchors.at(-1)?.id ?? null;
    // A page's own title has no generated id; an included page's title is a section.
    if (id === null && heading.idTitle !== null && !(own && heading.pageTitle)) {
      id = format.sectionId(heading.idTitle, attribute, (taken) => ids.has(taken));
      if (id !== null) ids.add(id);
    }
    id ??= heading.anchors[0] ?? null;
    if (id === null) continue;
    if (!labels.has(id)) labels.set(id, heading.reftext ?? heading.text.trim());
    for (const name of [heading.text.trim(), heading.reftext]) {
      if (name !== null && !titles.has(name)) titles.set(name, id);
    }
  }
  const references = files.flatMap(([file, read]) =>
    read.crossReferences.map((reference) => ({ file, reference })),
  );
  return { page, format: root.format, decided, ids, titles, labels, references };
}

/** The documents of the unit's pages, in path order. */
function documents(unit: DocumentationUnit): PageDocument[] {
  const included = new Set(
    [...unit.includes].flatMap(([from, files]) =>
      files.flatMap(({ file }) => (file === null || file === from ? [] : [file])),
    ),
  );
  return [...unit.pages]
    .filter(([name]) => unit.rendersPage(name) && !included.has(name))
    .map(([name, page]) => documentOf(unit, name, page));
}

/** Every cross reference without a page part whose decided document does not define its id, by file and line. */
export const unresolvedReferences = perUnit((unit): UnresolvedReference[] => {
  const all = documents(unit);
  const reported = new Set<CrossReference>();
  const found: UnresolvedReference[] = [];
  for (const document of all.filter(({ decided }) => decided)) {
    for (const { file, reference } of document.references) {
      const { id, natural, text, line } = reference;
      if (reported.has(reference) || targetIn(document, reference) !== null) continue;
      reported.add(reference);
      const other = all.find((candidate) => targetIn(candidate, reference) !== null);
      const target = other === undefined ? null : targetIn(other, reference);
      if (other === undefined || target === null) {
        found.push({ file, line, id, elsewhere: null });
        continue;
      }
      const page = unit.pageReference(document.page, other.page);
      const shown = text !== "" ? text : natural ? id : (other.labels.get(target) ?? target);
      const link = document.format.link(`${page}#${target}`, shown);
      found.push({ file, line, id, elsewhere: { page, link } });
    }
  }
  return found.toSorted((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line));
});
