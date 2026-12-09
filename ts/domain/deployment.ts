/**
 * Chapter 7 of a unit as the CR-VIEW rules read it: the node rows of its node tables, one
 * table per environment, each with the entries of its *Runs* cell (documentation-structure.md
 * section 12, chapter 7 deployment node).
 *
 * A **node row** is a row of a table whose header holds the Node and Runs Labels; its key
 * comes from the row's first `node-` anchor. A *Runs* cell lists its entries separated by
 * commas, each a link or plain text; a cell that holds an Open point lists none.
 */
import { linkTarget, plainText, replaceLinks } from "../document/index.js";
import type { DocumentationUnit } from "../workspace/index.js";
import { readableChapter } from "./chapters.js";
import { BLOCK_ANCHOR } from "./entry-anchors.js";
import { formTables, NODE_TABLE } from "./forms.js";
import { perUnit } from "./memo.js";
import { holdsOpenPoint } from "./gaps.js";
import { stripMarkup } from "./readers.js";

const NODE_ANCHOR = /^node-(.+)$/u;

/** One entry of a *Runs* cell. */
export interface RunsEntry {
  /** The entry as read: a link's text, or the plain text. */
  readonly text: string;
  /** The anchor a link points at (`bb-ordering`); null for an entry that is no link. */
  readonly anchor: string | null;
  /** Whether the link names a block of the unit: a `bb-` anchor, fixed or alias, that exists. */
  readonly namesBlock: boolean;
}

/** A node row of chapter 7. */
export interface DeploymentNode {
  /** The key of its first `node-` anchor; null when the row has none. */
  readonly key: string | null;
  readonly line: number;
  readonly runs: readonly RunsEntry[];
}

/** Chapter 7 of a unit. */
export interface DeploymentView {
  /** The page holding chapter 7, relative to the unit folder. */
  readonly file: string;
  /** The node rows of every environment, in page order. */
  readonly nodes: readonly DeploymentNode[];
}

/** The entries of a *Runs* cell; none when it holds an Open point. */
function runsEntries(
  unit: DocumentationUnit,
  written: string,
  anchors: ReadonlySet<string>,
): RunsEntry[] {
  if (holdsOpenPoint(unit, written)) return [];
  const entries: RunsEntry[] = [];
  const rest = replaceLinks(written, ({ target, label, form }) => {
    const anchor = linkTarget(target, form).anchor ?? "";
    entries.push({
      text: stripMarkup(label === "" ? target : label),
      anchor,
      namesBlock: BLOCK_ANCHOR.test(anchor) && anchors.has(anchor),
    });
    return ",";
  });
  for (const part of rest.split(",")) {
    const text = stripMarkup(plainText(part));
    if (text !== "") entries.push({ text, anchor: null, namesBlock: false });
  }
  return entries;
}

/** Chapter 7 of the unit, written and in plugin form; null otherwise. */
export const deployment = perUnit((unit: DocumentationUnit): DeploymentView | null => {
  const located = readableChapter(unit, "7");
  if (located === null) return null;
  const { page, section } = located;
  const anchors = new Set(
    [...unit.pages.values()].flatMap((each) => each.anchors.map(({ id }) => id)),
  );
  // A node row needs only Node and Runs (see above), not every column of `NODE_TABLE`.
  const tables = formTables(
    page,
    section,
    { ...NODE_TABLE, required: ["node", "runs"] },
    unit.labels,
  );
  const nodes = tables.flatMap(({ rows }) =>
    rows.map((row): DeploymentNode => {
      const line = row.line;
      const id = page.anchors.find(
        (anchor) => anchor.line === line && NODE_ANCHOR.test(anchor.id),
      )?.id;
      return {
        key: id === undefined ? null : (NODE_ANCHOR.exec(id)?.[1] ?? null),
        line,
        runs: runsEntries(unit, row.cell("runs"), anchors),
      };
    }),
  );
  return { file: located.pageName, nodes };
});
