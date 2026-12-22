/**
 * Chapter 8 of a unit: its Concepts, read from either format (documentation-structure.md
 * section 12, Chapter 8 concept). A Concept is a heading below the chapter heading that
 * carries a `concept-` anchor; every `concept-` anchor on or above it names it, the fixed
 * anchor first and the aliases after. It holds its Entry's blocks (docs/architecture/05-building-block-view.md,
 * *Decorated outline*): its section without the sections of the Concepts below it. Its *Applies to* is the outline's field named by the `concept.applies-to` Label (a
 * field line holds its fields separated by ` · `).
 */
import { linksIn, type Page } from "../document/index.js";
import type { DocumentationUnit } from "../workspace/index.js";
import { readableChapter } from "./chapters.js";
import { diagrams, type DrawnDiagram } from "./diagrams.js";
import { ENTRY, entryKindOf } from "../entries/index.js";
import { landingOf } from "./landings.js";
import { perUnit } from "./memo.js";
import { chapterOutline, entriesIn } from "./outline.js";
import { covers, fieldsBetween } from "./readers.js";
import { compared, labelForm, termKey } from "./text.js";

/** One entry of a concept's *Applies to* field. */
export interface AppliesToEntry {
  /** The entry as written, a link read as its text. */
  readonly text: string;
  /** The `bb-` anchor of the unit it links, lower case; null when it links none. */
  readonly block: string | null;
  /** Whether it is the Label `concept.whole-system`. */
  readonly wholeSystem: boolean;
}

/** A shape of a diagram of a Concept. */
export interface ConceptShape {
  readonly diagram: DrawnDiagram;
  readonly line: number;
  readonly label: string;
  readonly term: string;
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
  /**
   * Every shape of the D2 diagrams in its block that D2.js compiled: its diagram, line and
   * label, and the *term key* of its label, as a glossary term is compared (CR-CPT-03).
   */
  readonly shapes: readonly ConceptShape[];
}

/** The unit's chapter 8. */
export interface Concepts {
  /** The page holding chapter 8, relative to the unit folder. */
  readonly file: string;
  /** The Concepts in document order. */
  readonly concepts: readonly Concept[];
}

/** Read chapter 8; null when the unit maps no chapter 8 or it is skipped. */
function read(unit: DocumentationUnit): Concepts | null {
  const located = readableChapter(unit, "8");
  if (located === null) return null;
  const { page, pageName } = located;
  const appliesLabel = labelForm(unit.labels.text("concept.applies-to"));
  const wholeSystem = labelForm(unit.labels.text("concept.whole-system"));
  const drawn = diagrams(unit).drawn.filter(({ diagram }) => diagram.page === pageName);
  const concepts = entriesIn(chapterOutline(unit, located)).flatMap((entry): Concept[] => {
    const { heading } = entry;
    if (heading === null || entry.kind !== ENTRY.concept) return [];
    const anchors = heading.anchors.filter((id) => entryKindOf(id) === ENTRY.concept);
    const field = fieldsBetween(entry, "line").get(appliesLabel);
    return [
      {
        line: heading.line,
        name: compared(heading.text),
        anchors,
        appliesTo:
          field === undefined
            ? null
            : {
                line: field.line,
                entries: entriesOf(unit, page, pageName, field.value, wholeSystem),
              },
        shapes: drawn
          .filter(({ diagram }) => covers(entry, diagram.line))
          .flatMap((diagram) =>
            diagram.board.shapes.map(({ line, label }) => ({
              diagram,
              line,
              label,
              term: termKey(label),
            })),
          ),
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
      const text = compared(part);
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
      text: compared(link.label) || compared(value.slice(link.start, link.end)) || link.target,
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
