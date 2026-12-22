/**
 * CR-VIEW-03 Level 1 shows the interfaces of chapter 3 (ADR 0023): the level-1 diagram against
 * the interface table, not against the context diagram. Each row with a named interface is a
 * port on the one boundary, joined to the shapes inside that handle it, in the direction of the
 * starter; one finding per row, for the first condition that fails, then what the diagram shows
 * beyond the rows. A partner of a row without a named interface is compared by its edges to the
 * level-1 blocks, while the diagram shows it. A table in the former form decides nothing.
 */
import {
  anchorOf,
  arrowsOf,
  buildingBlocks,
  context,
  edgeName,
  ENTRY,
  ownKey,
  type Context,
  type InterfacePort,
  type InterfaceRow,
  type Join,
} from "../../domain/index.js";
import { defineRule, type Finding, type RuleContext } from "../rule.js";

type Inside = NonNullable<ReturnType<typeof buildingBlocks>>;
type Drawn = NonNullable<Inside["levelOneDiagram"]>;
type Boundary = NonNullable<Inside["boundary"]>;

/** Whether a port shows the interface of a row. */
function showsRow({ interfaceKey }: InterfacePort, { interface: { key } }: InterfaceRow): boolean {
  return key !== null && key === interfaceKey;
}

/** The edges between a port of the boundary and the shapes inside it. */
function inwardJoins({ joins }: InterfacePort, boundary: Boundary): Join[] {
  return joins.filter(({ inside, other }) => inside && other !== boundary.key);
}

/** The first condition a row with a named interface fails; null when level 1 shows it. */
function namedRowProblem(
  row: InterfaceRow,
  boundary: Boundary,
  outside: ReadonlySet<string>,
): string | null {
  const { interface: named, partner } = row;
  const name = named.text === "" ? named.key : named.text;
  const port = boundary.ports.find((each) => showsRow(each, row));
  if (port === undefined) {
    const drawn =
      partner.key !== null && outside.has(partner.key)
        ? `, but draws its partner "${partner.key}" outside it`
        : "";
    return `interface "${name}" has no port: the level-1 diagram shows no "${anchorOf(ENTRY.interface, named.key ?? "")}" on "${boundary.name}"${drawn}`;
  }
  // A link without a text of its own names nothing to compare.
  if (named.text !== "" && port.name !== named.text)
    return `port "${port.key}" is labelled "${port.name}", but the interface is named "${named.text}"`;
  return inwardJoins(port, boundary).length > 0
    ? null
    : `port "${port.key}" of the level-1 diagram has no edge to a shape inside "${boundary.name}": no block handles "${name}"`;
}

/** The rows with a named interface against the ports of the boundary. */
function portFindings(
  { file, interfaces: { formerHeaders } }: Context,
  rows: readonly InterfaceRow[],
  { board, diagram }: Drawn,
  boundary: Boundary,
  finding: RuleContext["finding"],
): Finding[] {
  const named = rows.filter(({ interface: { key } }) => key !== null);
  if (named.length === 0) return [];
  const { key: system, name: systemName, ports } = boundary;
  const outside = board.shapes.filter(({ key }) => key !== system && !key.startsWith(`${system}.`));
  const outsideKeys = new Set(outside.map(({ key }) => ownKey(key)));
  const atRows = named.flatMap((row) => {
    const problem = namedRowProblem(row, boundary, outsideKeys);
    return problem === null ? [] : [finding(problem, { file, line: row.line })];
  });
  const atEdges = ports.flatMap((port) =>
    inwardJoins(port, boundary).flatMap(({ edge, leaves, enters }) => {
      const against = named.find(
        (row) =>
          showsRow(port, row) &&
          ((row.starter === "system" && leaves) || (row.starter === "partner" && enters)),
      );
      if (against === undefined) return [];
      const {
        interface: { text },
        starter,
      } = against;
      return [
        finding(
          `edge "${edgeName(edge)}" runs against the starter: "${text === "" ? port.key : text}" is started by the ${starter}`,
          diagram.source.at(edge.line),
        ),
      ];
    }),
  );
  // A table in the former form may hold the row that explains a port or a partner.
  if (formerHeaders.length > 0) return [...atRows, ...atEdges];
  const hasPort = (row: InterfaceRow): boolean => ports.some((port) => showsRow(port, row));
  const atPorts = ports
    .filter((port) => named.every(hasPort) && !named.some((row) => showsRow(port, row)))
    .map(({ key, line }) =>
      finding(
        `port "${key}" shows no interface: no row of the interface table has its key`,
        diagram.source.at(line),
      ),
    );
  const atShapes = outside.flatMap(({ key, line }) => {
    const ofPartner = rows.filter(({ partner }) => partner.key === ownKey(key));
    return ofPartner.length > 0 && ofPartner.every(hasPort)
      ? [
          finding(
            `"${ownKey(key)}" is drawn at level 1, but every interface with it has its port on "${systemName}"`,
            diagram.source.at(line),
          ),
        ]
      : [];
  });
  return [...atRows, ...atEdges, ...atPorts, ...atShapes];
}

/** The rows without a named interface against the edges between their partners and the level-1 blocks. */
function partnerFindings(
  { file, interfaces: { formerHeaders } }: Context,
  rows: readonly InterfaceRow[],
  { board, diagram }: Drawn,
  levelOneBlockAt: Inside["levelOneBlockAt"],
  finding: RuleContext["finding"],
): Finding[] {
  const shown = new Set(board.shapes.map(({ key }) => ownKey(key)));
  const unnamed = rows.filter(({ interface: { key } }) => key === null);
  /** Each arrow between a partner and a level-1 block, by the side it runs from. */
  const arrows = arrowsOf(board, (path) => path).flatMap(({ from, to, line }) => {
    const [fromBlock, toBlock] = [levelOneBlockAt(from), levelOneBlockAt(to)];
    if (fromBlock !== null && toBlock === null)
      return [{ side: "system", partner: ownKey(to), from: fromBlock, to: ownKey(to), line }];
    if (fromBlock === null && toBlock !== null)
      return [{ side: "partner", partner: ownKey(from), from: ownKey(from), to: toBlock, line }];
    return [];
  });
  const atRows = unnamed.flatMap(({ partner: { key }, starter, line }) => {
    if (key === null || starter === null || !shown.has(key)) return [];
    if (arrows.some(({ side, partner }) => side === starter && partner === key)) return [];
    const missing =
      starter === "system"
        ? `from a level-1 block to "${key}"`
        : `from "${key}" to a level-1 block`;
    return [
      finding(
        `the ${starter} starts the interaction, but the level-1 diagram has no edge ${missing}`,
        { file, line },
      ),
    ];
  });
  if (formerHeaders.length > 0) return atRows;
  const atEdges = arrows.flatMap(({ side, partner, from, to, line }) => {
    const starters = unnamed.flatMap((row) => (row.partner.key === partner ? [row.starter] : []));
    // A row whose starter is not decided may be the one that explains the edge.
    if (starters.length === 0 || starters.some((each) => each === null || each === side)) return [];
    return [
      finding(
        `the level-1 diagram has an edge from "${from}" to "${to}", but no row of "${partner}" without a named interface is started by the ${side}`,
        diagram.source.at(line),
      ),
    ];
  });
  return [...atRows, ...atEdges];
}

export default defineRule({
  id: "CR-VIEW-03",
  severity: "warning",
  title: "Level 1 shows the interfaces of chapter 3",
  owner: "arc42-views",
  skipsOn: ["3", "5"],
  check({ unit, finding }) {
    const outside = context(unit);
    const inside = buildingBlocks(unit);
    if (outside === null || !inside?.levelOneDiagram) return [];
    const { levelOneDiagram: drawn, boundary, levelOneBlockAt } = inside;
    const rows = outside.interfaces.rows.filter(({ former }) => !former);
    return [
      ...(boundary === null ? [] : portFindings(outside, rows, drawn, boundary, finding)),
      ...partnerFindings(outside, rows, drawn, levelOneBlockAt, finding),
    ];
  },
});
