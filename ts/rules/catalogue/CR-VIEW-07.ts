/**
 * CR-VIEW-07 Arrows agree with *Started by* (ADR 0023). Chapter 3: each row of the interface
 * table is one port on the subject of the context diagram, with one edge from the side that
 * starts; a row without a named interface is an edge between the partner and the subject. One
 * finding per row, for the first condition that fails, then what the diagram shows beyond the
 * rows. Chapter 5: each row of the level-1 *Interfaces* table has an edge from the block in
 * Started by to the block in With, and each port of a block has a row. Input and Output never
 * decide an arrow, and a table in the former form decides nothing.
 */
import {
  anchorOf,
  arrowsOf,
  buildingBlocks,
  chapter,
  context,
  edgeName,
  ENTRY,
  matchPorts,
  ownKey,
  type BlockInterfaceRow,
  type Context,
  type InterfaceRow,
  type Join,
  type NamedRow,
  type PortMatch,
} from "../../domain/index.js";
import { defineRule, type Finding, type RuleContext } from "../rule.js";

type Subject = NonNullable<Context["subject"]>;
type Side = NonNullable<InterfaceRow["starter"]>;

/** Whether an edge, seen from the subject, runs from that side; a two-way edge runs from both. */
function runsFrom(side: Side, { leaves, enters }: Join): boolean {
  return side === "system" ? leaves : enters;
}

/** The first condition a row with a named interface fails; null when its port and edge agree. */
function namedRowProblem(
  { row: { interface: named, partner, starter }, portKey, port, mislabelled }: NamedRow,
  system: string,
  shown: ReadonlySet<string>,
): string | null {
  const name = named.shownName;
  if (port === null)
    return `interface "${name}" has no port: the context diagram shows no "${portKey}" on "${system}"`;
  // CR-VIEW-01 compares a home link with its home.
  if (mislabelled && named.by !== "home-link")
    return `port "${portKey}" is labelled "${port.label}", but the interface is named "${named.text}"`;
  const joins = port.joins.filter(({ inside }) => !inside);
  const [join] = joins;
  if (partner.key !== null && shown.has(partner.key)) {
    const edges = joins.reduce((sum, { leaves, enters }) => sum + (leaves && enters ? 2 : 1), 0);
    if (edges !== 1)
      return `port "${portKey}" has ${edges} edges to shapes outside "${system}", but an interface is exactly one (a two-way edge counts as two)`;
    if (join !== undefined && ownKey(join.other) !== partner.key)
      return `port "${portKey}" has its edge to "${ownKey(join.other)}", but the partner of "${name}" is "${partner.key}"`;
  }
  // Without the partner's shape, several edges leave open which one is the interface's.
  if (starter === null || join === undefined || joins.length > 1) return null;
  if (!runsFrom(starter === "system" ? "partner" : "system", join)) return null;
  return `edge "${edgeName(join.edge)}" runs against the starter: "${name}" is started by the ${starter}`;
}

/** What is wrong with a row without a named interface: no plain edge runs from its starter. */
function unnamedRowProblem(
  { partner: { key }, starter }: InterfaceRow,
  { ownKey: system, joins }: Subject,
): string | null {
  if (key === null || starter === null) return null;
  const drawn = joins.some((join) => ownKey(join.other) === key && runsFrom(starter, join));
  if (drawn) return null;
  const [from, to] = starter === "system" ? [system, key] : [key, system];
  return `the ${starter} starts the interaction, but the context diagram has no edge from "${from}" to "${to}"`;
}

/** What is wrong with an edge between the subject itself and a partner with these rows. */
function plainEdgeProblem(
  join: Join,
  rows: readonly InterfaceRow[],
  allShown: PortMatch["allShown"],
): string | null {
  const edge = `edge "${edgeName(join.edge)}"`;
  const partner = ownKey(join.other);
  const unnamed = rows.filter(({ interface: { key } }) => key === null);
  if (rows.length === 0) return null;
  if (unnamed.length === 0)
    return allShown(rows)
      ? `${edge} is at no port, but every interface of "${partner}" has its port`
      : null;
  if (unnamed.some(({ starter }) => starter === null)) return null;
  const wrong = (["system", "partner"] as const).find(
    (side) => runsFrom(side, join) && unnamed.every(({ starter }) => starter !== side),
  );
  return wrong === undefined
    ? null
    : `${edge} runs from the ${wrong}, but no row of "${partner}" without a named interface is started by the ${wrong}`;
}

/** Chapter 3: the interface table against the context diagram. */
function contextFindings(
  { file, interfaces, diagram, subject }: Context,
  finding: RuleContext["finding"],
): Finding[] {
  if (diagram === null || subject === null) return [];
  const { present: rows, formerHeaders } = interfaces;
  const { named, allShown, unexplained } = matchPorts(subject, rows);
  const byRow = new Map(named.map((one) => [one.row, one]));
  const shown = new Set(diagram.board.shapes.map(({ key }) => ownKey(key)));
  const atRows = rows.flatMap((row) => {
    const one = byRow.get(row);
    const problem =
      one === undefined
        ? unnamedRowProblem(row, subject)
        : namedRowProblem(one, subject.ownKey, shown);
    return problem === null ? [] : [finding(problem, { file, line: row.line })];
  });
  // A table in the former form may hold the row that explains a port or an edge.
  if (formerHeaders.length > 0) return atRows;
  const atPorts = unexplained.map(({ key, line }) =>
    finding(
      `port "${key}" shows no interface: no row of the interface table has its key`,
      diagram.diagram.source.at(line),
    ),
  );
  const atEdges = subject.joins.flatMap((join) => {
    const ofPartner = rows.filter(({ partner: { key } }) => key === ownKey(join.other));
    const problem = plainEdgeProblem(join, ofPartner, allShown);
    return problem === null ? [] : [finding(problem, diagram.diagram.source.at(join.edge.line))];
  });
  return [...atRows, ...atPorts, ...atEdges];
}

/** Chapter 5: the level-1 *Interfaces* table against the level-1 diagram. */
function levelOneFindings(
  {
    file,
    blocks,
    levelOneDiagram,
    levelOneBlockAt,
    interfaces,
  }: NonNullable<ReturnType<typeof buildingBlocks>>,
  finding: RuleContext["finding"],
): Finding[] {
  if (levelOneDiagram === null) return [];
  const { board, diagram } = levelOneDiagram;
  const { present: rows } = interfaces;
  const levelOne = new Set(blocks.flatMap((block) => (block.levelOne ? [block.key] : [])));
  const arrows = arrowsOf(board, (path) => levelOneBlockAt(path) ?? "");
  const withoutArrow = ({ startedBy, with: other }: BlockInterfaceRow): boolean =>
    startedBy.key !== null &&
    other.key !== null &&
    startedBy.key !== other.key &&
    levelOne.has(startedBy.key) &&
    levelOne.has(other.key) &&
    !arrows.some(({ from, to }) => from === startedBy.key && to === other.key);
  const atRows = rows
    .filter(withoutArrow)
    .map(({ line, startedBy, with: other }) =>
      finding(
        `"${startedBy.key}" starts the interaction, but the level-1 diagram has no edge from "${startedBy.key}" to "${other.key}"`,
        { file, line },
      ),
    );
  if (interfaces.formerHeaders.length > 0) return atRows;
  const known = new Set(blocks.map(({ key }) => key));
  const shown = new Set(
    rows.flatMap(({ interface: { key } }) =>
      key === null ? [] : [anchorOf(ENTRY.interface, key)],
    ),
  );
  const atPorts = board.ports
    .filter(({ key, shape }) => known.has(ownKey(shape)) && !shown.has(ownKey(key)))
    .map(({ key, shape, line }) =>
      finding(
        `port "${ownKey(key)}" of "${ownKey(shape)}" shows no interface: no row of the Interfaces table has its key`,
        diagram.source.at(line),
      ),
    );
  return [...atRows, ...atPorts];
}

export default defineRule({
  id: "CR-VIEW-07",
  severity: "warning",
  title: "Arrows agree with Started by",
  owner: "arc42-views",
  check({ unit, finding }) {
    const outside = chapter(unit, "3").availability === "readable" ? context(unit) : null;
    const inside = buildingBlocks(unit);
    return [
      ...(outside === null ? [] : contextFindings(outside, finding)),
      ...(inside === null ? [] : levelOneFindings(inside, finding)),
    ];
  },
});
