/**
 * The Change summary of one page (ADR 0026): what changed between two versions of a page,
 * by Entry and field, in words. Entries are matched by anchor (a table row without one by
 * its name); sections by anchor, else by title; the rest of the text by paragraph and table
 * row. A chapter not in plugin form is read line by line: one change per changed paragraph
 * or table row. Every name and value is its text without markup. A D2 diagram is named and
 * matched as `diagrams` names it (`diagramKey`, `matchBefore`).
 */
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
import { common, lineMap, NONE, span, wordChange } from "./sequences.js";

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

export type ChangeKind =
  | "added"
  | "removed"
  | "field"
  | "moved"
  | "section-added"
  | "section-removed"
  | "text-added"
  | "text-removed"
  | "text-changed"
  | "diagram-added"
  | "diagram-removed"
  | "diagram-changed";

/** One line of a Change summary, without its place. */
export interface Change {
  readonly kind: ChangeKind;
  /** The Entry (`Glossary term Pod`), the section's title or the diagram's id; null for text. */
  readonly entry: string | null;
  readonly field: string | null;
  readonly old: string | null;
  readonly new: string | null;
  /** The line in the page after the change; for a page that is gone, in the page before. */
  readonly line: number;
  /** The line as the summary prints it, before its place. */
  readonly text: string;
  /** A diagram's versions before and after, where it has them. */
  readonly diagram?: { readonly before: Diagram | null; readonly after: Diagram | null };
}

/** The edges a changed diagram has added, removed and relabelled, as `d2 preview` counts them. */
interface EdgeCounts {
  readonly added: number;
  readonly removed: number;
  readonly changed: number;
}

/** The line of a changed diagram: with its edge counts where D2 read both versions. */
function diagramText(key: string, counts: EdgeCounts | null): string {
  if (counts === null) return `Diagram ${key}: changed`;
  const { added, removed, changed } = counts;
  const edges = `${added} edge${added === 1 ? "" : "s"}`;
  const relabelled = changed === 0 ? "" : `, ${changed} relabelled`;
  return `Diagram ${key}: ${edges} added, ${removed} removed${relabelled}`;
}

/** A changed diagram's line with its edge counts; any other change as it is. */
export function withEdgeCounts(found: Change, counts: EdgeCounts): Change {
  if (found.kind !== "diagram-changed" || found.entry === null) return found;
  return { ...found, text: diagramText(found.entry, counts) };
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
const BODY = "Text";

// ---------------------------------------------------------------------------------------
// The pieces of a page

type Piece =
  | { readonly type: "heading"; readonly start: number; readonly heading: Heading }
  | {
      readonly type: "row";
      readonly start: number;
      readonly anchor: string | null;
      readonly cells: readonly (readonly [string, string])[];
    }
  | { readonly type: "field"; readonly start: number; readonly name: string; value: string }
  | { readonly type: "text"; readonly start: number; readonly key: string; text: string }
  | {
      readonly type: "diagram";
      readonly start: number;
      readonly diagram: Diagram;
      readonly key: string;
    };

/**
 * The page cut into headings, table rows, fields, diagrams and paragraphs, in line order;
 * `diagrams` are its diagrams, of which an inline D2 one is a diagram piece.
 */
function piecesOf(
  page: Page,
  diagrams: readonly Diagram[],
  show: (text: string) => string,
): Piece[] {
  const pieces: Piece[] = [];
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
        const anchor = page.anchors.find(({ line }) => lines.includes(line))?.id ?? null;
        const named = cells.map((text, column) => {
          const name = names[column] ?? "";
          return [name === "" ? `column ${column + 1}` : name, text] as const;
        });
        pieces.push({ type: "row", start: rowLine(row), anchor, cells: named });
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
// The model of a page: sections, Entries, loose text and diagrams

interface Section {
  readonly key: string;
  readonly title: string;
  readonly line: number;
  /** Its lines, sub-sections included, without the blank lines after it. */
  readonly lines: number;
  readonly within: readonly string[];
}

interface Entry {
  readonly key: string;
  readonly label: string;
  readonly name: string;
  readonly line: number;
  /** The title of the innermost heading around it, the page's title aside; null for none. */
  readonly parent: string | null;
  readonly fields: Map<string, { value: string; line: number }>;
  readonly within: readonly string[];
}

interface Loose {
  readonly section: string;
  readonly key: string;
  readonly text: string;
  readonly line: number;
  readonly within: readonly string[];
}

interface DiagramItem {
  readonly diagram: Diagram;
  /** Its source block's text: a diagram whose text differs changed. */
  readonly key: string;
  readonly line: number;
  readonly within: readonly string[];
}

interface Model {
  readonly title: string | null;
  readonly sections: Map<string, Section>;
  readonly entries: Map<string, Entry>;
  readonly loose: Loose[];
  readonly diagrams: Map<Diagram, DiagramItem>;
}

type Open =
  | { readonly heading: Heading; readonly section: Section }
  | { readonly heading: Heading; readonly entry: Entry; readonly field: string };

const EMPTY: Model = {
  title: null,
  sections: new Map(),
  entries: new Map(),
  loose: [],
  diagrams: new Map(),
};

function labelOf(kind: string | null, name: string): string {
  return kind === null ? name : `${kind} ${name}`;
}

function kindOf(anchor: string | null): string | null {
  const prefix = anchor === null ? undefined : ANCHOR_PREFIX.exec(anchor)?.[1];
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
  if (page === null) return EMPTY;
  // A link without a text of its own reads as its target.
  const show = (text: string): string =>
    readable(
      replaceLinks(withAttributeValues(text, page.format, attribute), ({ target, label }) =>
        label === "" ? target : label,
      ),
    );
  const title = page.headings[0];
  const model: Model = {
    title: title === undefined ? null : show(title.text),
    sections: new Map(),
    entries: new Map(),
    loose: [],
    diagrams: new Map(),
  };
  const stack: Open[] = [];
  const within = (): string[] =>
    stack.flatMap((open) => ("section" in open ? [open.section.key] : [open.entry.key]));
  const parent = (): string | null => {
    const top = stack.findLast((open) => open.heading !== title);
    if (top === undefined) return null;
    return "section" in top ? top.section.title : top.entry.name;
  };
  const inEntry = (): Extract<Open, { entry: Entry }> | null => {
    const top = stack.at(-1);
    return top !== undefined && "entry" in top ? top : null;
  };
  const addLoose = (key: string, text: string, line: number): void => {
    const section = stack.findLast((open) => "section" in open);
    const sectionKey = section !== undefined && "section" in section ? section.section.key : "";
    model.loose.push({ section: sectionKey, key: key || text, text, line, within: within() });
  };
  for (const piece of piecesOf(page, version.diagrams, show)) {
    switch (piece.type) {
      case "heading": {
        const { heading } = piece;
        while ((stack.at(-1)?.heading.level ?? 0) >= heading.level) stack.pop();
        const name = show(heading.text);
        const owner = inEntry();
        if (owner !== null && !isEntry(heading)) {
          stack.push({ heading, entry: owner.entry, field: name });
        } else if (heading !== title && isEntry(heading) && !byLine(heading.line)) {
          const anchor = heading.anchors[0] ?? null;
          const kind = kindOf(anchor);
          const key = unique(model.entries, `heading:${anchor}`);
          const entry: Entry = {
            key,
            label: labelOf(kind, name),
            name,
            line: heading.line,
            parent: parent(),
            fields: new Map(),
            within: within(),
          };
          model.entries.set(key, entry);
          stack.push({ heading, entry, field: BODY });
        } else {
          const key = unique(model.sections, heading.anchors[0] ?? `title:${name}`);
          const end = sectionEnd(page, heading);
          const section: Section = {
            key,
            title: name,
            line: heading.line,
            lines: end - heading.line + 1,
            within: within(),
          };
          model.sections.set(key, section);
          stack.push({ heading, section });
        }
        break;
      }
      case "row": {
        if (byLine(piece.start)) {
          addLoose("", piece.cells.map(([, text]) => text).join(" | "), piece.start);
          break;
        }
        const [first] = piece.cells;
        const name = first?.[1] ?? "";
        const key = unique(model.entries, `row:${piece.anchor ?? `${first?.[0]}:${name}`}`);
        const entry: Entry = {
          key,
          // A row without an anchor is named by its first column's header and cell: `Rank 1`.
          label: labelOf(piece.anchor === null ? (first?.[0] ?? null) : kindOf(piece.anchor), name),
          name,
          line: piece.start,
          parent: parent(),
          fields: new Map(
            piece.cells.map(([column, text]) => [column, { value: text, line: piece.start }]),
          ),
          within: within(),
        };
        model.entries.set(key, entry);
        break;
      }
      case "field": {
        const open = inEntry();
        if (open !== null && !byLine(piece.start))
          addField(open.entry, piece.name, piece.value, piece.start);
        else addLoose("", `${piece.name}: ${piece.value}`, piece.start);
        break;
      }
      case "text": {
        const open = inEntry();
        if (open !== null && !byLine(piece.start))
          addField(open.entry, open.field, piece.text, piece.start);
        else addLoose(piece.key, piece.text, piece.start);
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

/** The order of changes on the same line: what goes before what comes. */
const RANK: Readonly<Record<ChangeKind, number>> = {
  "section-removed": 0,
  removed: 1,
  "text-removed": 1,
  "diagram-removed": 1,
  moved: 2,
  field: 3,
  "text-changed": 3,
  "diagram-changed": 3,
  "section-added": 4,
  added: 5,
  "text-added": 5,
  "diagram-added": 5,
};

/**
 * The Change summary of a page from `before` to `after`, two versions of one file, in page
 * order. A chapter not in plugin form in either version's unit is read line by line.
 */
export function changesOf(beforeAt: PageAt, afterAt: PageAt): Change[] {
  const keys = byLineKeys([beforeAt.unit, afterAt.unit]);
  const before = versionOf(beforeAt, keys);
  const after = versionOf(afterAt, keys);
  const old = modelOf(before);
  const now = modelOf(after);
  const at = lineMap(before.page, after.page);
  const changes: Change[] = [];
  const removed = new Set([...old.sections.keys()].filter((key) => !now.sections.has(key)));
  const gone = (within: readonly string[]): boolean => within.some((key) => removed.has(key));

  for (const section of old.sections.values()) {
    if (!removed.has(section.key) || gone(section.within)) continue;
    const text = `Removed: section ${section.title} (${section.lines} lines)`;
    changes.push(
      change("section-removed", section.title, null, section.title, null, at(section.line), text),
    );
  }
  for (const section of now.sections.values()) {
    if (old.sections.has(section.key)) continue;
    changes.push(
      change(
        "section-added",
        section.title,
        null,
        null,
        section.title,
        section.line,
        `Added: section ${section.title}`,
      ),
    );
  }
  for (const entry of old.entries.values()) {
    if (now.entries.has(entry.key) || gone(entry.within)) continue;
    changes.push(
      change(
        "removed",
        entry.label,
        null,
        entry.label,
        null,
        at(entry.line),
        `Removed: ${entry.label}`,
      ),
    );
  }
  for (const entry of now.entries.values()) {
    const was = old.entries.get(entry.key);
    if (was === undefined) {
      changes.push(
        change("added", entry.label, null, null, entry.label, entry.line, `Added: ${entry.label}`),
      );
      continue;
    }
    if (was.parent !== entry.parent) {
      const from = was.parent ?? old.title ?? NONE;
      const to = entry.parent ?? now.title ?? NONE;
      changes.push(
        change(
          "moved",
          entry.name,
          null,
          from,
          to,
          entry.line,
          `Moved: ${entry.name} from ${from} to ${to}`,
        ),
      );
    }
    if (was.name !== entry.name && entry.key.startsWith("heading:")) {
      const [a, b] = wordChange(was.name, entry.name);
      changes.push(
        change(
          "field",
          entry.label,
          "Heading",
          was.name,
          entry.name,
          entry.line,
          `${entry.label} · Heading: ${a} → ${b}`,
        ),
      );
    }
    const names = [
      ...entry.fields.keys(),
      ...[...was.fields.keys()].filter((name) => !entry.fields.has(name)),
    ];
    for (const name of names) {
      const a = was.fields.get(name);
      const b = entry.fields.get(name);
      if ((a?.value ?? "") === (b?.value ?? "")) continue;
      const [from, to] = wordChange(a?.value ?? "", b?.value ?? "");
      const line = b?.line ?? entry.line;
      changes.push(
        change(
          "field",
          entry.label,
          name,
          a?.value ?? null,
          b?.value ?? null,
          line,
          `${entry.label} · ${name}: ${from} → ${to}`,
        ),
      );
    }
  }
  changes.push(
    ...looseChanges(
      old.loose.filter((item) => !gone(item.within)),
      now.loose,
      at,
    ),
  );
  const matched = matchBefore(after.diagrams, before.diagrams);
  const kept = new Set(matched.values());
  for (const item of old.diagrams.values()) {
    if (kept.has(item.diagram) || gone(item.within)) continue;
    const key = diagramKey(before.diagrams, item.diagram);
    const text = `Removed: diagram ${key}`;
    changes.push({
      ...change("diagram-removed", key, null, null, null, at(item.line), text),
      diagram: { before: item.diagram, after: null },
    });
  }
  for (const item of now.diagrams.values()) {
    const key = diagramKey(after.diagrams, item.diagram);
    const matchedBefore = matched.get(item.diagram) ?? null;
    const was = matchedBefore === null ? undefined : old.diagrams.get(matchedBefore);
    if (was === undefined) {
      changes.push({
        ...change("diagram-added", key, null, null, null, item.line, `Added: diagram ${key}`),
        diagram: { before: null, after: item.diagram },
      });
    } else if (was.key !== item.key) {
      const text = diagramText(key, null);
      changes.push({
        ...change("diagram-changed", key, null, null, null, item.line, text),
        diagram: { before: was.diagram, after: item.diagram },
      });
    }
  }
  return changes.toSorted((a, b) => a.line - b.line || RANK[a.kind] - RANK[b.kind]);
}

function change(
  kind: ChangeKind,
  entry: string | null,
  field: string | null,
  old: string | null,
  now: string | null,
  line: number,
  text: string,
): Change {
  return { kind, entry, field, old, new: now, line, text };
}

/** The paragraphs and table rows outside Entries: matched in order, a removed one next to an added one is a change. */
function looseChanges(
  old: readonly Loose[],
  now: readonly Loose[],
  at: (line: number) => number,
): Change[] {
  const pairs = common(
    old.length,
    now.length,
    (i, j) => old[i]?.section === now[j]?.section && old[i]?.key === now[j]?.key,
  );
  const changes: Change[] = [];
  let i = 0;
  let j = 0;
  for (const [mi, mj] of [...pairs, [old.length, now.length] as [number, number]]) {
    const gone = old.slice(i, mi);
    const come = now.slice(j, mj);
    for (const [index, item] of gone.entries()) {
      const partner = come[index];
      if (partner !== undefined && partner.section === item.section) {
        const [a, b] = wordChange(item.text, partner.text);
        changes.push(
          change(
            "text-changed",
            null,
            null,
            item.text,
            partner.text,
            partner.line,
            `Changed: ${a} → ${b}`,
          ),
        );
      } else {
        changes.push(
          change(
            "text-removed",
            null,
            null,
            item.text,
            null,
            at(item.line),
            `Removed: ${item.text}`,
          ),
        );
      }
    }
    for (const [index, item] of come.entries()) {
      const partner = gone[index];
      if (partner !== undefined && partner.section === item.section) continue;
      changes.push(
        change("text-added", null, null, null, item.text, item.line, `Added: ${item.text}`),
      );
    }
    i = mi + 1;
    j = mj + 1;
  }
  return changes;
}
