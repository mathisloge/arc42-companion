/** A diagram's D2 body as statements, with lines counted in its source file (`DiagramSource`). */
import type { Diagram } from "./extract.js";
import { isEdge, parse, unquote, walk, type Statement } from "./syntax.js";

const LIST_SEPARATORS = /[;,\n]/u;
/** Keys that are not elements: attributes, and maps that hold no element of the board. */
export const ATTRIBUTES = new Set(
  (
    "label shape layout icon constraint near tooltip link style width height top left direction " +
    "grid-rows grid-columns grid-gap vertical-gap horizontal-gap class classes vars " +
    "source-arrowhead target-arrowhead annotation layers scenarios steps"
  ).split(" "),
);
const NOT_BOARD = new Set(
  "style classes vars layers scenarios steps source-arrowhead target-arrowhead".split(" "),
);

/** Lines as D2 source text, one newline after each line. */
export function sourceText(lines: readonly string[]): string {
  return lines.map((line) => `${line}\n`).join("");
}

/** The D2 source of a diagram, one newline after each line. */
export function sourceOf(diagram: Diagram): string {
  return sourceText(diagram.body.map((line) => line.text));
}

/** Read the diagram's body; each statement's `line` is its line in the source file. */
export function statementsOf(diagram: Diagram): Statement[] {
  return parse(sourceOf(diagram), (line) => diagram.body[line - 1]?.number ?? line);
}

/** Split a value that may be an array (`[a; b]`) into its items. */
export function values(raw: string): string[] {
  return raw
    .trim()
    .replace(/^[[\]]+|[[\]]+$/gu, "")
    .split(LIST_SEPARATORS)
    .map((item) => item.trim())
    .filter((item) => item !== "")
    .map(unquote);
}

/** Every use of a class as (source line, class name); definitions are no use. */
export function classUses(statements: readonly Statement[]): { line: number; name: string }[] {
  const found: { line: number; name: string }[] = [];
  for (const [path, statement] of walk(statements)) {
    if (path[0] === "classes" || path.at(-1) !== "class" || statement.value === null) continue;
    found.push(...values(statement.value).map((name) => ({ line: statement.line, name })));
  }
  return found;
}

/**
 * Every use of a class of `style` that the text does not define in its own `classes`: what
 * makes a Markdown fence or an adopted D2 file need its copied style block (CR-STY-09).
 */
export function borrowedClasses(
  statements: readonly Statement[],
  style: { readonly classes: ReadonlyMap<string, number> },
): { line: number; name: string }[] {
  const own = new Set<string>();
  for (const [path] of walk(statements)) {
    if (path[0] === "classes" && path[1] !== undefined) own.add(path[1]);
  }
  return classUses(statements).filter(({ name }) => style.classes.has(name) && !own.has(name));
}

/** Every element with a label as (source line, key, label). */
export function labelsOf(
  statements: readonly Statement[],
  parent: string | null = null,
): { line: number; key: string; label: string }[] {
  const found: { line: number; key: string; label: string }[] = [];
  for (const statement of statements) {
    const segments = statement.segments;
    if (isEdge(statement.key) || segments.some((segment) => NOT_BOARD.has(segment))) continue;
    const last = segments.at(-1) ?? "";
    if (last === "label") {
      const element = segments.length > 1 ? segments.at(-2) : parent;
      if (element !== undefined && element !== null && element !== "" && statement.value) {
        found.push({ line: statement.line, key: element, label: statement.value });
      }
    } else if (!ATTRIBUTES.has(last)) {
      if (statement.value) found.push({ line: statement.line, key: last, label: statement.value });
      if (statement.children !== null && statement.children.length > 0) {
        found.push(...labelsOf(statement.children, last));
      }
    }
  }
  return found;
}

/** One attribute set on an element of the board (`payment.style.fill: red`). */
export interface Setting {
  readonly line: number;
  /** The element's key path (`payment`, `a -> b`); empty for the board itself. */
  readonly element: string;
  /** The attribute's path from its first attribute key (`style.fill`, `label.near`). */
  readonly key: string;
  readonly value: string;
  /** Whether the element sits on a `layout: sequence` board, in either spelling. */
  readonly inSequence: boolean;
}

/** Every attribute set with a value on an element, outside `classes` and `vars`. */
export function settingsOf(statements: readonly Statement[]): Setting[] {
  const found: Omit<Setting, "inSequence">[] = [];
  for (const [path, { line, value }] of walk(statements)) {
    if (path[0] === "classes" || path[0] === "vars" || value === null) continue;
    const attribute = path.findIndex((segment) => ATTRIBUTES.has(segment));
    if (attribute === -1) continue;
    const element = path.slice(0, attribute).join(".");
    found.push({ line, element, key: path.slice(attribute).join("."), value });
  }
  const boards = found
    .filter(
      ({ key, value }) =>
        (key === "layout" && value === "sequence") ||
        (key === "shape" && value === "sequence-diagram"),
    )
    .map(({ element }) => element);
  return found.map((setting) => ({
    ...setting,
    inSequence: boards.some((board) => board === "" || setting.element.startsWith(`${board}.`)),
  }));
}

/** The source D2 reads: the style's text, then the source; and the style's line count. */
export function expandStyle(
  source: string,
  style: string | null,
): { text: string; styleLines: number } {
  let head = "";
  if (style !== null && style !== "") head = style.endsWith("\n") ? style : `${style}\n`;
  return { text: head + source, styleLines: head === "" ? 0 : head.split("\n").length - 1 };
}

/** Whether the body includes files other than the style file; D2 cannot expand a page's include. */
export function hasOtherIncludes(diagram: Diagram): boolean {
  return diagram.includes.some(({ line }) => line !== diagram.styleInclude?.number);
}

/** Map a line of the expanded source to the diagram's source; a style line to its first line. */
export function pageLine(
  diagram: Diagram,
  expandedLine: number | null,
  styleLines: number,
): number {
  if (expandedLine === null || expandedLine <= styleLines) return diagram.source.line;
  return diagram.body[expandedLine - styleLines - 1]?.number ?? diagram.source.end;
}
