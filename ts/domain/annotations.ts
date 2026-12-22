/**
 * The annotations a D2 diagram writes, and what each sits on: D2 draws one mark per element,
 * however many lines set it, so two spellings of an element (`a -> b: { annotation: … }` and
 * `(a -> b)[0].annotation.shape: …`) name the same one.
 */
import { isEdge, splitKey, writtenEdges, type Board, type Statement } from "../diagrams/index.js";

/** One line that sets an annotation, or its mark. */
export interface Annotation {
  readonly line: number;
  /** What carries it: elements of the board, or a place that names none. */
  readonly on: "elements" | "board" | "class" | "glob";
  /**
   * The elements it sits on, by a name that is one per element (two for `a -> b -> c`); the
   * class or the glob as written; one empty name for the board.
   */
  readonly names: readonly string[];
  /** The mark the line sets (`annotation.shape`), with its own line. */
  readonly mark: { readonly line: number; readonly value: string } | null;
}

/** Maps with nothing in them that is an element of the root board. */
const OFF_THE_BOARD = new Set(["vars", "layers", "scenarios", "steps"]);
const QUOTED = /"[^"]*"|'[^']*'/gu;
/** A connection named by its number: `(a -> b)[0]`. */
const REFERENCE = /^\((.*)\)\[(\d+)\]$/u;

const isGlob = (key: string): boolean => key.replace(QUOTED, "").includes("*");

/** The name of the shape a path leads to. */
const shapeName = (path: readonly string[]): string => JSON.stringify(path);

type Mark = Annotation["mark"];

/** The mark an annotation statement sets; `rest` is its key after `annotation`. */
function markOf({ line, value, children }: Statement, rest: readonly string[]): Mark {
  if (rest.length > 0) return rest[0] === "shape" && value !== null ? { line, value } : null;
  const shape = children?.find(({ segments }) => segments.length === 1 && segments[0] === "shape");
  return shape === undefined ? null : markOf(shape, ["shape"]);
}

/** The annotations of a diagram's root board and its classes, in source order. */
export function annotationsOf(statements: readonly Statement[]): Annotation[] {
  const found: Annotation[] = [];
  /** How often each connection is written so far: D2 numbers the ones between the same ends. */
  const written = new Map<string, number>();

  const edgeNames = (key: string, scope: readonly string[], number: number | null): string[] =>
    writtenEdges(key).map(({ from, to }) => {
      const ends = [
        [...scope, ...from],
        [...scope, ...to],
      ];
      const pair = JSON.stringify(ends);
      const next = written.get(pair) ?? 0;
      if (number === null) written.set(pair, next + 1);
      return `${pair}[${number ?? next}]`;
    });

  /** The names of the elements a path in a scope leads to. */
  const elementNames = (path: readonly string[]): string[] => {
    const reference = REFERENCE.exec(path.at(-1) ?? "");
    return reference === null
      ? [shapeName(path)]
      : edgeNames(reference[1] ?? "", path.slice(0, -1), Number(reference[2]));
  };

  /** `glob`: the glob the block sits in; `edges`: the connections whose map the block is. */
  const read = (
    block: readonly Statement[],
    scope: readonly string[],
    glob: string | null,
    edges: readonly string[] | null,
  ): void => {
    for (const statement of block) {
      const { line, key, segments, children } = statement;
      if (scope.length === 0 && edges === null && OFF_THE_BOARD.has(segments[0] ?? "")) continue;
      const within = glob ?? (isGlob(key) ? key : null);
      if (isEdge(key)) {
        const names = edgeNames(key, scope, null);
        if (children !== null) read(children, scope, within, names);
        continue;
      }
      const path = [...scope, ...segments];
      const inClass = path[0] === "classes";
      // The second key of a class's path is its name, which may be "annotation" too.
      const at = path.indexOf("annotation", inClass ? 2 : scope.length);
      if (at === -1) {
        if (children !== null) read(children, path, within, edges);
        continue;
      }
      const element = path.slice(0, at);
      const mark = markOf(statement, path.slice(at + 1));
      if (inClass) {
        found.push({ line, on: "class", names: [path[1] ?? ""], mark });
      } else if (within !== null) {
        const name = glob ?? key.slice(0, key.lastIndexOf(".annotation"));
        found.push({ line, on: "glob", names: [name], mark });
      } else if (edges !== null) {
        found.push({ line, on: "elements", names: edges, mark });
      } else if (element.length === 0) {
        found.push({ line, on: "board", names: [""], mark });
      } else {
        found.push({ line, on: "elements", names: elementNames(element), mark });
      }
    }
  };
  read(statements, [], null, null);
  return found;
}

/**
 * The shapes whose annotation sets no mark and that D2 marks with a `brace`, because they hold
 * other shapes, each at the first line that annotates it. One annotated only through a class
 * or a glob is left out.
 */
export function bracesOf(
  annotations: readonly Annotation[],
  board: Board,
): { line: number; name: string }[] {
  return board.shapes.flatMap(({ key, mark }) => {
    if (mark !== "brace") return [];
    // D2 reads a key in any case.
    const shape = shapeName(splitKey(key)).toLowerCase();
    const own = annotations.filter(
      ({ on, names }) => on === "elements" && names.some((name) => name.toLowerCase() === shape),
    );
    const [first] = own;
    return first === undefined || own.some((annotation) => annotation.mark !== null)
      ? []
      : [{ line: first.line, name: key }];
  });
}

/** Whether a key writes a connection that starts or ends at another connection. */
export function joinsConnection(key: string): boolean {
  return (
    isEdge(key) &&
    writtenEdges(key).some(({ from, to }) =>
      [from, to].some((end) => REFERENCE.test(end.at(-1) ?? "")),
    )
  );
}
