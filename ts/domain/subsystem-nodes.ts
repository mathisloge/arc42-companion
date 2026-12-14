/**
 * The subsystem nodes of a System documentation's quality tree, as 10.1 holds them.
 *
 * The `arc42-quality-scenarios` skill writes a node per subsystem into the goal's container
 * (`subsystem-<name>: "<name>: <n> scenarios" { class: external; link: ... }`), because the
 * tool does not read the subsystems. `arc42-companion tree` keeps these nodes when it
 * regenerates the tree, so the quality tree reader finds them here, in the D2 source of 10.1.
 *
 * The reader goes by indentation, the form `d2 fmt` writes: a node is a line whose key starts
 * with `subsystem-`, and it counts when the nearest line above it that is indented less is a
 * goal (`qg-<number>`). The node is the lines up to its closing brace, kept as written.
 */
import { anchorNumber, ENTRY } from "../entries/index.js";

/** A subsystem node of the quality tree. */
export interface SubsystemNode {
  /** The number of the goal whose container holds the node. */
  readonly goalNumber: number;
  /** The node's key, for example `subsystem-mechanics`. */
  readonly key: string;
  /** The node's lines as written, with the indentation of its first line taken off. */
  readonly lines: readonly string[];
}

const SUBSYSTEM = /^\s*(subsystem-[^\s:]+)\s*:/iu;
/** A D2 key and its colon at the start of a line: group 1 is the key. */
const KEY = /^\s*([^\s:]+)\s*:/u;

const isBlank = (line: string): boolean => line.trim() === "";
const indentOf = (line: string): number => line.length - line.trimStart().length;

/** The line that holds the line at `index`: the nearest one above it that is indented less. */
function parentOf(body: readonly string[], index: number): string | undefined {
  const indent = indentOf(body[index] ?? "");
  return body.slice(0, index).findLast((line) => !isBlank(line) && indentOf(line) < indent);
}

/** The index after the last line of the node whose first line is at `index`. */
function endOf(body: readonly string[], index: number): number {
  if (!(body[index] ?? "").trimEnd().endsWith("{")) return index + 1;
  const indent = indentOf(body[index] ?? "");
  let end = index + 1;
  while (end < body.length && (isBlank(body[end] ?? "") || indentOf(body[end] ?? "") > indent)) {
    end += 1;
  }
  return (body[end] ?? "").trim() === "}" ? end + 1 : end;
}

/** The subsystem nodes the D2 source of 10.1 holds directly inside a goal, in source order. */
export function subsystemNodes(body: readonly string[]): SubsystemNode[] {
  return body.flatMap((line, index) => {
    const key = SUBSYSTEM.exec(line)?.[1];
    const parent = key === undefined ? undefined : KEY.exec(parentOf(body, index) ?? "")?.[1];
    const goal = parent === undefined ? null : anchorNumber(ENTRY.goal.id, parent.toLowerCase());
    if (key === undefined || goal === null) return [];
    const indent = indentOf(line);
    return [
      {
        goalNumber: goal,
        key,
        lines: body.slice(index, endOf(body, index)).map((each) => each.slice(indent)),
      },
    ];
  });
}
