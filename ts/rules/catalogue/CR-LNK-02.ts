/**
 * CR-LNK-02 Subsystem's system pointer resolves. Found at the pointer: `system:` in
 * `arc42.yml`, or the playbook's content source under Antora. A pointer the check cannot
 * reach is CR-LNK-08's.
 */
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-LNK-02",
  severity: "error",
  title: "Subsystem's system pointer resolves",
  owner: "arc42-setup",
  check({ unit, finding }) {
    const system = unit.system;
    if (system?.reach.state !== "missing") return [];
    const message = `system pointer does not lead to a System documentation: ${system.reach.reason}`;
    return [finding(message, { file: system.file, line: system.line })];
  },
});
