/**
 * The AsciiDoc link forms, as Asciidoctor reads them: the one definition the line scan and
 * the line helpers of the adapter share.
 *
 * - Macros: `xref:target[text]` and `link:target[text]`.
 * - A URL followed by its text: `https://…[text]`.
 * - Cross references: `<<id>>`, `<<id,text>>` and `<<page.adoc#id,text>>` (`<<page#id>>`
 *   names `page.adoc`).
 *
 * A link's target is read as a page link's: a cross reference to an anchor of its own page
 * gives `#id`, one to another page the page and its fragment, as an `xref:` macro does.
 */
import type { TextLink } from "../../page.js";
import { isId, WORD } from "./anchors.js";

const SUFFIX = ".adoc";
/** A link: a macro, a URL with text or a cross reference; target and text are captured in pairs. */
const LINK = new RegExp(
  [
    String.raw`(?<![${WORD}])(?:xref|link):([^\s\[]+)\[([^\]]*)\]?`,
    String.raw`(?<![:${WORD}])([${WORD}]+://[^\s\[]+)\[([^\]]*)\]?`,
    String.raw`<<([^,>]+)(?:,([^>]*))?>>`,
  ].join("|"),
  "gu",
);

/**
 * The target of a cross reference as a page link's: `#id` for an anchor of its own page,
 * `page.adoc` or `page.adoc#id` for another page; a page named without its suffix gets it.
 */
function crossReferenceTarget(written: string): string {
  const target = written.trim();
  const hash = target.indexOf("#");
  if (hash < 0) return target.endsWith(SUFFIX) ? target : `#${target}`;
  const page = target.slice(0, hash);
  if (page === "") return target;
  const name = page.slice(page.lastIndexOf("/") + 1);
  return name.includes(".") ? target : `${page}${SUFFIX}${target.slice(hash)}`;
}

/**
 * The id a link without a page part names: a cross reference's `#id`, or an `xref:` whose
 * target is `#id` or an id without `#` and without the page suffix (Asciidoctor reads
 * `xref:id[]` as `<<id>>`). Null for a link that names a page, for a URL, a `link:` macro,
 * and an id that holds an attribute reference. A natural cross reference's id holds a space.
 */
function pagelessId(whole: string, target: string, reference: boolean): string | null {
  if (target.includes("{")) return null;
  if (reference) {
    if (!target.startsWith("#")) return null;
    const id = target.slice(1).trim();
    return id.includes(" ") || isId(id) ? id : null;
  }
  if (!whole.startsWith("xref:")) return null;
  const id = target.startsWith("#") ? target.slice(1) : target;
  return id.includes("#") || id.endsWith(SUFFIX) || !isId(id) ? null : id;
}

/** The cross references without a page part in a text, in the order written. */
export function crossReferencesIn(text: string): { id: string; natural: boolean; text: string }[] {
  return [...text.matchAll(LINK)].flatMap((match) => {
    const [whole, macro, macroText, , , reference, referenceText] = match;
    const target = reference === undefined ? (macro ?? "") : crossReferenceTarget(reference);
    const id = pagelessId(whole, target, reference !== undefined);
    const label = (reference === undefined ? macroText : referenceText) ?? "";
    return id === null
      ? []
      : [{ id, natural: id.includes(" ") || id.toLowerCase() !== id, text: label.trim() }];
  });
}

/** The links in a text, in the order written. */
export function linksIn(text: string): TextLink[] {
  return [...text.matchAll(LINK)].map((match) => {
    const [whole, macro, macroText, url, urlText, reference, referenceText] = match;
    const at = { start: match.index, end: match.index + whole.length };
    if (reference !== undefined) {
      return {
        target: crossReferenceTarget(reference),
        label: (referenceText ?? "").trim(),
        ...at,
      };
    }
    return { target: macro ?? url ?? "", label: (macroText ?? urlText ?? "").trim(), ...at };
  });
}
