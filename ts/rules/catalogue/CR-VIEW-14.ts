/**
 * CR-VIEW-14 Interface row is complete (ADR 0023). A chapter 3 interface table without the
 * column Started by, or a level-1 *Interfaces* table with From and To, is in the former form:
 * one finding at its header and nothing per row. In the present form, one finding per row that
 * names everything the row lacks. A cell with an Open point is complete, and without exactly
 * one subject in the context diagram Started by is only checked for being empty.
 */
import {
  buildingBlocks,
  chapter,
  context,
  ownKey,
  type BlockInterfaceRow,
  type Context,
  type InterfaceRow,
} from "../../domain/index.js";
import { defineRule } from "../rule.js";

/** What a cell holds when there is nothing. */
const NOTHING = "—";

/** What the rows of chapter 3 are compared with. */
interface Around {
  /** The system's name; null without exactly one subject. */
  readonly system: string | null;
  /** The keys of the partners drawn with the class `external`. */
  readonly externals: ReadonlySet<string>;
  readonly rows: readonly InterfaceRow[];
}

function partnerProblems({ partner, partnerName, apart }: InterfaceRow): string[] {
  const problems: string[] = [];
  if (partner.key === null && !partner.openPoint)
    problems.push("Partner holds neither an anchor nor a link of a partner");
  if (partnerName !== null && partner.text !== partnerName)
    problems.push(
      `Partner links ${partner.anchor} as "${partner.text}", but the partner is named "${partnerName}"`,
    );
  if (apart) problems.push("the row stands apart from the partner's other rows");
  return problems;
}

function interfaceProblems(row: InterfaceRow, { externals, rows }: Around): string[] {
  const { text, key } = row.interface;
  if (key !== null) return [];
  if (text === "") return ["Interface is empty"];
  if (text !== NOTHING) return [];
  if (rows.some((other) => other.interface.key !== null))
    return ["Interface is —, but another row has a named interface"];
  return externals.has(row.partner.key ?? "")
    ? ["Interface is —, but the partner is an external system"]
    : [];
}

function starterProblems({ startedBy, partner }: InterfaceRow, { system }: Around): string[] {
  const { text, openPoint } = startedBy;
  if (openPoint) return [];
  if (text === "") return ["Started by is empty"];
  // A home link without a text leaves the partner's name unknown.
  const unknown = system === null || (partner.text === "" && partner.key !== null);
  return unknown || text === partner.text || text === system
    ? []
    : [
        `Started by "${text}" names neither the partner "${partner.text}" nor the system "${system}"`,
      ];
}

function dataProblems({ interface: { by }, input, output }: InterfaceRow): string[] {
  const fields = [
    { name: "Input", ...input },
    { name: "Output", ...output },
  ].filter(({ openPoint }) => !openPoint);
  if (by === "home-link")
    return fields
      .filter(({ text }) => text !== "")
      .map(
        ({ name }) =>
          `${name} is written here, but the data has its home in the System documentation`,
      );
  if (input.text === NOTHING && output.text === NOTHING) return ["Input and Output are both —"];
  return fields.filter(({ text }) => text === "").map(({ name }) => `${name} is empty`);
}

const linksNone = (name: string): string => `${name} links no building block of the unit`;

function blockProblems({ startedBy, with: other }: BlockInterfaceRow): string[] {
  const problems: string[] = [];
  if (!startedBy.openPoint && startedBy.key === null)
    problems.push(startedBy.text === "" ? "Started by is empty" : linksNone("Started by"));
  if (!other.openPoint && other.key === null) problems.push(linksNone("With"));
  return problems;
}

/** What is wrong at a line of a table. */
interface Problem {
  readonly line: number;
  readonly message: string;
}

/** The problem of a row that lacks something; none for a complete row. */
function incomplete(line: number, name: string, problems: readonly string[]): Problem[] {
  return problems.length === 0
    ? []
    : [{ line, message: `row "${name}" is not complete: ${problems.join("; ")}` }];
}

/** The incomplete rows of chapter 3's tables in the present form. */
function contextProblems({ interfaces, subject, diagram }: Context): Problem[] {
  const externals = new Set(
    (diagram?.board.shapes ?? [])
      .filter(({ classes }) => classes.includes("external"))
      .map(({ key }) => ownKey(key)),
  );
  const rows = interfaces.rows.filter(({ former }) => !former);
  const around = { system: subject?.label ?? null, externals, rows };
  return rows.flatMap((row) =>
    incomplete(row.line, (row.interface.key === null ? row.partner : row.interface).text, [
      ...partnerProblems(row),
      ...interfaceProblems(row, around),
      ...starterProblems(row, around),
      ...dataProblems(row),
    ]),
  );
}

export default defineRule({
  id: "CR-VIEW-14",
  severity: "warning",
  title: "Interface row is complete",
  owner: "arc42-views",
  check({ unit, finding }) {
    const label = (key: string): string => `"${unit.labels.text(key)}"`;
    const reported = (
      file: string,
      formerHeaders: readonly number[],
      former: string,
      rows: readonly Problem[],
    ) =>
      [...formerHeaders.map((line) => ({ line, message: former })), ...rows].map(
        ({ line, message }) => finding(message, { file, line }),
      );
    const outside = chapter(unit, "3").availability === "readable" ? context(unit) : null;
    const inside = buildingBlocks(unit);
    return [
      ...(outside === null
        ? []
        : reported(
            outside.file,
            outside.interfaces.formerHeaders,
            `the interface table is in the former form, without the column ${label("context.started-by")}`,
            contextProblems(outside),
          )),
      ...(inside === null
        ? []
        : reported(
            inside.file,
            inside.interfaces.formerHeaders,
            `the Interfaces table is in the former form, with the columns ${label("interfaces.from")} and ${label("interfaces.to")} instead of ${label("interfaces.started-by")} and ${label("interfaces.with")}`,
            inside.interfaces.rows
              .filter(({ former }) => !former)
              .flatMap((row) => incomplete(row.line, row.interface.text, blockProblems(row))),
          )),
    ];
  },
});
