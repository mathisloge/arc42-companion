/**
 * Chapter 9 of a unit: its ADRs, read from either format and either layout.
 *
 * The form is in documentation-structure.md section 12 (Chapter 9 ADR, ADR pages). With an
 * ADR folder, each ADR page in plugin form is an ADR too: its title carries the id and the
 * field rows follow it (`adr-form.ts`), so no rule tells the layouts apart. An ADR is a heading
 * below the chapter heading that carries an id (`<PREFIX>-<digits>`, `ADR-07` by default,
 * `SYS-014` in a brownfield chapter) and is followed by at least one field of the form:
 * Status, Winning goal, Superseded by, Date, Deviates from or Work items. Field names are Labels of the unit,
 * so a chapter in another language parses once its Labels are recorded. A heading without a
 * field is free text, not an ADR.
 *
 * Ids are compared in their normal form `PREFIX-<number>`: prefix in capitals, number without
 * leading zeros, so `adr-7` and `ADR-07` are the same id (documentation-structure.md section 6).
 */
import { plainText, type Format, type Page } from "../document/index.js";
import type { CrossLink, DocumentationUnit } from "../workspace/index.js";
import { ADR_ID, ADR_IDS } from "../entries/index.js";
import { adrFieldsOf, adrPageReadings } from "./adr-form.js";
import { headingSpan } from "./outline.js";
import { chapter } from "./chapters.js";
import { goalsIn, idHeadings } from "./goal-blocks.js";
import { linksWithText } from "./landings.js";
import { perUnit } from "./memo.js";
import { leadWord, type Field } from "./readers.js";

/** An ADR id as written and in normal form. */
export interface AdrId {
  /** For example `ADR-07`. */
  readonly id: string;
  /** For example `ADR-7`; two ids of one ADR are the same exactly when their keys are. */
  readonly key: string;
}

/** An ADR of chapter 9: a sub-heading of the chapter 9 page, or an ADR page. */
export interface Decision extends AdrId {
  /** The page holding it, relative to the unit folder: the chapter 9 page or its ADR page. */
  readonly file: string;
  /** The line of the heading (an ADR page's title). */
  readonly line: number;
  /**
   * The status: the Status field's text before the first `:`, lower case and without markup,
   * so `rejected: <reason>` is `rejected`; null when the ADR has no Status field.
   */
  readonly status: string | null;
  /** The Winning goal field; null when the ADR has none. */
  readonly winningGoal: Field | null;
  /** The QG ids the Winning goal names, each once, as written. */
  readonly goals: readonly { readonly id: string; readonly number: number }[];
  /** The Superseded by field; null when the ADR has none. */
  readonly supersededBy: Field | null;
  /** The ADR ids the Superseded by field names, each once. */
  readonly supersededByIds: readonly AdrId[];
  /** The Date field (of the last status change); null when the ADR has none. */
  readonly date: Field | null;
  /** The Deviates from field; null when the ADR has none. */
  readonly deviatesFrom: Field | null;
  /** The cross-document links in the Deviates from field. */
  readonly deviationLinks: readonly CrossLink[];
  /** The Work items field (tracker links, CR-LNK-10); null when the ADR has none. */
  readonly workItems: Field | null;
}

/** The statuses of an ADR (documentation-structure.md section 12, Chapter 9 ADR). */
const ADR_STATUSES: ReadonlySet<string> = new Set([
  "proposed",
  "accepted",
  "rejected",
  "superseded",
  "deprecated",
]);

/** A link in chapter 9 to an ADR page. */
export interface IndexLink {
  readonly adr: Decision;
  readonly line: number;
  /**
   * The status word written after the link, read through the field normaliser, lower case,
   * without a reason after `:`; null when the text after it opens with no status word, such
   * as the ADR's title.
   */
  readonly shownStatus: string | null;
}

/** An ADR page as chapter 9's index sees it. */
export interface AdrPageEntry {
  /** Relative to the unit folder. */
  readonly file: string;
  /** The line of its title; 1 when it has none. */
  readonly line: number;
  /** Whether a link in chapter 9 names it. */
  readonly linked: boolean;
}

/**
 * The status a text after a link to an ADR shows (CR-SOL-04): its first word through the field
 * normaliser, lower case, a reason after `:` not read, when that word is an ADR status; null
 * when it shows none, as when the text opens with a title or prose ("for the card flow").
 * Separators before it (a table's `|`, a comma) are skipped.
 */
export function statusWordAfter(after: string): string | null {
  const word = /^[^\p{L}]*(\p{L}+)/u.exec(leadWord(after))?.[1] ?? null;
  return word !== null && ADR_STATUSES.has(word) ? word : null;
}

/** The unit's chapter 9. */
export interface Decisions {
  /** The page holding chapter 9, relative to the unit folder. */
  readonly file: string;
  /** The line of the chapter's heading. */
  readonly line: number;
  /** The ADRs: the chapter 9 page's in document order, then the ADR pages' in file order. */
  readonly adrs: readonly Decision[];
  /**
   * The links in chapter 9 to the ADR pages, each with the status word shown after it
   * (CR-SOL-04), in page and line order.
   */
  readonly index: readonly IndexLink[];
  /**
   * Every ADR page, in plugin form or not, in file order: its title line and whether chapter 9
   * links it (CR-LNK-12). Empty without an ADR folder.
   */
  readonly adrPages: readonly AdrPageEntry[];
  /**
   * The cycles of Superseded by links, each as the ADRs on it from the first in document
   * order, not closed. An ADR that only leads into a cycle is on none.
   */
  readonly supersessionCycles: readonly (readonly Decision[])[];
}

function adrId(prefix: string, digits: string): AdrId {
  return { id: `${prefix}-${digits}`, key: `${prefix.toUpperCase()}-${Number(digits)}` };
}

/** Every `<PREFIX>-<digits>` id of a text read as plain text, each once, in the order written. */
export function idsIn(text: string): AdrId[] {
  const found = new Map<string, AdrId>();
  for (const [, prefix = "", digits = ""] of plainText(text).matchAll(ADR_IDS)) {
    const id = adrId(prefix, digits);
    if (!found.has(id.key)) found.set(id.key, id);
  }
  return [...found.values()];
}

/** Follow the Superseded by links of every ADR and collect each cycle they return along. */
function cyclesOf(adrs: readonly Decision[]): Decision[][] {
  const byKey = new Map<string, Decision>();
  for (const adr of adrs) if (!byKey.has(adr.key)) byKey.set(adr.key, adr);
  const done = new Set<Decision>();
  const found: Decision[][] = [];
  const visit = (adr: Decision, path: readonly Decision[]): void => {
    const at = path.indexOf(adr);
    if (at >= 0) {
      const cycle = path.slice(at);
      const first = Math.min(...cycle.map((member) => adrs.indexOf(member)));
      const start = cycle.findIndex((member) => adrs.indexOf(member) === first);
      found.push([...cycle.slice(start), ...cycle.slice(0, start)]);
    } else if (!done.has(adr)) {
      for (const { key } of adr.supersededByIds) {
        const next = byKey.get(key);
        if (next !== undefined) visit(next, [...path, adr]);
      }
      done.add(adr);
    }
  };
  for (const adr of adrs) visit(adr, []);
  return found;
}

/** The ADR whose heading is on `line` of `page` (`file`); none when no field follows the heading. */
function decisionAt(
  unit: DocumentationUnit,
  file: string,
  page: Page,
  line: number,
  match: RegExpExecArray,
): Decision[] {
  const fields = adrFieldsOf(unit, headingSpan(unit, file, page, line));
  if (fields === null) return [];
  const { status, supersededBy, date, winningGoal, deviatesFrom, workItems } = fields;
  return [
    {
      ...adrId(match[1] ?? "", match[2] ?? ""),
      file,
      line,
      status: status === null ? null : leadWord(status.value),
      winningGoal,
      goals: goalsIn(winningGoal ?? undefined),
      supersededBy,
      supersededByIds: idsIn(supersededBy?.value ?? ""),
      date,
      deviatesFrom,
      deviationLinks:
        deviatesFrom === null
          ? []
          : unit.crossLinks.filter(
              (link) =>
                link.file === file &&
                deviatesFrom.line <= link.line &&
                link.line <= deviatesFrom.end,
            ),
      workItems,
    },
  ];
}

/** The text after the link to `target` in `text`; null when `text` holds no such link. */
function afterLinkIn(text: string, target: string, format: Format): string | null {
  return (
    linksWithText(text, format).find(({ link }) => link.target === target.trim())?.after ?? null
  );
}

/**
 * The text after the index link to `target` on `line`: in a table, the rest of its cell and
 * the cells after it in its row, also when each cell stands on a line of its own; elsewhere,
 * the rest of its line.
 */
function textAfterLink(page: Page, line: number, target: string): string {
  for (const { cells } of page.tables.flatMap(({ rows }) => rows)) {
    const at = cells.findIndex((cell) => cell.line === line);
    const own = at < 0 ? null : afterLinkIn(cells[at]?.text ?? "", target, page.format);
    if (own !== null) return [own, ...cells.slice(at + 1).map(({ text }) => text)].join(" | ");
  }
  return afterLinkIn(page.lines[line - 1] ?? "", target, page.format) ?? "";
}

/** Read chapter 9, its sub-headings and its ADR pages; null when the unit maps no chapter 9. */
function read(unit: DocumentationUnit): Decisions | null {
  const located = unit.chapter("9");
  if (located === null) return null;
  const { page, pageName } = located;
  const onPage = idHeadings(located, ADR_ID).flatMap(({ line, match }) =>
    decisionAt(unit, pageName, page, line, match),
  );
  const readings = adrPageReadings(unit);
  // An ADR page not in plugin form is no ADR here; CR-SET-06 reports it.
  const onAdrPages = readings.flatMap(({ adrPage, line, id, problem }) =>
    id === null || problem !== null ? [] : decisionAt(unit, adrPage.file, adrPage.page, line, id),
  );
  const adrs = [...onPage, ...onAdrPages];
  const index = readings
    .flatMap(({ adrPage }) => {
      const adr = onAdrPages.find(({ file }) => file === adrPage.file);
      return adr === undefined
        ? []
        : adrPage.linkedBy.map(({ target, line }): IndexLink => ({
            adr,
            line,
            shownStatus: statusWordAfter(textAfterLink(page, line, target)),
          }));
    })
    .toSorted((a, b) => a.line - b.line);
  return {
    file: pageName,
    line: located.heading.line,
    adrs,
    index,
    adrPages: readings.map(({ adrPage: { file, linkedBy }, line }) => ({
      file,
      line,
      linked: linkedBy.length > 0,
    })),
    supersessionCycles: cyclesOf(adrs),
  };
}

/** The unit's chapter 9: its ADRs with their status, goal, supersession and deviation. */
export const decisions = perUnit(read);

/**
 * Whether the unit's chapter 9 defines an ADR with this id (`AdrId.key`); null when that
 * cannot be told: chapter 9 is written but not in plugin form (CR-SET-06 reports that).
 */
export function definesAdr(unit: DocumentationUnit, key: string): boolean | null {
  if (decisions(unit)?.adrs.some((adr) => adr.key === key) === true) return true;
  return chapter(unit, "9").availability === "not-in-form" ? null : false;
}
