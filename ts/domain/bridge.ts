/**
 * The Diagram bridge of a unit as CR-STY-06 and `bridge verify` read it: for every bridged
 * diagram the hash its begin marker records against the hash of its source and style, and
 * whether its SVG exists; and the SVGs in `diagrams/` that no marker names
 * (conventions-and-diagrams.md section 6). Read-only: it never renders.
 */
import { bridgeHash, sourceOf, type Bridge } from "../diagrams/index.js";
import type { DocumentationUnit } from "../workspace/index.js";
import { perUnit } from "./memo.js";

/** One way a Diagram bridge is not current. */
interface BridgeProblem {
  /** The page holding the marker, or the orphan SVG; relative to the unit folder. */
  readonly file: string;
  /** The line of the begin marker; null for an orphan SVG. */
  readonly line: number | null;
  readonly message: string;
}

/** The Diagram bridge of one unit. */
interface BridgeView {
  /** Whether the unit has the bridge on (`diagram_bridge: true`); a unit without it has no problems. */
  readonly on: boolean;
  /** How many bridged diagrams the unit's pages hold. */
  readonly bridges: number;
  readonly problems: readonly BridgeProblem[];
}

const SVG_SUFFIX = ".svg";

function problemsOfBridge(
  unit: DocumentationUnit,
  marker: Bridge,
  style: string | null,
): BridgeProblem[] {
  const { id, page, begin, end, diagram, hash } = marker;
  const found: BridgeProblem[] = [];
  const at = (message: string): void => void found.push({ file: page, line: begin, message });
  // The markers are strict: a begin marker is closed by its own end marker.
  if (end === null) at(`Diagram bridge ${id} has no end marker: arc42:d2 end is missing`);
  if (diagram === null) {
    at(`Diagram bridge ${id} holds no D2 diagram between its markers`);
  } else if (style !== null) {
    const current = bridgeHash(style, sourceOf(diagram));
    if (hash !== current) {
      const recorded = hash === null ? "no src hash" : `src=${hash}`;
      at(
        `Diagram bridge ${id} is stale: it records ${recorded}, its source and style hash to ${current}`,
      );
    }
  }
  if (!unit.svgFiles.includes(`${id}${SVG_SUFFIX}`)) {
    at(`Diagram bridge ${id} has no SVG: diagrams/${id}${SVG_SUFFIX} is missing`);
  }
  return found;
}

function problemsOf(unit: DocumentationUnit): BridgeProblem[] {
  const style = unit.diagramStyle.effective?.text ?? null;
  const ids = new Set(unit.bridges.map(({ id }) => id));
  const orphans = unit.svgFiles
    .filter((file) => !ids.has(file.slice(0, -SVG_SUFFIX.length)))
    .map((file) => ({
      file: `diagrams/${file}`,
      line: null,
      message: `diagrams/${file} belongs to no Diagram bridge: no arc42:d2 marker has the id ${file.slice(0, -SVG_SUFFIX.length)}`,
    }));
  return [...unit.bridges.flatMap((marker) => problemsOfBridge(unit, marker, style)), ...orphans];
}

/** The Diagram bridge of a unit. */
export const bridge = perUnit((unit: DocumentationUnit): BridgeView => {
  const on = unit.record.diagram_bridge;
  return { on, bridges: unit.bridges.length, problems: on ? problemsOf(unit) : [] };
});
