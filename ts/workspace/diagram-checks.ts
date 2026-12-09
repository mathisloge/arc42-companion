/**
 * What D2.js says about the D2 diagrams of a unit, asked in the load phase so the rules
 * read it as plain data afterwards: each diagram's validation, which holds the compiled
 * board of a valid one.
 */
import {
  checkDiagram,
  type D2,
  type D2Check,
  type D2Loader,
  type Diagram,
} from "../diagrams/index.js";
import type { DocumentationUnit, ResolvedUnit } from "./unit.js";

/** D2.js for a run: loaded when the first D2 diagram needs it, stopped when the workspace is open. */
export class D2Session {
  readonly #load: D2Loader;
  #engine: Promise<D2 | null> | null = null;

  constructor(load: D2Loader) {
    this.#load = load;
  }

  /** The loaded D2.js, or null when it cannot load. */
  get(): Promise<D2 | null> {
    this.#engine ??= this.#load().catch(() => null);
    return this.#engine;
  }

  async dispose(): Promise<void> {
    await (await this.#engine)?.dispose();
  }
}

/**
 * Validate every D2 diagram of a unit with D2.js, its style expanded, which compiles each
 * valid one; no session: validate none.
 */
async function checkDiagrams(
  unit: ResolvedUnit,
  session: D2Session | null,
): Promise<Map<Diagram, D2Check>> {
  const checks = new Map<Diagram, D2Check>();
  const d2Diagrams = unit.diagrams.filter((diagram) => diagram.kind === "d2");
  if (d2Diagrams.length === 0) return checks;
  if (session === null) {
    for (const diagram of d2Diagrams) checks.set(diagram, { kind: "skipped" });
    return checks;
  }
  const engine = await session.get();
  for (const diagram of d2Diagrams) {
    checks.set(diagram, await checkDiagram(engine, diagram, unit.diagramStyle));
  }
  return checks;
}

/** The unit with what D2.js said about its diagrams. */
export async function withDiagramChecks(
  unit: ResolvedUnit,
  session: D2Session | null,
): Promise<DocumentationUnit> {
  return Object.freeze({ ...unit, diagramChecks: await checkDiagrams(unit, session) });
}
