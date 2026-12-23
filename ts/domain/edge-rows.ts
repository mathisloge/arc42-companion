/**
 * The table rows of a unit that write out a diagram's edges by design, so their cells say what
 * the diagram says and are no restatement of it (CR-BP-06): a row of the chapter 3
 * interface table (one edge of the context diagram each, documentation-structure.md, Chapter 3
 * interface), a row of the 3.2 `Interface | Channel` table (its Channel is
 * what the technical context edges carry), a row of a chapter 5 *Interfaces* table (its Started by
 * and With are block keys, its Data what the edge between them carries) and a row of a chapter 7
 * node table (its Node and Runs cells name the shapes the deployment edges join).
 */
import { blocksIn } from "../document/index.js";
import type { DocumentationUnit } from "../workspace/index.js";
import { buildingBlocks } from "./building-blocks.js";
import { deployment } from "./deployment.js";
import { perUnit } from "./memo.js";
import { context } from "./views.js";

/** Per page of the unit, the lines of its rows that write out diagram edges. */
export const edgeRows = perUnit(
  (unit: DocumentationUnit): ReadonlyMap<string, ReadonlySet<number>> => {
    const rows = new Map<string, Set<number>>();
    /** Add the rows of a page that start at `starts`, each with every line it spans. */
    const add = (name: string, starts: readonly number[]): void => {
      const page = unit.page(name);
      const lines = (page === null ? [] : blocksIn(page.outline))
        .filter(({ kind, start }) => kind === "row" && starts.includes(start))
        .flatMap(({ start, end }) =>
          Array.from({ length: end - start + 1 }, (_, index) => start + index),
        );
      rows.set(name, new Set([...(rows.get(name) ?? []), ...lines]));
    };
    // The 3.2 table can stand in a chapter 3 without its interface table, which is not in plugin form.
    const chapter3 = context.asWritten(unit);
    if (chapter3 !== null)
      add(chapter3.file, [
        ...chapter3.interfaces.rows.map(({ line }) => line),
        ...(chapter3.technical?.rows ?? []).map(({ line }) => line),
      ]);
    const blocks = buildingBlocks(unit);
    if (blocks !== null) add(blocks.file, blocks.interfaceLines);
    const nodes = deployment(unit);
    if (nodes !== null)
      add(
        nodes.file,
        nodes.nodes.map(({ line }) => line),
      );
    return rows;
  },
);
