/**
 * The ports and the edges of one shape of a diagram as the rules compare them with the
 * interface tables (check-rules.md section 2, *Ports* and *Edges*): the subject of the context
 * diagram, the boundary of the level-1 diagram. Each edge is told from the shape's side.
 * `matchPorts` is the one place that says which port shows which row.
 */
import type { Board, BoardEdge } from "../diagrams/index.js";
import { anchorOf, ENTRY, keyOf } from "../entries/index.js";
import type { InterfaceRow } from "./interface-rows.js";
import { sharedName } from "./text.js";

/** A shape's own key: the last part of its path. */
export function ownKey(path: string): string {
  return path.split(".").at(-1) ?? path;
}

/** An edge seen from one of its ends. */
export interface Join {
  readonly edge: BoardEdge;
  /** The full key of the shape at the other end. */
  readonly other: string;
  /** Whether that shape is the shape itself or sits inside it. */
  readonly inside: boolean;
  /** Whether it runs from here to the other end; a two-way edge also enters, an undirected one neither. */
  readonly leaves: boolean;
  /** Whether it runs from the other end to here. */
  readonly enters: boolean;
}

/** A port of the shape. */
export interface InterfacePort {
  /** Its own key, `if-` included. */
  readonly key: string;
  /** The key of the interface it shows; null when its key is no `if-` anchor. */
  readonly interfaceKey: string | null;
  /** The first line of its label, as names are compared. */
  readonly label: string;
  readonly line: number;
  readonly joins: readonly Join[];
}

/** A shape with its ports. */
export interface PortedShape {
  readonly ports: readonly InterfacePort[];
  /** The edges between the shape, or a shape nested in it, and a shape outside it, at no port of this side. */
  readonly joins: readonly Join[];
}

/** The shape with the full key `shape`, as `board` draws it. */
export function portedShape(board: Board, shape: string): PortedShape {
  const within = (key: string): boolean => key === shape || key.startsWith(`${shape}.`);
  /** The edges with an end that `isHere` takes, each seen from that end. */
  const joinsAt = (isHere: (end: string, port: string | null) => boolean): Join[] =>
    board.edges.flatMap((edge) => {
      const { from, to, fromPort, toPort, kind } = edge;
      const twoWay = kind === "two-way";
      const directed = kind === "directed";
      const join = (other: string, leaves: boolean, enters: boolean): Join => ({
        edge,
        other,
        inside: within(other),
        leaves,
        enters,
      });
      return [
        ...(isHere(from, fromPort) ? [join(to, directed || twoWay, twoWay)] : []),
        ...(isHere(to, toPort) ? [join(from, twoWay, directed || twoWay)] : []),
      ];
    });
  return {
    ports: board.ports
      .filter((port) => port.shape === shape)
      .map(({ key, label, line }) => ({
        key: ownKey(key),
        interfaceKey: keyOf(ENTRY.interface, ownKey(key)),
        label: sharedName(label),
        line,
        joins: joinsAt((_, port) => port === key),
      })),
    joins: joinsAt((end, port) => port === null && within(end)).filter(({ inside }) => !inside),
  };
}

/** An interface row with a named interface, compared with the ports of a shape. */
export interface NamedRow {
  readonly row: InterfaceRow;
  /** The key a port that shows the row has. */
  readonly portKey: string;
  /** The port that shows it; null when the shape has none. */
  readonly port: InterfacePort | null;
  /** Whether that port's label differs from the name in the Interface cell; a link without a text names nothing to compare. */
  readonly mislabelled: boolean;
}

/** The ports of a shape against the rows of the interface table. */
export interface PortMatch {
  /** The rows with a named interface, in page order. */
  readonly named: readonly NamedRow[];
  /** The rows whose interface a port shows. */
  readonly rowsAt: (port: InterfacePort) => readonly InterfaceRow[];
  /** Whether every one of the rows has a named interface and its port. */
  readonly allShown: (rows: readonly InterfaceRow[]) => boolean;
  /** The ports that show no row's interface; none while a row with a named interface lacks its port. */
  readonly unexplained: readonly InterfacePort[];
}

/** Match the ports of a shape with the rows of the interface table, by the interface key. */
export function matchPorts(
  { ports }: Pick<PortedShape, "ports">,
  rows: readonly InterfaceRow[],
): PortMatch {
  const named = rows.flatMap((row): NamedRow[] => {
    const { key, text } = row.interface;
    if (key === null) return [];
    const port = ports.find(({ interfaceKey }) => interfaceKey === key) ?? null;
    const mislabelled = port !== null && text !== "" && port.label !== text;
    return [{ row, portKey: anchorOf(ENTRY.interface, key), port, mislabelled }];
  });
  const shown = new Set(named.flatMap(({ row, port }) => (port === null ? [] : [row])));
  const rowsAt = ({ interfaceKey }: InterfacePort): InterfaceRow[] =>
    named.flatMap(({ row }) => (row.interface.key === interfaceKey ? [row] : []));
  return {
    named,
    rowsAt,
    allShown: (some) => some.every((row) => shown.has(row)),
    unexplained:
      shown.size === named.length ? ports.filter((port) => rowsAt(port).length === 0) : [],
  };
}
