/**
 * Chapter 4 of a unit: its Approaches, read from either format (documentation-structure.md
 * section 12, Chapter 4 Approach).
 *
 * An Approach is a heading below the chapter heading that starts with its id `SA-<n>`. Its
 * *Why* is the first paragraph of its block; its field line holds *Serves* and *Details*,
 * separated by ` · ` (each may also stand on a line of its own). Field names are Labels of
 * the unit. A *Serves* id is the QG or CON id a *Serves* link points at (`qg-<n>`,
 * `con-<n>`); a *Details* link to an ADR of chapter 9 may be followed by the status word it
 * shows, read through the field normaliser.
 *
 * SA ids are compared by number: `SA-2` and `SA-02` are the same id.
 */
import { ENTRY, idOf } from "../entries/index.js";
import type { DocumentationUnit } from "../workspace/index.js";
import { decisions, idsIn, statusWordAfter, type Decision } from "./decisions.js";
import { idHeadings } from "./goal-blocks.js";
import { anchorOf, landingOf, linksWithText, type Landing } from "./landings.js";
import { perUnit } from "./memo.js";
import { prose, type Paragraph } from "./prose.js";
import { headingSpan } from "./outline.js";
import { covers, fieldsBetween, type Field } from "./readers.js";
import { labelForm } from "./text.js";

/** A QG or CON id a *Serves* link points at. */
export interface ServesId {
  /** The Entry kind it names. */
  readonly kind: "goal" | "constraint";
  /** For example `QG-04`, as the anchor gives it. */
  readonly id: string;
  readonly number: number;
}

/** A *Details* link. */
export interface DetailLink {
  /** The target as written. */
  readonly target: string;
  readonly landing: Landing;
  /** The ADR of chapter 9 it links; null when it links none. */
  readonly adr: Decision | null;
  /**
   * The status word written after the link, lower case and without a reason after `:`;
   * null when the text after it opens with no ADR status (none, or prose).
   */
  readonly shownStatus: string | null;
  /** The words of each paragraph of the linked ADR's body (empty when it links no ADR). */
  readonly adrParagraphs: readonly (readonly string[])[];
}

/** An Approach of chapter 4. */
export interface Approach {
  /** The line of the heading. */
  readonly line: number;
  /** As written, for example `SA-01`. */
  readonly id: string;
  readonly number: number;
  /** The first paragraph of the block; null when it has none. */
  readonly why: Paragraph | null;
  /** The *Serves* field; null when the block has none. */
  readonly serves: Field | null;
  /** The *Details* field; null when the block has none. */
  readonly details: Field | null;
  /** The ids the *Serves* links point at, in the order written. */
  readonly servesIds: readonly ServesId[];
  /** The number of links in the *Serves* field. */
  readonly servesLinks: number;
  readonly detailLinks: readonly DetailLink[];
}

/** The unit's chapter 4. */
export interface Approaches {
  /** The page holding chapter 4, relative to the unit folder. */
  readonly file: string;
  /** The line of the chapter heading. */
  readonly line: number;
  /** The Approaches in document order. */
  readonly approaches: readonly Approach[];
}

function read(unit: DocumentationUnit): Approaches | null {
  const located = unit.chapter("4");
  if (located === null) return null;
  const { page, pageName } = located;
  const servesName = labelForm(unit.labels.text("approach.serves"));
  const detailsName = labelForm(unit.labels.text("approach.details"));
  const chapter9 = decisions(unit);
  const { paragraphs } = prose(unit);
  const adrParagraphs = (adr: Decision): string[][] => {
    const adrPage = unit.page(adr.file);
    if (adrPage === null) return [];
    const held = headingSpan(unit, adr.file, adrPage, adr.line);
    return paragraphs
      .filter((each) => each.page === adr.file && covers(held, each.line))
      .map((each) => [...each.words]);
  };
  const approaches = idHeadings(located, ENTRY.approach.id.title).map(
    ({ line, match }): Approach => {
      const approach = headingSpan(unit, pageName, page, line);
      const written = fieldsBetween(approach, "line");
      const serves = written.get(servesName) ?? null;
      const details = written.get(detailsName) ?? null;
      const fieldLines = new Set([serves, details].flatMap((field) => field?.line ?? []));
      const servesLinks = serves === null ? [] : linksWithText(serves.value, page.format);
      const servesIds = servesLinks.flatMap(({ link }): ServesId[] => {
        const anchor = anchorOf(link) ?? "";
        return (["goal", "constraint"] as const).flatMap((kind): ServesId[] => {
          const digits = ENTRY[kind].id.anchor.exec(anchor)?.[1];
          if (digits === undefined) return [];
          return [{ kind, id: idOf(ENTRY[kind].id, digits), number: Number(digits) }];
        });
      });
      const detailLinks = (details === null ? [] : linksWithText(details.value, page.format)).map(
        ({ link, after }): DetailLink => {
          const landing = landingOf(unit, pageName, link);
          let adr: Decision | null = null;
          if (landing.kind === "chapter" && landing.key === "9" && landing.anchor !== null) {
            const [id] = idsIn(landing.anchor);
            adr = chapter9?.adrs.find((each) => each.key === id?.key) ?? null;
          }
          return {
            target: link.target,
            landing,
            adr,
            shownStatus: statusWordAfter(after),
            adrParagraphs: adr === null ? [] : adrParagraphs(adr),
          };
        },
      );
      const why =
        paragraphs.find(
          (each) =>
            each.page === pageName && covers(approach, each.line) && !fieldLines.has(each.line),
        ) ?? null;
      return {
        line,
        id: idOf(ENTRY.approach.id, match[1] ?? ""),
        number: Number(match[1]),
        why,
        serves,
        details,
        servesIds,
        servesLinks: servesLinks.length,
        detailLinks,
      };
    },
  );
  return { file: pageName, line: located.heading.line, approaches };
}

/** The unit's chapter 4: its Approaches with their *Why*, *Serves* ids and *Details* links. */
export const approaches = perUnit(read);
