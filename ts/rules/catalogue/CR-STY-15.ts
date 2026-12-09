/**
 * CR-STY-15 D2 validation unavailable.
 *
 * Reported once per run, for the first unit with a D2 diagram that D2.js could not
 * validate because it could not load. A run without a D2 diagram skips nothing, so it
 * reports nothing.
 */
import { diagrams } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-STY-15",
  severity: "info",
  title: "D2 validation unavailable",
  owner: null,
  oncePerRun: true,
  check({ unit, finding }) {
    const unavailable = diagrams(unit).d2.some(({ check }) => check.kind === "unavailable");
    return unavailable ? [finding("D2 validation unavailable: D2.js could not load")] : [];
  },
});
