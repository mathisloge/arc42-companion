/**
 * CR-SET-05 System and Single-repo documentation lacks chapters.
 *
 * Only chapters 1 to 12 count, not their mapped sections. A mapped page that no longer
 * exists is CR-SET-03. A unit without a valid Setup record runs on detected values, where
 * `absent` only means "not recognised", so the rule leaves it out.
 */
import { CHAPTER_KEYS, defineRule } from "../rule.js";

export default defineRule({
  id: "CR-SET-05",
  severity: "info",
  title: "System / Single-repo documentation lacks chapters",
  owner: "arc42-setup",
  check({ unit, finding }) {
    if (unit.detected || unit.record.mode === "subsystem") return [];
    const absent = CHAPTER_KEYS.filter(
      (key) => !key.includes(".") && unit.record.chapters[key] === "absent",
    );
    return absent.length === 0
      ? []
      : [finding(`chapters absent: ${absent.join(", ")}`, unit.location)];
  },
});
