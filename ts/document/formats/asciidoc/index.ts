/**
 * The AsciiDoc format (`.adoc`): its reader, how the line scan reads one of its lines, the
 * strings the tool writes into its pages, and its capabilities (`Format` in
 * `page.ts`).
 */
import { leadingLabel, markupIn } from "../../lines.js";
import type { FieldName, Format, PresentationMark } from "../../page.js";
import { chipsIn, rolesOf } from "../../presentation.js";
import { anchorsIn, isBlockAnchorLine, withoutInlineAnchors } from "./anchors.js";
import { linksIn } from "./links.js";
import { blockMacrosIn } from "./raw-lines.js";
import { sectionId } from "./section-ids.js";

const ATTRIBUTES = /^\[[^\]]*\]$/u;
const HEADING = /^(={1,6})\s+(\S.*?)\s*$/u;
const MARKER = /^\s*\/\/\s*arc42:not-yet-written\s*$/u;
const DESCRIPTION = /^([^\s:|[][^:|]*?)::(?:\s+(.*))?$/u;
const BLOCK_ATTRIBUTES = /^\s*\[(?!\[)([^\]]*)\]\s*$/u;
const CODE_SPAN = /`[^`]*`/gu;
/** An attribute reference, `{name}`: group 1 is the name. */
const ATTRIBUTE_REFERENCE = /\{([\p{L}\p{N}_][\p{L}\p{N}_-]*)\}/gu;
/**
 * The page markup a line of chat text must not hold (AC-CHAT-01): the `xref:` and `link:`
 * macros, cross references, inline anchors, attribute references, a block attribute line and
 * a table delimiter. A table row is markup only through what it holds.
 */
const PAGE_MARKUP = [
  /\bxref:[^\s[]*\[[^\]]*\]/gu,
  /\blink:[^\s[]*\[[^\]]*\]/gu,
  /<<[^<>]+>>/gu,
  /\[\[[^[\]]+\]\]/gu,
  ATTRIBUTE_REFERENCE,
  /^\s*\[(?!\[)[^\]]*\]\s*$/gu,
  /^\s*\|===\s*$/gu,
];

/** A list item of any level, ordered or not: group 1 is its text. */
const LIST_ITEM = /^\s*(?:\*+|\.+|-|\d+\.)\s+(.*)$/u;
/** A block title, `.Title`: group 1 is the title. */
const BLOCK_TITLE = /^\.([^.\s].*)$/u;
/** A preprocessor line: a conditional or its end. */
const PREPROCESSOR = /^\s*(?:ifdef|ifndef|ifeval|endif)::/u;

function proseLine(text: string): { text: string; opens: boolean } {
  if (PREPROCESSOR.test(text)) return { text: "", opens: true };
  const opened = LIST_ITEM.exec(text) ?? BLOCK_TITLE.exec(text.trim());
  return opened === null ? { text, opens: false } : { text: opened[1] ?? "", opens: true };
}

function isContent(text: string): boolean {
  const stripped = text.trim();
  return (
    stripped !== "" &&
    !stripped.startsWith("//") &&
    !isBlockAnchorLine(stripped) &&
    !ATTRIBUTES.test(stripped) &&
    !HEADING.test(text)
  );
}

function fieldName(text: string): Omit<FieldName, "line"> | null {
  const stripped = text.trim();
  if (stripped.startsWith("|")) return null;
  const match = DESCRIPTION.exec(stripped);
  if (match === null) return leadingLabel(stripped);
  return { name: (match[1] ?? "").trim(), value: match[2]?.trim() ?? "" };
}

/** The roles of a block attribute line and of the role wrappers on a line (ADR 0025). */
function presentationMarks(text: string, line: number): PresentationMark[] {
  if (text.trim().startsWith("//")) return [];
  const block = BLOCK_ATTRIBUTES.exec(text);
  const roles = block === null ? [] : rolesOf(block[1] ?? "");
  for (const chip of chipsIn(text.replace(CODE_SPAN, ""))) roles.push(...chip.roles);
  return roles.length === 0 ? [] : [{ line, roles }];
}

export const asciidoc: Format = {
  name: "asciidoc",
  suffixes: [".adoc"],
  // Asciidoctor.js takes a while to load, and a Markdown page needs none.
  read: async (text) => (await import("./reader.js")).readAsciidoc(text),
  comment: (text) => `// ${text}`,
  diagramBlock: (kind, id, lines) => [`[${kind},${id}]`, "----", ...lines, "----"],
  include: (target) => `include::${target}[]`,
  link: (target, text) => `xref:${target}[${text}]`,
  styleCarrier: "include",
  blockMacros: blockMacrosIn,
  presentationRoles: true,
  sectionId,
  lines: {
    isMarker: (text) => MARKER.test(text),
    isContent,
    fieldName,
    withoutAnchors: withoutInlineAnchors,
    anchors: anchorsIn,
    links: linksIn,
    presentationMarks,
    proseLine,
    withAttributes: (text, value) =>
      text.replace(ATTRIBUTE_REFERENCE, (_reference, name: string) => value(name) ?? name),
    markup: (text) => markupIn(text, CODE_SPAN, PAGE_MARKUP),
  },
};
