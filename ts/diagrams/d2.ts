/**
 * D2.js: the embedded D2 that validates and formats every diagram (ADR 0015). It runs in
 * a worker thread, so a `D2` must be disposed of when its user is done.
 */
import { D2 as D2js } from "@d2lang/d2";

/**
 * The D2 version the plugin targets (ADR 0008): the one the pinned D2.js embeds. It moves
 * together with the `@d2lang/d2` pin, and `loadD2` fails when the two disagree.
 */
export const TARGET_D2_VERSION = "0.12.0";

/** One error D2 reports, at a line of the source it was given. */
export interface D2Problem {
  readonly line: number | null;
  readonly message: string;
}

/** What D2 says about a source: it is valid without problems; warnings leave it valid. */
export interface D2Report {
  readonly problems: readonly D2Problem[];
  readonly warnings: readonly D2Problem[];
}

/** A position a warning's text names, such as `18:15` in "The next assignment at 18:15". */
const POSITION = /(?<= at )(\d+)(?=:\d+\b)/gu;

/** A warning with its lines counted anew, those its text names too; there, a line with no new one stays. */
export function recounted(
  { line, message }: D2Problem,
  newLine: (line: number) => number | null,
): D2Problem {
  return {
    line: line === null ? null : newLine(line),
    message: message.replace(POSITION, (named) => String(newLine(Number(named)) ?? named)),
  };
}

/** The outcome of formatting: the formatted source, or why D2 cannot read it. */
export type D2Formatted =
  | { readonly formatted: string; readonly problems?: undefined }
  | { readonly formatted?: undefined; readonly problems: readonly D2Problem[] };

/**
 * A shape of a compiled diagram: its full key (`shop.payment`), its whole label (the key's
 * last part when it has none of its own), its classes and its part in a sequence diagram.
 */
export interface D2Shape {
  readonly key: string;
  readonly label: string;
  readonly classes: readonly string[];
  /**
   * `actor`, `span`, `note`, `group`, … inside a sequence diagram; null outside one. A branch
   * of a `branched` group is a `group` too: messages under a label, and no scope for the actors.
   */
  readonly role: string | null;
  /** The mark of its annotation, D2's own choice where the source sets none; null without one. */
  readonly mark: string | null;
}

/** A port of a compiled diagram (`shape: port`): it sits on a shape and is none itself. */
export interface D2Port {
  /** Its full key (`shop.if-card-payment`). */
  readonly key: string;
  /** Its whole label, the key's last part when it has none of its own. */
  readonly label: string;
  /** The full key of the shape it sits on. */
  readonly shape: string;
}

/**
 * An edge of a compiled diagram, between two shapes: an edge that ends at a port is one of the
 * shape the port sits on. A `back` edge (`a <- b`) is turned around, so `from` is where its
 * arrow starts.
 */
export interface D2Edge {
  /** D2's id of the edge (`shop.(web -> payment)[0]`), by which the source can refer to it. */
  readonly id: string;
  readonly from: string;
  readonly to: string;
  /** The full key of the port it leaves; null when it leaves the shape itself. */
  readonly fromPort: string | null;
  /** The full key of the port it enters; null when it enters the shape itself. */
  readonly toPort: string | null;
  readonly kind: "directed" | "undirected" | "two-way";
  readonly label: string;
  readonly classes: readonly string[];
}

/**
 * The root board of a compiled diagram, in source order. A sequence diagram's lifelines and
 * the dividers between a group's branches are drawn by D2, not written, and are no edges here.
 */
export interface D2Graph {
  /** Its shapes, without its ports. */
  readonly shapes: readonly D2Shape[];
  readonly ports: readonly D2Port[];
  readonly edges: readonly D2Edge[];
  /** The layout engine its `d2-config` sets; null: D2's default. */
  readonly layoutEngine: string | null;
}

/** The keys an edge is drawn between: the port, at an end that has one, else the shape. */
export function drawnEnds({
  from,
  to,
  fromPort,
  toPort,
}: Pick<D2Edge, "from" | "to" | "fromPort" | "toPort">): { from: string; to: string } {
  return { from: fromPort ?? from, to: toPort ?? to };
}

/** A loaded D2.js. */
export interface D2 {
  /** D2's version, without a leading `v`. */
  readonly version: string;
  /** `d2 validate` on one source, with the warnings D2 gives only on request. */
  validate(source: string): Promise<D2Report>;
  /** `d2 fmt` on one source. */
  format(source: string): Promise<D2Formatted>;
  /**
   * The SVG of valid source. Its `d2-config` (layout engine, `theme`, `dark-theme`) decides the
   * rendering: with a dark theme the SVG follows the reader's colour scheme.
   */
  render(source: string): Promise<string>;
  /** The compiled graph of valid source; rejects when D2 cannot compile it. */
  graph(source: string): Promise<D2Graph>;
  /** Stop D2's worker. */
  dispose(): Promise<void>;
}

/** How a D2 is loaded: the real D2.js, or a stand-in in tests. */
export type D2Loader = () => Promise<D2>;

/** The connections of a sequence diagram that D2 adds to the written ones. */
const DRAWN_BY_D2 = new Set(["lifeline", "divider"]);

/** `<file>:<line>:<column>: <message>`, how D2.js words a format error. */
const FORMAT_ERROR = /^(?:.*?:)?(\d+):\d+: (.*)$/u;

function problemsOf(error: unknown): D2Problem[] {
  const text = error instanceof Error ? error.message : String(error);
  const found = text.split("\n").flatMap((line) => {
    const match = FORMAT_ERROR.exec(line.replace(/^err: /u, ""));
    return match === null ? [] : [{ line: Number(match[1]), message: match[2] ?? "" }];
  });
  return found.length > 0 ? found : [{ line: null, message: text.trim() || "D2 failed" }];
}

/** Load D2.js; rejects when it cannot load. */
export const loadD2: D2Loader = async () => {
  const engine = new D2js();
  let version: string;
  try {
    version = (await engine.version()).replace(/^v/u, "");
  } catch (error) {
    await engine.dispose();
    throw error;
  }
  if (version !== TARGET_D2_VERSION) {
    await engine.dispose();
    throw new Error(
      `D2.js embeds D2 ${version}, the target is ${TARGET_D2_VERSION}: move TARGET_D2_VERSION with the pin`,
    );
  }
  return {
    version,
    async validate(source) {
      const report = await engine.validate(source, {
        warn: ["unmatched-glob", "overwritten-style"],
      });
      const reported = (wanted: "error" | "warning"): D2Problem[] =>
        report.diagnostics
          .filter(({ severity }) => severity === wanted)
          .map(({ line, message }) => ({ line: line ?? null, message }));
      const errors = reported("error");
      return {
        problems:
          errors.length === 0 && !report.valid ? [{ line: null, message: "D2 failed" }] : errors,
        warnings: reported("warning"),
      };
    },
    async format(source) {
      try {
        return { formatted: await engine.format(source) };
      } catch (error) {
        return { problems: problemsOf(error) };
      }
    },
    render: (source) => engine.renderSVG(source),
    async graph(source) {
      const { diagram } = await engine.compile(source);
      const labelOf = (shape: (typeof diagram.shapes)[number]): string => {
        if (!("label" in shape)) return shape.id;
        // D2 draws a branch's label in brackets, and gives it with them.
        return shape.sequenceRole === "branch"
          ? shape.label.replace(/^\[(.*)\]$/su, "$1")
          : shape.label;
      };
      // D2.js lists a port among the shapes, as a rectangle: only its marker tells it apart.
      const shapes = diagram.shapes.filter(({ portMarker }) => portMarker === undefined);
      const ports = diagram.shapes
        .filter(({ portMarker }) => portMarker !== undefined)
        .map((port): D2Port => {
          const around = shapes.filter(({ id }) => port.id.startsWith(`${id}.`));
          const holder = around.toSorted((a, b) => b.id.length - a.id.length)[0];
          if (holder === undefined) throw new Error(`port ${port.id} sits on no shape`);
          return { key: port.id, label: labelOf(port), shape: holder.id };
        });
      const holders = new Map(ports.map(({ key, shape }) => [key, shape]));
      const endsAt = (src: string, dst: string) => ({
        from: holders.get(src) ?? src,
        to: holders.get(dst) ?? dst,
        fromPort: holders.has(src) ? src : null,
        toPort: holders.has(dst) ? dst : null,
      });
      return {
        shapes: shapes.map((shape) => ({
          key: shape.id,
          label: labelOf(shape),
          classes: shape.classes ?? [],
          role: shape.sequenceRole === "branch" ? "group" : (shape.sequenceRole ?? null),
          mark: shape.annotation?.shape ?? null,
        })),
        ports,
        edges: diagram.connections
          .filter(({ sequenceRole = "message" }) => !DRAWN_BY_D2.has(sequenceRole))
          .map(({ id, src, dst, srcArrow, dstArrow, label, classes = [] }): D2Edge => {
            const back = srcArrow !== "none";
            const forward = dstArrow !== "none";
            if (back && forward) {
              return { id, ...endsAt(src, dst), kind: "two-way", label, classes };
            }
            if (back) return { id, ...endsAt(dst, src), kind: "directed", label, classes };
            const kind = forward ? "directed" : "undirected";
            return { id, ...endsAt(src, dst), kind, label, classes };
          }),
        layoutEngine: diagram.config?.layoutEngine ?? null,
      };
    },
    dispose: () => engine.dispose(),
  };
};
