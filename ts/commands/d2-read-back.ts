/**
 * `d2 read-back <page>`: the D2 diagrams of a page, or the one with `--id`, read back as
 * text from D2's compiled graph, for the Structure round and the drawing loop. Read-only.
 * While the unit has no style (not decided, or its system's unread) it prints a `style:`
 * line first, also on a page with no diagram: the read-only probe a drawing skill runs.
 * A diagram D2 rejects is reported with D2's message, the others are still read, and the
 * exit code then says the document fails. A diagram that includes other files, or whose
 * system style cannot be read, is reported "not read" with the reason, worded as
 * a preview's is (`diagram-reasons.ts`), and leaves the exit code alone.
 */
import { ARROWS, labelSaid, readBack, type ReadBack } from "../diagrams/index.js";
import { pageDiagrams } from "./d2.js";
import { reasonText, unreadText } from "./diagram-reasons.js";
import { loadEngine, plural, writeJson, type Io } from "./io.js";

/** What reading one diagram back gave: a skipped one with its reason said. */
type Read =
  | Exclude<ReadBack<unknown>, { kind: "skipped" }>
  | { readonly kind: "skipped"; readonly reason: string };

/** One diagram read back: where it sits on the page and what was read. */
interface DiagramRead {
  readonly id: string | null;
  /** Its place among the page's D2 diagrams, from 1. */
  readonly position: number;
  readonly line: number;
  readonly read: Read;
}

function linesOf(name: string, { read }: DiagramRead): string[] {
  if (read.kind === "skipped") return [`  not read, ${read.reason}`];
  if (read.kind === "rejected") {
    return read.problems.map(({ line, message }) => `  ${name}:${line}  d2: ${message}`);
  }
  const { shapes, edges, containers, ports } = read.counts;
  const counts = [
    plural(shapes, "shape"),
    plural(edges, "edge"),
    plural(containers, "container"),
    ...(ports === 0 ? [] : [plural(ports, "port")]),
  ];
  return [
    `  ${counts.join(", ")}`,
    ...read.edges.map(
      (edge) =>
        `  ${edge.from.label} [${edge.from.key}] ${ARROWS[edge.kind]} ${edge.to.label} [${edge.to.key}]${labelSaid(edge)}`,
    ),
    ...read.unconnected.map(({ key, label }) => `  ${label} [${key}]`),
  ];
}

function asText(
  name: string,
  version: string,
  style: string | null,
  results: readonly DiagramRead[],
): string {
  const lines = results.flatMap((result) => [
    `${name}:${result.line}  ${result.id ?? `diagram ${result.position}`}`,
    ...linesOf(name, result),
  ]);
  const head = style === null ? [] : [`style: ${style}`];
  return `${[...head, ...lines, `D2 ${version}`].join("\n")}\n`;
}

/** `d2 read-back`: read a page's diagrams back; 1 when D2 rejects one. */
export async function d2ReadBack(
  options: { page: string; id?: string | undefined; json: boolean },
  io: Io,
): Promise<number> {
  const { unit, name, all, diagrams } = await pageDiagrams(options, io);
  // The probe of the unit's state (ADR 0029): said first, also on a page with no diagram.
  const { unread } = unit.diagramStyle;
  const style = unread === null ? null : unreadText(unread);
  const engine = await loadEngine(io);
  try {
    const results: DiagramRead[] = [];
    for (const diagram of diagrams) {
      const read = await readBack(engine, diagram, unit.diagramStyle);
      results.push({
        id: diagram.id,
        position: all.indexOf(diagram) + 1,
        line: diagram.line,
        read: read.kind === "skipped" ? { kind: "skipped", reason: reasonText(read.why) } : read,
      });
    }
    const exitCode = results.some(({ read }) => read.kind === "rejected") ? 1 : 0;
    if (options.json) {
      const reports = results.map(({ id, position, line, read }) => ({
        id,
        position,
        line,
        ...read,
      }));
      writeJson(io, {
        page: name,
        d2: engine.version,
        style: style === null ? null : { reason: style },
        diagrams: reports,
        exit_code: exitCode,
      });
    } else {
      io.stdout.write(asText(name, engine.version, style, results));
    }
    return exitCode;
  } finally {
    await engine.dispose();
  }
}
