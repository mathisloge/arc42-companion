/**
 * The Change summary of one page as the grouped model of ADR 0027 (tool-package.md, *The
 * Change summary*): what changed between two versions of a page, by Entry, nested as the
 * page's headings nest. Each concept compares the two versions on its own (`readPages`) and
 * gives its complete items; `changesOf` combines and sorts them:
 *
 * - `sections.ts`: the sections added, removed and moved. A removed section says all it held,
 *   so the others leave that out (`isGone`);
 * - `entries.ts`: the Entries, with a restructure's (`restructure.ts`). An Entry is one on both
 *   sides when the two share an anchor (a table row without one by its first cell);
 * - `section-text.ts`: the text outside every Entry, the template text removed with it, and the
 *   old text no Entry took, which is unchanged there or else removed or reworded;
 * - `diagrams.ts`: the diagrams, paired as `diagrams` names them.
 *
 * Every name and value is its text without markup, and a line with no prose its facts
 * (`Fact`), never words. The model (`model.ts`) says what changed, never how: `commands` words
 * it (the said model) and lays it out.
 */
import type { PageAt } from "../text.js";
import { diagramChanges } from "./diagrams.js";
import { entryChanges } from "./entries.js";
import {
  byOrder,
  type Counts,
  type DiagramSides,
  type FileSummary,
  type Item,
  type Reworded,
} from "./model.js";
import { readPages } from "./pages.js";
import { sectionTextChanges } from "./section-text.js";
import { sectionChanges } from "./sections.js";

export { diagramSides } from "./diagrams.js";
export type * from "./model.js";

/**
 * The Change summary of a page from `before` to `after`, two versions of one file. A chapter
 * not in plugin form on the new side is read line by line on both sides; one not in plugin
 * form only on the old side is a restructure. A diagram drawn from an adopted D2 file in
 * `reviewedElsewhere` (absolute paths: files the write adds or removes, reviewed as their
 * own items) is left out.
 */
export function changesOf(
  beforeAt: PageAt,
  afterAt: PageAt,
  { reviewedElsewhere = new Set() }: { reviewedElsewhere?: ReadonlySet<string> } = {},
): FileSummary {
  const pages = readPages(beforeAt, afterAt);
  const sections = sectionChanges(pages);
  const entries = entryChanges(pages, sections.removed);
  const text = sectionTextChanges(pages, sections.removed, entries.unfound);
  const diagrams = diagramChanges(pages, sections.removed, reviewedElsewhere);
  // Items on one line that rank the same keep this order.
  const items = [...entries.items, ...sections.items, ...text.items, ...diagrams];
  return summaryOf(items.toSorted(byOrder), text.reworded, (line) => pages.onOld(line).order);
}

/**
 * The Change summary of a file that is no page, named `name`, from its text `before` to its
 * text `after` (null where it was not there or is gone): one item, whether it was added,
 * removed or changed; none when the texts are equal.
 */
export function fileChangesOf(
  name: string,
  before: string | null,
  after: string | null,
): FileSummary {
  if (before === after) return summaryOf([]);
  const change = before === null ? "added" : after === null ? "removed" : "changed";
  const old = change === "removed";
  return summaryOf([{ kind: "file", change, name, line: 1, old, order: 1 }]);
}

/**
 * The Change summary of an adopted D2 file (one a `d2::` macro names), from its text `before`
 * to its text `after`: one diagram item keyed `key`, as its owning page's macro names it, with
 * its `sides`, at the file's line 1; none when the texts are equal.
 */
export function adoptedChangesOf(
  key: string,
  texts: { readonly before: string | null; readonly after: string | null },
  sides: DiagramSides,
): FileSummary {
  if (texts.before === texts.after) return summaryOf([]);
  const placed = { line: 1, old: sides.change === "removed", order: 1 };
  return summaryOf([{ kind: "diagram", ...placed, key, ...sides }]);
}

/** A summary from its sorted items and its old texts found nowhere; `at` lands an old line. */
function summaryOf(
  items: readonly Item[],
  reworded: readonly Reworded[] = [],
  at: (line: number) => number = (line) => line,
): FileSummary {
  const [item] = items;
  const [text] = reworded;
  const ofText = text === undefined ? null : at(text.line);
  const firstLine = item === undefined ? ofText : item.old ? item.order : item.line;
  return { items, reworded, counts: countsOf(items, reworded.length), firstLine };
}

/** The counts of a file's items and of its old units found nowhere. */
function countsOf(items: readonly Item[], reworded: number): Counts {
  const all: Item[] = [];
  const visit = (item: Item): void => {
    all.push(item);
    if ("children" in item) item.children.forEach(visit);
  };
  items.forEach(visit);
  const count = (kind: Item["kind"]): number => all.filter((item) => item.kind === kind).length;
  return {
    added: count("added"),
    changed: count("changed"),
    renamed: count("renamed"),
    moved: count("moved"),
    removed: count("removed"),
    restructured: count("restructured"),
    reworded,
    sectionsAdded: count("section_added"),
    sectionsRemoved: count("section_removed"),
    sectionsMoved: count("section_moved"),
    diagramsChanged: count("diagram"),
    sectionTextChanged: count("section_text") > 0,
  };
}
