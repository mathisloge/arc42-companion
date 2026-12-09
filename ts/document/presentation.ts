/**
 * Presentation markup (ADR 0025, documentation-structure.md section 13): AsciiDoc roles on
 * Entries, field lists and closed-vocabulary values, and the class markup a Markdown page
 * must not hold. The domain reads a closed-vocabulary value through `withoutPresentation`,
 * the chips of a field value through `chipsIn`, and a page's roles through `presentationIn`.
 */
import type { Page, PresentationMark } from "./page.js";

/** An inline role wrapper with an attribute list: `[.a.b]#text#` or `[.a.b]##text##`. */
const ROLE_WRAPPER = /\[([^\]\n]*)\](##?)(?!#)(.+?)\2/gu;
/** An unconstrained mark without attributes: `##text##`. */
const BARE_MARK = /##(?!#)(.+?)##/gu;
const SPAN_TAG = /<\/?span\b[^>]*>/giu;
/** One leading emoji (with its variation selector, skin tone and ZWJ sequence) or `:shortcode:`. */
const LEADING_EMOJI =
  /^(?:\p{Extended_Pictographic}️?\p{Emoji_Modifier}?(?:‍\p{Extended_Pictographic}️?\p{Emoji_Modifier}?)*|:[a-z0-9_+-]+:)\s*/u;
/** A shorthand part of an attribute list's first entry: `#id`, `.role` or `%option`. */
const SHORTHAND = /([#.%])([^#.%\s]+)/gu;
const ROLE_ATTRIBUTE = /(?:^|,)\s*role\s*=\s*"?([^",]*)"?/u;

/** A chip: an inline role wrapper, its roles and the text it wraps. */
export interface Chip {
  readonly roles: readonly string[];
  readonly text: string;
}

/** The roles an AsciiDoc attribute list names: its `.role` shorthands and its `role=` entry. */
export function rolesOf(attributes: string): string[] {
  const first = attributes.split(",")[0] ?? "";
  const roles = first.includes("=")
    ? []
    : [...first.matchAll(SHORTHAND)].filter((part) => part[1] === ".").map((part) => part[2] ?? "");
  const named = ROLE_ATTRIBUTE.exec(attributes)?.[1];
  if (named !== undefined) roles.push(...named.split(/\s+/u).filter((role) => role !== ""));
  return roles;
}

/**
 * A closed-vocabulary value without its presentation: role wrappers read as their text,
 * `<span>` tags dropped, then one leading emoji or `:shortcode:` dropped. No word goes.
 */
export function withoutPresentation(text: string): string {
  const unwrapped = text
    .replace(ROLE_WRAPPER, (_match, _attributes: string, _mark: string, inner: string) => inner)
    .replace(BARE_MARK, (_match, inner: string) => inner)
    .replace(SPAN_TAG, "")
    .trim();
  return unwrapped.replace(LEADING_EMOJI, "").trim();
}

/**
 * Markup that wraps a run of text: a role wrapper (`[.x]#…#`), a bare mark (`#…#`, `##…##`)
 * or emphasis (`*…*`, `**…**`, `_…_`, `__…__`), opening at the start of the text or after a
 * space. Open points read their Label and text through it (documentation-structure.md, Text
 * without markup).
 */
const WRAPPER =
  /(?<=^|\s)(?:\[[^\]\n]*\])?(##|#|\*\*|\*|__|_)(?![#*_\s])(.+?)(?<!\s)\1(?![#*_\p{L}\p{N}])/gu;

/**
 * A text without the wrappers whose wrapped text `unwrap` accepts, and without a wrapper
 * around the whole text: each reads as the text it wraps.
 */
export function withoutWrappers(text: string, unwrap: (inner: string) => boolean): string {
  const trimmed = text.trim();
  const whole = new RegExp(`^${WRAPPER.source}$`, "u").exec(trimmed);
  const base = whole === null ? trimmed : (whole[2] ?? "");
  return base.replace(WRAPPER, (match, _mark: string, inner: string) =>
    unwrap(inner) ? inner : match,
  );
}

/** The role wrappers with roles in a text, in order. */
export function chipsIn(text: string): Chip[] {
  return [...text.matchAll(ROLE_WRAPPER)]
    .map((match) => ({ roles: rolesOf(match[1] ?? ""), text: match[3] ?? "" }))
    .filter((chip) => chip.roles.length > 0);
}

/**
 * The presentation markup in a page's prose, one mark per line that holds any, as the
 * page's format reads it: in AsciiDoc the roles of block attribute lines and role wrappers;
 * in Markdown a `<span class>`, an attribute list with a class or an `arc42-` class.
 */
export function presentationIn(page: Page): PresentationMark[] {
  return page.prose.flatMap((line) =>
    page.format.lines.presentationMarks(page.lines[line - 1] ?? "", line),
  );
}
