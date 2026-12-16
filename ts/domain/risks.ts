/**
 * Chapter 11 of a unit: its Risk items, risks and debt alike, read from either format.
 *
 * The form is in documentation-structure.md section 12 (Chapter 11 risk item). A Risk item
 * is a heading below the chapter heading that starts with its id `RISK-<n>`, followed by the
 * fields Kind, Priority, Status, Source and Work items. Field names are Labels of the unit.
 * Closed-vocabulary values go through the field normaliser; the status is the text before
 * the first `:`, so `accepted: <reason>` is `accepted`.
 *
 * RISK ids are compared by number: `RISK-4` and `RISK-04` are the same id.
 */
import { linksIn } from "../document/index.js";
import type { DocumentationUnit, Page } from "../workspace/index.js";
import { decisions, idsIn } from "./decisions.js";
import { idHeadings } from "./goal-blocks.js";
import { anchorNumber, ENTRY, idOf, type IdKind } from "../entries/index.js";
import { anchorOf, landingOf, type Landing } from "./landings.js";
import { perUnit } from "./memo.js";
import { formFields, RISK_FIELDS, type FieldOf } from "./forms.js";
import { blocksOf, type Field, type Span } from "./readers.js";
import { leadWord } from "./text.js";
import { headingSpan } from "./outline.js";

/** The allowed values of the closed-vocabulary fields (CR-RSK-02), Priority from high to low. */
export const RISK_VALUES = {
  kind: ["risk", "debt"],
  priority: ["high", "medium", "low"],
  status: ["open", "mitigated", "accepted", "occurred", "closed"],
} as const;

/** One link of a Source field. */
export interface SourceLink {
  /** The target as written. */
  readonly target: string;
  readonly landing: Landing;
  /** The id of the ADR it links when that ADR's Status is `superseded`; null otherwise. */
  readonly supersededAdr: string | null;
}

/** A Risk item of chapter 11. */
export interface RiskItem {
  /** The line of the heading. */
  readonly line: number;
  /** As written, for example `RISK-04`. */
  readonly id: string;
  readonly number: number;
  readonly fields: Readonly<Partial<Record<FieldOf<typeof RISK_FIELDS>, Field>>>;
  /** The Kind after the field normaliser, lower case; null without a Kind field. */
  readonly kind: string | null;
  /** The Priority after the field normaliser, lower case; null without a Priority field. */
  readonly priority: string | null;
  /** The status: the Status text before the first `:`, lower case; null without a Status field. */
  readonly status: string | null;
  /** The links of the Source field. */
  readonly sources: readonly SourceLink[];
  /** The numbers of the quality goals (`qg-<n>`) the item links anywhere in its block. */
  readonly linkedGoals: ReadonlySet<number>;
  /** The numbers of the quality scenarios (`qs-<n>`) the item links anywhere in its block. */
  readonly linkedScenarios: ReadonlySet<number>;
}

/** The unit's chapter 11. */
export interface Risks {
  /** The page holding chapter 11, relative to the unit folder. */
  readonly file: string;
  /** The Risk items in document order. */
  readonly items: readonly RiskItem[];
}

function valueOf(field: Field | undefined): string | null {
  return field === undefined ? null : leadWord(field.value);
}

function sourceLinks(
  unit: DocumentationUnit,
  page: Page,
  file: string,
  field: Field | undefined,
): SourceLink[] {
  if (field === undefined) return [];
  return linksIn(field.value, page.format).map((link) => {
    const landing = landingOf(unit, file, link);
    let supersededAdr: string | null = null;
    if (landing.kind === "chapter" && landing.key === "9" && landing.anchor !== null) {
      const [id] = idsIn(landing.anchor);
      const adr = decisions(unit)?.adrs.find((each) => each.key === id?.key);
      if (adr?.status === "superseded") supersededAdr = adr.id;
    }
    return { target: link.target, landing, supersededAdr };
  });
}

/** The numbers of the fixed anchors of `kind` among `anchors`. */
function numbersOf(kind: IdKind, anchors: readonly string[]): Set<number> {
  return new Set(anchors.flatMap((anchor) => anchorNumber(kind, anchor) ?? []));
}

/** The anchors the links of a Risk item point at, outside its code blocks, each once. */
function linkedAnchors(page: Page, item: Span): string[] {
  const anchors = blocksOf(item)
    .filter(({ kind }) => kind !== "source")
    .flatMap(({ start, end }) => page.lines.slice(start - 1, end))
    .flatMap((text) => linksIn(text, page.format))
    .map(anchorOf);
  return [...new Set(anchors.filter((anchor) => anchor !== null))];
}

/** Read chapter 11; null when the unit maps no chapter 11. */
function read(unit: DocumentationUnit): Risks | null {
  const located = unit.chapter("11");
  if (located === null) return null;
  const { page, pageName } = located;
  const items = idHeadings(located, ENTRY.risk.id.title).map(({ line, match }): RiskItem => {
    const item = headingSpan(unit, pageName, page, line);
    const fields = formFields(item, RISK_FIELDS, unit.labels);
    const anchors = linkedAnchors(page, item);
    return {
      line,
      id: idOf(ENTRY.risk.id, match[1] ?? ""),
      number: Number(match[1]),
      fields,
      kind: valueOf(fields.kind),
      priority: valueOf(fields.priority),
      status: valueOf(fields.status),
      sources: sourceLinks(unit, page, pageName, fields.source),
      linkedGoals: numbersOf(ENTRY.goal.id, anchors),
      linkedScenarios: numbersOf(ENTRY.scenario.id, anchors),
    };
  });
  return { file: pageName, items };
}

/** The unit's chapter 11: its Risk items with their fields, Source links and linked anchors. */
export const risks = perUnit(read);
