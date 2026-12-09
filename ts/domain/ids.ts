/**
 * The numbered id kinds of the strict forms (documentation-structure.md section 6,
 * *Numbers*), declared once: how an id opens a title, how it is cited in a text and its fixed
 * anchor. An id stands on its own: no letter, digit, `_` or `-` directly before or after it,
 * backticks around it allowed. The prefix is matched without case; the anchor is the
 * lower-case form (`qg-01`). Every reader that finds an id goes through here, so the kinds
 * cannot disagree on what counts as an id.
 */

/** A backtick, which may stand around an id. */
const TICK = "`";
/** No letter, digit, `_` or `-` directly before an id. */
const BEFORE = String.raw`(?<![\p{L}\p{N}_-])`;
/** No letter, digit, `_` or `-` directly after an id. */
const AFTER = String.raw`(?![\p{L}\p{N}_-])`;

/** One numbered id kind, such as `QG`. */
export interface IdKind<Prefix extends string = string> {
  /** The prefix as the forms write it: `QG`. */
  readonly prefix: Prefix;
  /** A title or cell that opens with the id: group 1 is the number, group 2 the rest. */
  readonly title: RegExp;
  /** The id cited anywhere in a text, with or without backticks: group 1 is the number. */
  readonly cited: RegExp;
  /** Every cited id of a text, for `matchAll`: group 1 is the number. */
  readonly citedAll: RegExp;
  /** Its fixed anchor, `qg-<n>`: group 1 is the number. */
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
    anchor: new RegExp(String.raw`^${prefix.toLowerCase()}-(\d+)$`, "u"),
  };
}

/** The numbered id kinds, by the Entry they name. */
export const ID = {
  goal: idKind("QG"),
  scenario: idKind("QS"),
  constraint: idKind("CON"),
  approach: idKind("SA"),
  runtime: idKind("RS"),
  risk: idKind("RISK"),
} as const;

/** The number of the first id of `kind` a text cites; null when it cites none. */
export function numberIn(kind: IdKind, text: string): number | null {
  const found = kind.cited.exec(text);
  return found === null ? null : Number(found[1]);
}

/** The number of a fixed anchor of `kind`; null for any other anchor. */
export function anchorNumber(kind: IdKind, anchor: string): number | null {
  const found = kind.anchor.exec(anchor);
  return found === null ? null : Number(found[1]);
}
