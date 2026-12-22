/**
 * The named forms of a text (docs/architecture/05-building-block-view.md, *Text forms*), each declared here once on
 * top of `document`'s `plainText`: *shown*, *compared*, *Label form*, *closed value*, *term
 * key*, *unmarked*, *prose words* and *edge description*, each ending in `spaced`. No other
 * module composes them, and a View hands a rule the form it compares.
 *
 * Also the id and text facts the domain readers share: the ids a text names through `sh-`
 * anchors or backticks, the id a cited id is a likely typo of, a Withdrawn tombstone and
 * where two texts first differ.
 */
import {
  plainText,
  replaceLinks,
  withAttributeValues,
  withoutPresentation,
  withoutWrappers,
  wordsOf,
  type Page,
} from "../document/index.js";
import { anchorKeysIn, ENTRY } from "../entries/index.js";
import type { DocumentationUnit } from "../workspace/index.js";

/** The backticks, emphasis marks and spaces around a text. */
const MARKUP = /^[`*_ \t]+|[`*_ \t]+$/gu;

const CODE_SPAN = /`([^`]*)`/gu;

/** The parenthesised group that ends an edge label: the technology the edge uses. */
const TECHNOLOGY = /\([^()]*\)\s*$/u;

/**
 * Each run of whitespace one space, the ends trimmed: the last step of every form, and the
 * whole reading of a text kept as written otherwise (an Open point's text).
 */
export function spaced(text: string): string {
  return text.replace(/\s+/gu, " ").trim();
}

/**
 * The *unmarked* form: a text as written, links kept, without the backticks, emphasis marks
 * and spaces around it. For an id, a tag or a URL as written, where reading links as their
 * text would lose the target.
 */
export function unmarked(text: string): string {
  return spaced(text.replace(MARKUP, ""));
}

/**
 * The *compared* form: what rules compare. Links read as their text, the backticks and
 * emphasis marks around the text stripped, each run of whitespace one space. Empty when the
 * text says nothing.
 */
export function compared(written: string): string {
  return unmarked(plainText(written));
}

/**
 * A name as the names of Shared elements are compared: the *compared* form of its first line,
 * case kept (`termKey` is the same without case).
 */
export function sharedName(written: string): string {
  return compared(written.split("\n")[0] ?? "");
}

/** The *prose words* form: what prose rules read, links as their text, inline code and link targets dropped. */
export function proseWords(written: string): string {
  return spaced(wordsOf(plainText(written)));
}

/**
 * The *edge description*: an edge label without the parenthesised technology that ends it,
 * in the *compared* form. A parenthesised group elsewhere in the label stays.
 */
export function edgeDescription(label: string): string {
  return compared(label.replace(TECHNOLOGY, ""));
}

/** The word `via` with the text after its last use in an edge description. */
const AFTER_VIA = /^(?:.*\s)?via(?:\s+(.*))?$/u;

/**
 * The interface an *edge description* names: the text after its last `via`; empty when none
 * follows, null when the description does not hold the word.
 */
export function interfaceAfterVia(description: string): string | null {
  const match = AFTER_VIA.exec(description);
  return match === null ? null : compared(match[1] ?? "");
}

/**
 * The *Label form*: a written header cell, field name or title as it is matched with a Label,
 * the *compared* form in lower case. Every comparison of a written text with a Label goes
 * through here, so recognising a form (CR-SET-06) and parsing it never disagree.
 */
export function labelForm(written: string): string {
  return compared(written).toLowerCase();
}

/**
 * The *closed value* (tool-package.md, closed-vocabulary fields): a closed-vocabulary value as
 * rules compare it. Role wrappers, `<span>` tags and one leading emoji or `:shortcode:` go,
 * then the value reads in the *compared* form. It never removes a word, so a value outside the
 * vocabulary still fails its rule.
 */
export function closedValue(value: string): string {
  return compared(withoutPresentation(value));
}

/**
 * The word a closed-vocabulary value opens with (a status, a kind): its *closed value* before
 * the first `:`, without any markup marks, lower case; empty when none.
 */
export function leadWord(value: string): string {
  const text = closedValue(value).replace(/[`*_]/gu, "");
  return (text.split(":")[0] ?? "").trim().toLowerCase();
}

/**
 * The *term key*: a glossary term, or a label compared with one, as terms are compared: the
 * *compared* form of its first line, without case and repeated spaces.
 */
export function termKey(written: string): string {
  return labelForm(written.split("\n")[0] ?? "");
}

/**
 * A version of a file: the unit that holds it, if any, its name there (relative to the unit
 * folder; outside a unit, its file name) and its page, null where this version has none (a
 * new or a deleted file, or a file that is no page).
 */
export interface PageAt {
  readonly unit?: DocumentationUnit | undefined;
  readonly name: string;
  readonly page: Page | null;
}

/**
 * The attribute values a version of a page is rendered with: as its unit resolves them for
 * one of its pages, else as the page's header sets them.
 */
function attributesOf({ unit, name, page }: PageAt): (attribute: string) => string | null {
  if (unit !== undefined && unit.page(name) !== null) return unit.attributesAt(name);
  return (attribute) => {
    const value = page?.headerAttributes.get(attribute);
    return typeof value === "string" ? value : null;
  };
}

/**
 * The *shown* form of the texts of a version of a page: what a place line and the Change
 * summary print. Attribute references read as their values, links as their text (a link
 * without a text of its own as its target), without anchors, wrappers, presentation or code
 * marks, each run of whitespace one space.
 */
export function shownIn(at: PageAt, page: Page): (text: string) => string {
  const attribute = attributesOf(at);
  return (text) => {
    const linked = replaceLinks(withAttributeValues(text, page.format, attribute), (link) =>
      link.label === "" ? link.target : link.label,
    );
    return spaced(
      withoutWrappers(withoutPresentation(plainText(linked)), () => true).replace(CODE_SPAN, "$1"),
    );
  };
}

/** A Withdrawn tombstone: `Withdrawn: <reason>`, the reason captured. */
export const WITHDRAWN = /^withdrawn\s*:\s*(.*)$/iu;

const BACKTICKED = /`([^`]+)`/gu;

/** The stakeholder ids of the `sh-<id>` anchors in a text, in order. */
export function stakeholderAnchorIds(text: string): string[] {
  return anchorKeysIn(ENTRY.stakeholder, text);
}

/** The backticked parts of a text, in order. */
export function backticked(text: string): string[] {
  return [...text.matchAll(BACKTICKED)].map((match) => match[1] ?? "");
}

/** The 0-based index of the first line where two texts differ; null when they are equal. */
export function firstDifference(a: readonly string[], b: readonly string[]): number | null {
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    if (a[index] !== b[index]) return index;
  }
  return null;
}

/** An id with case and the difference between `-` and `_` taken out. */
function looseForm(id: string): string {
  return id.toLowerCase().replaceAll("_", "-");
}

/** Whether `a` becomes `b` by one inserted, deleted or replaced character. */
function oneEditApart(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  let start = 0;
  while (start < short.length && short[start] === long[start]) start += 1;
  const skip = short.length === long.length ? 1 : 0;
  return short.slice(start + skip) === long.slice(start + 1);
}

/**
 * The id of `ids` that `cited` is a likely typo of: equal apart from case, `-` and `_`, or one
 * inserted, deleted or replaced character beyond that. The closest wins (equal apart from
 * case, `-` and `_` before one character apart), then the first in `ids`; null when none.
 */
export function likelyTypoOf(cited: string, ids: readonly string[]): string | null {
  const loose = looseForm(cited);
  return (
    ids.find((id) => looseForm(id) === loose) ??
    ids.find((id) => oneEditApart(looseForm(id), loose)) ??
    null
  );
}
