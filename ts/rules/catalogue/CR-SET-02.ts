/** CR-SET-02 Setup record matches its schema. */
import { defineRule, RECORD_NAME } from "../rule.js";

export default defineRule({
  id: "CR-SET-02",
  severity: "error",
  title: "Setup record matches its schema",
  owner: "arc42-setup",
  check({ unit, finding }) {
    return (unit.recordFile?.problems ?? []).map(({ line, message }) =>
      finding(message, { file: RECORD_NAME, line }),
    );
  },
});
