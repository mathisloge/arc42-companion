/**
 * CR-STY-06 Diagram bridge hash current.
 *
 * With `diagram_bridge` on, a bridged diagram's `src=` hash must equal the hash of its
 * source and style, its SVG must exist, and every SVG in `diagrams/` must be named by a
 * marker, and every begin marker must have its end marker. `bridge verify` reads the same
 * view.
 */
import { bridge } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

export default defineRule({
  id: "CR-STY-06",
  severity: "error",
  title: "Diagram bridge hash current",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return bridge(unit).problems.map(({ file, line, message }) => finding(message, { file, line }));
  },
});
