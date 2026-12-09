/**
 * CR-VIEW-10 Runtime scenario has *Why kept*: every `RS-<n>` heading of chapter 6 needs a
 * non-empty *Why kept* field.
 */
import { runtimeScenarios } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-VIEW-10",
  severity: "warning",
  title: "Runtime scenario has Why kept",
  owner: "arc42-views",
  skipsOn: ["6"],
  check({ unit, finding }) {
    const view = runtimeScenarios(unit);
    if (view === null) return [];
    return view.scenarios
      .filter(({ whyKept }) => (whyKept?.text ?? "") === "")
      .map(({ id, line }) =>
        finding(`runtime scenario "${id}" has no Why kept`, { file: view.file, line }),
      );
  },
});
