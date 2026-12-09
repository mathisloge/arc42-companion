/**
 * `bridge verify`: for every unit with the Diagram bridge on, recompute every bridge hash,
 * check that every bridge SVG exists and find the orphan SVGs. Read-only, and it never
 * loads D2.js: it reads the workspace snapshot, as CR-STY-06 does. Exit 1 when a hash is
 * stale, an SVG is missing or an SVG is an orphan.
 */
import { bridge } from "../domain/index.js";
import { openFor, plural, withUnits, writeJson, type Io } from "./io.js";

/** One unit's part of the report. */
interface Verified {
  readonly unit: string;
  readonly view: ReturnType<typeof bridge>;
}

function asText(verified: readonly Verified[]): string {
  const lines = verified.flatMap(({ unit, view }) => {
    if (!view.on) return [`${unit} (Diagram bridge off)`];
    const head = `${unit} (Diagram bridge on, ${plural(view.bridges, "bridged diagram")})`;
    const problems = view.problems.map(({ file, line, message }) =>
      line === null ? `  ${file}  ${message}` : `  ${file}:${line}  ${message}`,
    );
    return [head, ...(problems.length === 0 ? ["  no problems"] : problems)];
  });
  return `${lines.join("\n")}\n`;
}

function asJson(verified: readonly Verified[], exitCode: number): unknown {
  return {
    units: verified.map(({ unit, view }) => ({
      folder: unit,
      bridge: view.on,
      bridges: view.bridges,
    })),
    problems: verified.flatMap(({ unit, view }) =>
      view.problems.map(({ file, line, message }) => ({ unit, file, line, message })),
    ),
    exit_code: exitCode,
  };
}

/** `bridge verify [--json]`. */
export async function bridgeVerify(options: { json: boolean }, io: Io): Promise<number> {
  // No D2.js and no fetch: the hash and the files are all it reads. A style only a fetch
  // could reach leaves that unit's hashes undecided, as `check --offline` does.
  const workspace = withUnits(await openFor(io));
  const verified = workspace.units.map((unit) => ({ unit: unit.name, view: bridge(unit) }));
  const exitCode = verified.some(({ view }) => view.problems.length > 0) ? 1 : 0;
  if (options.json) writeJson(io, asJson(verified, exitCode));
  else io.stdout.write(asText(verified));
  return exitCode;
}
