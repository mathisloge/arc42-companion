/**
 * What D2.js says about the D2 diagrams of a unit, asked in the load phase so the rules
 * read it as plain data afterwards: each diagram's validation, which holds the compiled
 * board of a valid one.
 */
import {
  checkDiagram,
  type D2Check,
  type D2Compiler,
  type D2Loader,
  type Diagram,
} from "../diagrams/index.js";
import { once } from "./reach.js";
import type { CheckedUnit, ResolvedUnit } from "./unit.js";

/**
 * D2.js for one question to the units: loaded when the first D2 diagram needs it, stopped when
 * the question is answered. It is asked about a source once, however many units read the diagram.
 */
export class D2Session {
  readonly #load: D2Loader;
  readonly #validated = once<Awaited<ReturnType<D2Compiler["validate"]>>>();
  readonly #graphs = once<Awaited<ReturnType<D2Compiler["graph"]>>>();
  #engine: ReturnType<D2Loader> | null = null;

  constructor(load: D2Loader) {
    this.#load = load;
  }

  /** The loaded D2.js, or null when it cannot load. */
  async get(): Promise<D2Compiler | null> {
    this.#engine ??= this.#load();
    const engine = await this.#engine.catch(() => null);
    return engine === null
      ? null
      : {
          validate: (source) => this.#validated(source, () => engine.validate(source)),
          graph: (source) => this.#graphs(source, () => engine.graph(source)),
        };
  }

  async dispose(): Promise<void> {
    await (await this.#engine?.catch(() => null))?.dispose();
  }
}

/**
 * Validate the D2 diagrams of a unit that `isAsked` takes with D2.js, its style expanded, which
 * compiles each valid one; no session: validate none.
 */
async function checkDiagrams(
  unit: ResolvedUnit,
  session: D2Session | null,
  isAsked: (diagram: Diagram) => boolean,
): Promise<Map<Diagram, D2Check>> {
  const checks = new Map<Diagram, D2Check>();
  const d2Diagrams = unit.diagrams.filter((diagram) => diagram.kind === "d2");
  for (const diagram of d2Diagrams) {
    const check: D2Check =
      session === null || !isAsked(diagram)
        ? { kind: "skipped" }
        : await checkDiagram(await session.get(), diagram, unit.diagramStyle);
    checks.set(diagram, check);
  }
  return checks;
}

/** The unit with what D2.js said about its diagrams, those `isAsked` leaves out skipped. */
export async function withDiagramChecks(
  unit: ResolvedUnit,
  session: D2Session | null,
  isAsked: (diagram: Diagram) => boolean = () => true,
): Promise<CheckedUnit> {
  return Object.freeze({ ...unit, diagramChecks: await checkDiagrams(unit, session, isAsked) });
}
