/**
 * The ADR form both layouts of chapter 9 share (documentation-structure.md section 12,
 * Chapter 9 ADR and ADR pages): the field rows under an ADR's heading, and how an ADR page
 * is read. `chapters.ts` names the ADR pages not in plugin form; `decisions.ts` reads
 * the ADRs from them.
 */
import { titleOf } from "../document/index.js";
import type { AdrPage, DocumentationUnit } from "../workspace/index.js";
import { ENTRY, type TitleId } from "../entries/index.js";
import { outlineOf, type Entry } from "./outline.js";
import { perUnit } from "./memo.js";
import { ADR_FIELDS, formFields } from "./forms.js";
import type { Field, Span } from "./readers.js";

/** The fields of one ADR, each null when the ADR does not write it. */
export interface AdrFields {
  readonly status: Field | null;
  readonly supersededBy: Field | null;
  readonly date: Field | null;
  readonly winningGoal: Field | null;
  readonly deviatesFrom: Field | null;
  readonly workItems: Field | null;
}

/**
 * The fields of an ADR: its Entry, or the section of its heading; null when it has none, so it
 * is no ADR.
 */
export function adrFieldsOf(unit: DocumentationUnit, span: Span): AdrFields | null {
  const {
    status = null,
    supersededBy = null,
    date = null,
    winningGoal = null,
    deviatesFrom = null,
    workItems = null,
  } = formFields(span, ADR_FIELDS, unit.labels);
  const fields = { status, supersededBy, date, winningGoal, deviatesFrom, workItems };
  return Object.values(fields).every((field) => field === null) ? null : fields;
}

/** An ADR page as the check reads it. */
export interface AdrPageReading {
  readonly adrPage: AdrPage;
  /** The line of the page title; 1 when the page has no heading. */
  readonly line: number;
  /** The title's Entry: an anchored Entry or an id heading; null when the title is neither. */
  readonly entry: Entry | null;
  /** The ADR id the title opens with; null when it opens with none. */
  readonly id: TitleId | null;
  /** The field rows under the title; null when it has none. */
  readonly fields: AdrFields | null;
  /**
   * Why the page is not in plugin form (CR-SET-06): its title carries no ADR id, or its
   * fields are not field rows under the title (page attributes, front matter, a Status
   * section); null when it is in plugin form.
   */
  readonly problem: string | null;
}

function readPage(unit: DocumentationUnit, adrPage: AdrPage): AdrPageReading {
  const outline = outlineOf({ unit, name: adrPage.file, page: adrPage.page });
  const title = outline === null ? null : titleOf(outline);
  const line = title?.start ?? 1;
  // Recognising the form reads the title's Entry, as every reader reads an ADR.
  const entry = title?.entry ?? null;
  const id = entry?.titleId?.kind === ENTRY.decision ? entry.titleId : null;
  const fields = entry === null ? null : adrFieldsOf(unit, entry);
  const problem =
    id === null
      ? "its title carries no ADR id"
      : fields === null
        ? "its fields are not field rows under its title"
        : null;
  return { adrPage, line, entry, id, fields, problem };
}

/** The unit's ADR pages, read, in file order. */
export const adrPageReadings = perUnit((unit: DocumentationUnit): readonly AdrPageReading[] =>
  unit.adrPages.map((adrPage) => readPage(unit, adrPage)),
);
