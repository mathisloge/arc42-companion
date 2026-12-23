/**
 * The Entry kinds, declared once (documentation-structure.md section 6, *Entry kinds*): per
 * kind its anchor prefix, name, chapters, numbered id form and block role, and the matchers
 * every module reads an anchor or an id through, so no two modules can disagree on what names
 * an Entry: no other module matches or builds an anchor or an id by a pattern of its own, pads
 * an id, tests a slug or builds an ADR comparison key; only a message may name a prefix or a
 * kind. Pure data and matchers over strings: no page, unit, form or Label; a chapter only as
 * its key.
 *
 * A numbered id stands on its own: no letter, digit, `_` or `-` directly before or after it,
 * backticks around it allowed. A prefix, of an id or an anchor, is matched without case; the
 * fixed anchor is the lower-case form (`qg-01`).
 */

/** A backtick, which may stand around an id. */
const TICK = "`";
/** No letter, digit, `_` or `-` directly before an id. */
const BEFORE = String.raw`(?<![\p{L}\p{N}_-])`;
/** No letter, digit, `_` or `-` directly after an id. */
const AFTER = String.raw`(?![\p{L}\p{N}_-])`;

/** A numbered id form, such as `QG-<n>`. */
export interface IdKind<Prefix extends string = string> {
  /** The prefix as the forms write it: `QG`. */
  readonly prefix: Prefix;
  /** A title or cell that opens with the id: group 1 is the number, group 2 the rest. */
  readonly title: RegExp;
  /** The id cited anywhere in a text, with or without backticks: group 1 is the number. */
  readonly cited: RegExp;
  /** Every cited id of a text, for `matchAll`: group 1 is the number. */
  readonly citedAll: RegExp;
  /** Its fixed anchor, `qg-<n>`, matched without case: group 1 is the number. */
  readonly anchor: RegExp;
}

/** The id itself, between optional backticks: group 1 is the number. */
function written(prefix: string): string {
  return `${TICK}?${prefix}-(\\d+)${TICK}?${AFTER}`;
}

function idKind<const Prefix extends string>(prefix: Prefix): IdKind<Prefix> {
  const cited = `${BEFORE}${written(prefix)}`;
  return {
    prefix,
    title: new RegExp(String.raw`^${written(prefix)}\s*(.*?)\s*$`, "iu"),
    cited: new RegExp(cited, "iu"),
    citedAll: new RegExp(cited, "giu"),
    anchor: new RegExp(String.raw`^${prefix}-(\d+)$`, "iu"),
  };
}

/** One kind of Entry: a row of the *Entry kinds* table. */
export interface EntryKind<Id extends IdKind | null = IdKind | null> {
  /** Its anchor prefix without the hyphen, lower case: `qg`. */
  readonly prefix: string;
  /** The Entry kind as the Change summary names it: `Quality goal`. */
  readonly name: string;
  /** The keys of the chapters that hold it. */
  readonly chapters: readonly string[];
  /** Its numbered id form; null for a kind whose id is a key, slug or term. */
  readonly id: Id;
  /** Its block role, `arc42-<role>`; null for a kind written as a row. */
  readonly role: string | null;
}

function kind<const Id extends IdKind | null>(
  prefix: string,
  name: string,
  chapters: readonly string[],
  id: Id,
  role: string | null,
): EntryKind<Id> {
  return { prefix, name, chapters, id, role };
}

/**
 * The Entry kinds, by the Entry they name, in the order of the spec's table. The browser script
 * `shared/companion/arc42-entries.js` holds a block generated from them
 * (`scripts/entry-kinds-script.mjs`), to be rewritten after a change here.
 */
export const ENTRY = {
  stakeholder: kind("sh", "Stakeholder", ["1.3"], null, null),
  goal: kind("qg", "Quality goal", ["1.2", "10"], idKind("QG"), "goal"),
  constraint: kind("con", "Architecture constraint", ["2"], idKind("CON"), "constraint"),
  partner: kind("cp", "Communication partner", ["3"], null, null),
  interface: kind("if", "Interface", ["3", "5"], null, null),
  approach: kind("sa", "Approach", ["4"], idKind("SA"), "approach"),
  block: kind("bb", "Building block", ["5"], null, "block"),
  runtime: kind("rs", "Runtime scenario", ["6"], idKind("RS"), "runtime"),
  node: kind("node", "Deployment node", ["7"], null, null),
  concept: kind("concept", "Concept", ["8"], null, "concept"),
  decision: kind("adr", "Decision", ["9"], idKind("ADR"), "adr"),
  scenario: kind("qs", "Quality scenario", ["10"], idKind("QS"), "scenario"),
  risk: kind("risk", "Risk item", ["11"], idKind("RISK"), "risk"),
  term: kind("term", "Glossary term", ["12"], null, null),
} as const;

/** The Entry kinds, in the order of the spec's table. */
export const ENTRY_KINDS: readonly EntryKind[] = Object.values(ENTRY);

/** The prefix reserved for chapters and sections; it opens no Entry. */
export const SECTION_PREFIX = "section";

/** Whether an anchor is a chapter's or section's: `section-` opens it, matched without case. */
export function opensSection(anchor: string): boolean {
  return anchor.toLowerCase().startsWith(`${SECTION_PREFIX}-`);
}

/** The chapter whose adopted ADR ids name a Decision by their own prefix (`sys-014`). */
const DECISIONS_CHAPTER = "9";

/** An anchor that is a numbered id in lower or upper case: `sys-014`. */
const NUMBERED_ANCHOR = /^\p{L}[\p{L}\p{N}]*-\d+$/u;

/**
 * The kind an anchor names: the kind whose prefix opens it, matched without case (`QG-01` and
 * `qg-01` name a Quality goal). In chapter 9, any other numbered anchor that no kind and no
 * section opens names a Decision (an adopted ADR id, `sys-014`). Null for any other anchor.
 */
export function entryKindOf(anchor: string, chapter: string | null = null): EntryKind | null {
  const lower = anchor.toLowerCase();
  const found = ENTRY_KINDS.find(({ prefix }) => lower.startsWith(`${prefix}-`));
  if (found !== undefined) return found;
  const adopted =
    chapter === DECISIONS_CHAPTER && NUMBERED_ANCHOR.test(anchor) && !opensSection(anchor);
  return adopted ? ENTRY.decision : null;
}

/**
 * The kind's key of an anchor (`payment` for `bb-payment`); null when another kind opens it.
 * Compare keys, not anchors: the prefix is matched without case, the key keeps its own.
 */
export function keyOf(of: EntryKind, anchor: string): string | null {
  return entryKindOf(anchor) === of ? anchor.slice(of.prefix.length + 1) || null : null;
}

/** The fixed anchor of a kind's key: `bb-payment`. */
export function anchorOf(of: EntryKind, key: string): string {
  return `${of.prefix}-${key}`;
}

/**
 * The fixed anchor of a numbered kind's id as written (`qs-01` for `QS-01`): its digits kept;
 * a text that cites no id of the kind is taken as the key itself.
 */
export function anchorOfId(of: EntryKind<IdKind>, id: string): string {
  return anchorOf(of, of.id.cited.exec(id)?.[1] ?? id);
}

/** The fewest digits a number given as a number is written with (`QG-03`). */
const ID_WIDTH = 2;

/**
 * The id of a numbered kind as the forms write it: written digits kept as written (`QG-1` for
 * `1`), a number given as a number padded to two digits (`QG-03` for 3).
 */
export function idOf(of: IdKind, digits: string | number): string {
  const number = typeof digits === "number" ? String(digits).padStart(ID_WIDTH, "0") : digits;
  return `${of.prefix}-${number}`;
}

/** The one kind of a chapter; null for a chapter that holds none or several. */
export function entryKindIn(chapter: string): EntryKind | null {
  const held = ENTRY_KINDS.filter(({ chapters }) => chapters.includes(chapter));
  return held.length === 1 ? (held[0] ?? null) : null;
}

/**
 * A title that opens with an adopted ADR id of any prefix: group 1 is the prefix, group 2 the
 * digits, group 3 the rest.
 */
const ADOPTED_TITLE = new RegExp(
  String.raw`^${TICK}?(\p{L}[\p{L}\p{N}]*)-(\d+)${TICK}?${AFTER}\s*(.*?)\s*$`,
  "u",
);

/** The id a heading's title opens with, of a numbered kind of its chapter. */
export interface TitleId {
  readonly kind: EntryKind<IdKind>;
  /** Its prefix as written: `QG`, `qg`, an adopted `SYS`. */
  readonly prefix: string;
  /** The id: as the forms write it (`QG-01`); a Decision's as written (`SYS-014`). */
  readonly id: string;
  /** Its digits as written. */
  readonly digits: string;
  /** The title after the id. */
  readonly rest: string;
}

/** Whether a kind is held by a chapter key or the chapter around it (`10` for `10.2`). */
function heldBy(of: EntryKind, chapter: string): boolean {
  return of.chapters.includes(chapter) || of.chapters.includes(chapter.split(".")[0] ?? "");
}

/**
 * The id a heading's title (as plain text) opens with, of a numbered kind its chapter holds; in
 * chapter 9 an ADR id of any prefix (an adopted `SYS-014`). Null for none, and outside a chapter.
 */
export function titleIdOf(title: string, chapter: string | null): TitleId | null {
  if (chapter === null) return null;
  if (chapter === DECISIONS_CHAPTER) {
    const [, prefix, digits, rest = ""] = ADOPTED_TITLE.exec(title) ?? [];
    return prefix === undefined || digits === undefined
      ? null
      : { kind: ENTRY.decision, prefix, id: `${prefix}-${digits}`, digits, rest };
  }
  for (const held of ENTRY_KINDS.filter(numbered)) {
    if (!heldBy(held, chapter)) continue;
    const [opening, digits, rest = ""] = held.id.title.exec(title) ?? [];
    if (opening !== undefined && digits !== undefined) {
      const prefix = opening.replace(/^`/u, "").slice(0, held.id.prefix.length);
      return { kind: held, prefix, id: idOf(held.id, digits), digits, rest };
    }
  }
  return null;
}

/** Whether a kind has a numbered id form. */
function numbered(of: EntryKind): of is EntryKind<IdKind> {
  return of.id !== null;
}

/** A group's anchor: `scenarios-<goal anchor>`. */
const GROUP = /^scenarios-(.+)$/iu;

/**
 * The goal anchor a group anchor belongs to (`scenarios-qg-01` belongs to `qg-01`); null for
 * an anchor that is no group's.
 */
export function groupOf(anchor: string): string | null {
  const goal = GROUP.exec(anchor)?.[1];
  return goal !== undefined && entryKindOf(goal) === ENTRY.goal ? goal : null;
}

/**
 * An ADR id, `<PREFIX>-<digits>` with any prefix (`ADR-07`, `SYS-014`): group 1 is the
 * prefix, group 2 the digits. Compared as prefix and number without case.
 */
const ADR_ID = /(?<![\p{L}\p{N}_-])(\p{L}[\p{L}\p{N}]*)-(\d+)(?![\p{L}\p{N}_-])/u;

/** Every ADR id of a text, for `matchAll`. */
const ADR_IDS = new RegExp(ADR_ID.source, "gu");

/** An ADR id as written and in normal form. */
export interface AdrId {
  /** For example `ADR-07`. */
  readonly id: string;
  /**
   * The one comparison key: its prefix in upper case and its number without leading zeros,
   * so `adr-9` and `ADR-09` both key `ADR-9`. Two ids of one ADR are the same exactly when
   * their keys are.
   */
  readonly key: string;
}

/** The ADR id of a prefix and digits as written. */
export function adrIdOf(prefix: string, digits: string): AdrId {
  return { id: `${prefix}-${digits}`, key: `${prefix.toUpperCase()}-${Number(digits)}` };
}

/** Every ADR id a text cites, in the order written. */
export function adrIdsIn(text: string): AdrId[] {
  return [...text.matchAll(ADR_IDS)].map(([, prefix = "", digits = ""]) => adrIdOf(prefix, digits));
}

/** Whether a text cites an ADR id. */
export function citesAdrId(text: string): boolean {
  return ADR_ID.test(text);
}

/** An id as an anchoring reason writes it: a prefix in upper case, a hyphen and a number. */
const ANY_ID = /(?<![\p{L}\p{N}_-])[A-Z][A-Z0-9]*-\d+(?![\p{L}\p{N}_])/u;

/** Whether a text names an id of any kind (`CON-02`, `QG-01`, `ADR-03`, `SYS-014`). */
export function namesId(text: string): boolean {
  return ANY_ID.test(text);
}

/**
 * An id token of a restructure: a capital letter, more letters, an optional hyphen and a
 * number with optional `.` or `-` parts, with an optional trailing colon (`QS02`, `QG-01`,
 * `QR-1.2:`). Looser than an id form, because an adopted page numbers its own way.
 */
const ID_TOKEN = /^(\p{Lu}\p{L}+-?\d+(?:[.-]\d+)*):?$/u;

/** The id a word is as an id token, without its colon; null when it is none. */
export function idToken(word: string): string | null {
  return ID_TOKEN.exec(word)?.[1] ?? null;
}

/** A slug key: lower-case words joined by hyphens. */
const SLUG_KEY = "[a-z0-9]+(?:-[a-z0-9]+)*";

/** A text that is one slug and nothing else. */
const SLUG = new RegExp(`^${SLUG_KEY}$`, "u");

/** Whether an id is a slug: lower-case kebab-case (`operator`, `ops-team`). */
export function isSlug(id: string): boolean {
  return SLUG.test(id);
}

/** The keys of a kind's anchors a text names anywhere (`operator` for `sh-operator`), in order. */
export function anchorKeysIn(of: EntryKind, text: string): string[] {
  const anchors = new RegExp(`${BEFORE}${of.prefix}-(${SLUG_KEY})`, "gu");
  return [...text.matchAll(anchors)].map((match) => match[1] ?? "");
}

/** The number of the first id of `kind` a text cites; null when it cites none. */
export function numberIn(of: IdKind, text: string): number | null {
  const found = of.cited.exec(text);
  return found === null ? null : Number(found[1]);
}

/** The number of a fixed anchor of `kind`; null for any other anchor. */
export function anchorNumber(of: IdKind, anchor: string): number | null {
  const found = of.anchor.exec(anchor);
  return found === null ? null : Number(found[1]);
}
