/**
 * CR-STY-22 No layout hack: a shape placed or sized by hand (`top`, `left`, `width`,
 * `height`, or `near` naming another shape). `near` with one of D2's fixed positions
 * (`top-center`, …) is no hack. Under `elk` or `dagre`, a TALA-only keyword is named as
 * such, since `d2 validate` is silent about it.
 */
import { diagrams } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

/**
 * The keywords only TALA reads, for the target D2 version; `direction` only on a board other
 * than the root (d2lang.com/tour/layouts: the other engines set it globally only).
 */
const TALA_ONLY_KEYWORDS = new Set(["top", "left", "near", "direction"]);
const SIZES = new Set(["width", "height"]);
const NEAR_POSITIONS = new Set(
  (
    "top-left top-center top-right center-left center-right bottom-left bottom-center " +
    "bottom-right outside-top-left outside-top-center outside-top-right outside-left-center " +
    "outside-right-center outside-bottom-left outside-bottom-center outside-bottom-right " +
    "border-top-left border-top-center border-top-right border-left-center " +
    "border-right-center border-bottom-left border-bottom-center border-bottom-right center"
  ).split(" "),
);

export default defineRule({
  id: "CR-STY-22",
  severity: "warning",
  title: "No layout hack",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return diagrams(unit).drawn.flatMap(({ diagram, board, settings }) => {
      const engine = board.layoutEngine ?? "dagre";
      return settings.flatMap(({ line, element, key, value }) => {
        let message: string;
        if (key === "top" || key === "left") {
          message = `"${key}" places "${element}" by hand; let the layout engine place it`;
        } else if (SIZES.has(key)) {
          message = `"${key}" sizes "${element}" by hand; let the layout engine size it`;
        } else if (key === "near" && !NEAR_POSITIONS.has(value)) {
          message =
            `"near: ${value}" places "${element}" by hand next to another shape; ` +
            "let the layout engine place it";
        } else if (key === "direction" && element !== "" && engine !== "tala") {
          message = `"direction" sets the direction inside "${element}" alone`;
        } else {
          return [];
        }
        if (engine !== "tala" && TALA_ONLY_KEYWORDS.has(key))
          message += `; only TALA reads it, ${engine} ignores it`;
        return [finding(message, diagram.source.at(line))];
      });
    });
  },
});
