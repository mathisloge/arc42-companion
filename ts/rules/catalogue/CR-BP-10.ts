/**
 * CR-BP-10 English-only rules not run. A finding about the unit as a whole, at its chapter 1
 * heading. The rules listed are those whose patterns ship for English only (ADR 0019).
 */
import { isEnglish } from "../../domain/index.js";
import { defineRule } from "../rule.js";

/** The rules that do not run in a unit whose language is not English. */
const ENGLISH_ONLY = ["CR-BP-02", "CR-STY-25"];

export default defineRule({
  id: "CR-BP-10",
  severity: "info",
  title: "English-only rules not run",
  owner: null,
  check({ unit, finding }) {
    if (isEnglish(unit)) return [];
    const message = `not run for ${unit.labels.language}: ${ENGLISH_ONLY.join(", ")}`;
    return [finding(message, unit.location)];
  },
});
