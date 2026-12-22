/**
 * CR-VIEW-03 Level 1 shows the interfaces of chapter 3 (ADR 0023): the level-1 diagram against
 * the interface table, not against the context diagram. Each row with a named interface is a
 * port on the one boundary, joined to the shapes inside that handle it, in the direction of the
 * starter; one finding per row, for the first condition that fails, then what the diagram shows
 * beyond the rows. A partner of a row without a named interface is compared by its edges to the
 * level-1 blocks, while the diagram shows it. A table in the former form decides nothing.
 */
import {
  arrowsOf,
  buildingBlocks,
  context,
  edgeName,
  matchPorts,
  ownKey,
  type Context,
  type Join,
  type NamedRow,
} from "../../domain/index.js";
import { defineRule, type Finding, type RuleContext } from "../rule.js";

type Inside = NonNullable<ReturnType<typeof buildingBlocks>>;
type Drawn = NonNullable<Inside["levelOneDiagram"]>;
type Boundary = NonNullable<Inside["boundary"]>;

/** The edges between a port of the boundary and the shapes inside it. */
function inwardJoins({ joins }: Boundary["ports"][number], boundary: Boundary): Join[] {
  return joins.filter(({ inside, other }) => inside && other !== boundary.key);
}

/** The first condition a row with a named interface fails; null when level 1 shows it. */
function namedRowProblem(
  { row: { interface: named, partner }, portKey, port, mislabelled }: NamedRow,
  boundary: Boundary,
  outside: ReadonlySet<string>,
): string | null {
  const { shownName } = named;
  if (port === null) {
    const drawn =
      partner.key !== null && outside.has(partner.key)
        ? `, but draws its partner "${partner.key}" outside it`
        : "";
    return `interface "${shownName}" has no port: the level-1 diagram shows no "${portKey}" on "${boundary.ownKey}"${drawn}`;
  }
  if (mislabelled)
    return `port "${portKey}" is labelled "${port.label}", but the interface is named "${named.text}"`;
  return inwardJoins(port, boundary).length > 0
    ? null
    : `port "${portKey}" of the level-1 diagram has no edge to a shape inside "${boundary.ownKey}": no block handles "${shownName}"`;
}

/** The rows with a named interface against the ports of the boundary. */
function portFindings(
  { file, interfaces: { present: rows, formerHeaders } }: Context,
  { board, diagram }: Drawn,
  boundary: Boundary,
  finding: RuleContext["finding"],
): Finding[] {
  const { named, rowsAt, allShown, unexplained } = matchPorts(boundary, rows);
  if (named.length === 0) return [];
  const { key: system, ports } = boundary;
  const outside = board.shapes.filter(({ key }) => key !== system && !key.startsWith(`${system}.`));
  const outsideKeys = new Set(outside.map(({ key }) => ownKey(key)));
  const atRows = named.flatMap((one) => {
    const problem = namedRowProblem(one, boundary, outsideKeys);
    return problem === null ? [] : [finding(problem, { file, line: one.row.line })];
  });
  const atEdges = ports.flatMap((port) =>
    inwardJoins(port, boundary).flatMap(({ edge, leaves, enters }) => {
      const against = rowsAt(port).find(
        ({ starter }) => (starter === "system" && leaves) || (starter === "partner" && enters),
      );
      return against === undefined
        ? []
        : [
            finding(
              `edge "${edgeName(edge)}" runs against the starter: "${against.interface.shownName}" is started by the ${against.starter}`,
              diagram.source.at(edge.line),
            ),
          ];
    }),
  );
  // A table in the former form may hold the row that explains a port or a partner.
  if (formerHeaders.length > 0) return [...atRows, ...atEdges];
  const atPorts = unexplained.map(({ key, line }) =>
    finding(
      `port "${key}" shows no interface: no row of the interface table has its key`,
      diagram.source.at(line),
    ),
  );
  const atShapes = outside.flatMap(({ key, line }) => {
    const ofPartner = rows.filter(({ partner }) => partner.key === ownKey(key));
    return ofPartner.length > 0 && allShown(ofPartner)
      ? [
          finding(
            `"${ownKey(key)}" is drawn at level 1, but every interface with it has its port on "${boundary.ownKey}"`,
            diagram.source.at(line),
          ),
        ]
      : [];
  });
  return [...atRows, ...atEdges, ...atPorts, ...atShapes];
}

/** The rows without a named interface against the edges between their partners and the level-1 blocks. */
function partnerFindings(
  { file, interfaces: { present: rows, formerHeaders } }: Context,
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
    return [
      ...(boundary === null ? [] : portFindings(outside, drawn, boundary, finding)),
      ...partnerFindings(outside, drawn, levelOneBlockAt, finding),
    ];
  },
});
