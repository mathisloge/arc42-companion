/**
 * CR-VIEW-04 Runtime scenario actors are known keys: each actor of a scenario's sequence
 * diagram needs a key that is a `cp-` or `bb-` anchor of the unit or a shape key of the
 * context diagram. Not decided while chapter 3 or 5 is Not yet written or not in plugin form.
 */
import { runtimeScenarios } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-VIEW-04",
  severity: "warning",
  title: "Runtime scenario actors are known keys",
  owner: "arc42-views",
  skipsOn: ["3", "5", "6"],
  check({ unit, finding }) {
    const view = runtimeScenarios(unit);
    if (view === null) return [];
    return view.scenarios.flatMap(({ id, actors }) =>
      actors
        .filter(({ key }) => !view.knownKeys.has(key))
        .map(({ key, file, line }) =>
          finding(
            `runtime scenario "${id}" has actor "${key}": no cp- or bb- anchor of the unit and no shape of the context diagram has its key`,
            { file, line },
          ),
        ),
    );
  },
});
