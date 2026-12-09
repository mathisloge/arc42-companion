/**
 * The id Asciidoctor generates for a section without an explicit id (`Section.generate_id`,
 * documentation-structure.md section 6, Auto-generated ids): the converted title in lower
 * case without tags, character references and characters other than word characters,
 * spaces, `-` and `.`; `idprefix` before it (default `_`); runs of spaces, `.`, `-` and the
 * separator become one `idseparator` (default `_`, only its first character counts), none
 * at the end, nor at the start when the prefix is empty. An id the document already holds
 * gets the separator and a number from 2. Nothing is generated while `sectids` is unset.
 */
const INVALID =
  /<[^>]+>|&(?:[a-z][a-z]+\d{0,2}|#\d\d\d{0,4}|#x[\da-f][\da-f][\da-f]{0,3});|[^ \p{L}\p{M}\p{N}\p{Pc}.-]+?/gu;
const DEFAULT = "_";
/** The characters a separator replaces: space, `.`, `-` and the separator itself. */
const REPLACED = " .-";
/** The first number a repeated id gets. */
const FIRST_REPEAT = 2;

const escaped = (text: string): string => text.replace(/[\\\]^-]/gu, String.raw`\$&`);

export function sectionId(
  idTitle: string,
  attribute: (name: string) => string | null | undefined,
  taken: (id: string) => boolean,
): string | null {
  if (attribute("sectids") === null) return null;
  const prefix = attribute("idprefix") ?? DEFAULT;
  const separator = (attribute("idseparator") ?? DEFAULT).slice(0, 1);
  let id = `${prefix}${idTitle.toLowerCase().replace(INVALID, "")}`;
  if (separator === "") id = id.replaceAll(" ", "");
  else {
    const runs = new RegExp(`[${escaped(REPLACED + separator)}]+`, "gu");
    id = id.replace(runs, separator);
    if (id.endsWith(separator)) id = id.slice(0, -1);
    if (prefix === "" && id.startsWith(separator)) id = id.slice(1);
  }
  if (!taken(id)) return id;
  let number = FIRST_REPEAT;
  while (taken(`${id}${separator}${number}`)) number += 1;
  return `${id}${separator}${number}`;
}
