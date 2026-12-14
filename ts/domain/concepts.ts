/**
 * Chapter 8 of a unit: its Concepts, read from either format (documentation-structure.md
 * section 12, Chapter 8 concept). A Concept is a heading below the chapter heading that
 * carries a `concept-` anchor; every `concept-` anchor on or above it names it, the fixed
 * anchor first and the aliases after. Its block runs to the next heading of its level or
 * above. The field line is the content line of the block that opens with the
 * `concept.applies-to` Label before a colon; its fields are separated by ` · `.
 */
import { linksIn, plainText, type Page } from "../document/index.js";
import { sectionAt, type DocumentationUnit } from "../workspace/index.js";
import { readableChapter } from "./chapters.js";
import { diagrams, type DrawnDiagram } from "./diagrams.js";
import { ENTRY, entryKindOf } from "../entries/index.js";
import { landingOf } from "./landings.js";
import { perUnit } from "./memo.js";
import { headingsBelow, labelForm, textOf } from "./readers.js";

const FIELD_SEPARATOR = " · ";

/** One entry of a concept's *Applies to* field. */
export interface AppliesToEntry {
  /** The entry as written, a link read as its text. */
  readonly text: string;
  /** The `bb-` anchor of the unit it links, lower case; null when it links none. */
  readonly block: string | null;
  /** Whether it is the Label `concept.whole-system`. */
  readonly wholeSystem: boolean;
}

/** A Concept of chapter 8. */
export interface Concept {
  /** The line of its heading. */
  readonly line: number;
  /** Its name: the heading's text. */
  readonly name: string;
  /** Its `concept-` anchors as written: the fixed anchor first, then its aliases. */
  readonly anchors: readonly string[];
  /** Its *Applies to* field: the line of the field line and its entries; null without one. */
  readonly appliesTo: { readonly line: number; readonly entries: readonly AppliesToEntry[] } | null;
  /** The D2 diagrams in its block that D2.js compiled. */
  readonly diagrams: readonly DrawnDiagram[];
}

/** The unit's chapter 8. */
export interface Concepts {
  /** The page holding chapter 8, relative to the unit folder. */
  readonly file: string;
  /** The Concepts in document order. */
  readonly concepts: readonly Concept[];
}

/** The value of the field named `label` in a field line, as written; null when it has none. */
function fieldValue(line: string, label: string): string | null {
  for (const part of line.split(FIELD_SEPARATOR)) {
    const colon = part.indexOf(":");
    if (colon > 0 && labelForm(part.slice(0, colon)) === label) return part.slice(colon + 1);
  }
  return null;
}

/** Read chapter 8; null when the unit maps no chapter 8 or it is skipped. */
function read(unit: DocumentationUnit): Concepts | null {
  const located = readableChapter(unit, "8");
  if (located === null) return null;
  const { page, pageName } = located;
  const appliesLabel = labelForm(unit.labels.text("concept.applies-to"));
  const wholeSystem = labelForm(unit.labels.text("concept.whole-system"));
  const drawn = diagrams(unit).drawn.filter(({ diagram }) => diagram.page === pageName);
  const concepts = headingsBelow(located).flatMap((heading): Concept[] => {
    const anchors = heading.anchors.filter((id) => entryKindOf(id) === ENTRY.concept);
    if (anchors.length === 0) return [];
    const end = sectionAt(page, heading.line).end;
    const fieldLine = page.content.find(
      (number) =>
        number > heading.line &&
        number < end &&
        fieldValue(page.lines[number - 1] ?? "", appliesLabel) !== null,
    );
    const value =
      fieldLine === undefined ? null : fieldValue(page.lines[fieldLine - 1] ?? "", appliesLabel);
    return [
      {
        line: heading.line,
        name: textOf(plainText(heading.text)),
        anchors,
        appliesTo:
          fieldLine === undefined || value === null
            ? null
            : { line: fieldLine, entries: entriesOf(unit, page, pageName, value, wholeSystem) },
        diagrams: drawn.filter(({ diagram }) => diagram.line > heading.line && diagram.line < end),
      },
    ];
  });
  return { file: pageName, concepts };
}

/**
 * The entries of an *Applies to* value in the order written: each link one entry, and each
 * comma-separated text around the links one.
 */
function entriesOf(
  unit: DocumentationUnit,
  page: Page,
  file: string,
  value: string,
  wholeSystem: string,
): AppliesToEntry[] {
  const entries: AppliesToEntry[] = [];
  const addTexts = (between: string): void => {
    for (const part of between.split(",")) {
      const text = textOf(plainText(part));
      if (text !== "")
        entries.push({ text, block: null, wholeSystem: labelForm(text) === wholeSystem });
    }
  };
  let at = 0;
  for (const link of linksIn(value, page.format)) {
    addTexts(value.slice(at, link.start));
    const landing = landingOf(unit, file, link);
    const anchor = landing.kind === "chapter" ? landing.anchor : null;
    entries.push({
      text:
        textOf(link.label) || textOf(plainText(value.slice(link.start, link.end))) || link.target,
      block: anchor !== null && entryKindOf(anchor) === ENTRY.block ? anchor : null,
      wholeSystem: false,
    });
    at = link.end;
  }
  addTexts(value.slice(at));
  return entries;
}

/** The unit's chapter 8, written and in plugin form: its Concepts; null otherwise. */
export const concepts = perUnit(read);
