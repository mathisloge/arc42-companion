/**
 * The table rows of a unit that write out a diagram's edges by design, so their cells say what
 * the diagram says and are no restatement of it (CR-BP-06): a row of the chapter 3 partner
 * table (its Input and Output are what the context edges stand for, documentation-structure.md,
 * Chapter 3 communication partner), a row of the 3.2 `Partner | Channel` table (its Channel is
 * what the technical context edges carry), a row of a chapter 5 *Interfaces* table (its From
 * and To are block keys, its Data what the edge between them carries) and a row of a chapter 7
 * node table (its Node and Runs cells name the shapes the deployment edges join).
 */
import type { DocumentationUnit } from "../workspace/index.js";
import { buildingBlocks } from "./building-blocks.js";
import { deployment } from "./deployment.js";
import { perUnit } from "./memo.js";
import { context } from "./views.js";

/** Per page of the unit, the lines of its rows that write out diagram edges. */
export const edgeRows = perUnit(
  (unit: DocumentationUnit): ReadonlyMap<string, ReadonlySet<number>> => {
    const rows = new Map<string, Set<number>>();
    const add = (page: string, lines: Iterable<number>): void => {
      rows.set(page, new Set([...(rows.get(page) ?? []), ...lines]));
    };
    const partners = context(unit);
    if (partners !== null)
      add(partners.file, [
        ...partners.partners.map(({ line }) => line),
        ...(partners.technical?.rows ?? []).map(({ line }) => line),
      ]);
    const blocks = buildingBlocks(unit);
    if (blocks !== null) add(blocks.file, blocks.interfaceRows);
    const nodes = deployment(unit);
    if (nodes !== null)
      add(
        nodes.file,
        nodes.nodes.map(({ line }) => line),
      );
    return rows;
  },
);
