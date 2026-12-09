/**
 * CR-BP-08 Structure dump of code identifiers: a list or a single-column table whose every
 * item is only a code identifier or a path, a listing the code can regenerate.
 */
import { listings } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

/** A listing of at least this many items counts as a dump. */
const MIN_ITEMS = 8;

export default defineRule({
  id: "CR-BP-08",
  severity: "info",
  title: "Structure dump of code identifiers",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return listings(unit).flatMap(({ kind, page, line, items }) =>
      items.length >= MIN_ITEMS && items.every(({ identifier }) => identifier)
        ? [
            finding(
              `a ${kind} of ${items.length} code identifiers or paths with no other word: a listing the code can regenerate`,
              { file: page, line },
            ),
          ]
        : [],
    );
  },
});
