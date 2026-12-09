/**
 * CR-SET-01 Unit has a Setup record. Found on the heading of the detected chapter 1; for a
 * unit waiting for its Setup record (an Antora candidate), at its first evidence file, naming
 * the evidence: the only rule that runs on it.
 */
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-SET-01",
  severity: "warning",
  title: "Unit has a Setup record",
  owner: "arc42-setup",
  runsBeforeSetup: true,
  check({ unit, finding }) {
    if (unit.recordFile !== null) return [];
    const { waitingForSetup } = unit;
    if (waitingForSetup !== null) {
      const kind = unit.record.site.kind;
      const evidence = waitingForSetup.evidence.map((file) => `\`${file}\``).join(", ");
      const site = `${kind.charAt(0).toUpperCase()}${kind.slice(1)} site`;
      const message = `no arc42.yml; ${site} found (${evidence}): not checked until arc42-setup records the unit`;
      return [finding(message, waitingForSetup.at)];
    }
    const { mode, format, language, site } = unit.record;
    const message =
      "no arc42.yml; continuing on assumed values " +
      `(mode ${mode}, site ${site.kind}, language ${language}; format ${format} detected); ` +
      "run arc42-setup to record the real ones";
    return [finding(message, unit.location)];
  },
});
