/** CR-CHK-02 Ignore comment without effect. Reported by the engine's suppression step. */
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-CHK-02",
  severity: "info",
  title: "Ignore comment without effect",
  owner: null,
});
