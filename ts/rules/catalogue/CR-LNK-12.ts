/**
 * CR-LNK-12 Chapter 9 links every ADR page. With an ADR folder, every ADR page must be
 * linked from chapter 9, with or without its `#adr-<n>` fragment; found at the page's title.
 * Skipped while chapter 9 is Not yet written. An ADR missing from the index is still read.
 */
import { decisions } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-LNK-12",
  severity: "warning",
  title: "Chapter 9 links every ADR page",
  owner: "arc42-decisions",
  skipsOn: ["9"],
  check({ unit, finding }) {
    return (decisions(unit)?.adrPages ?? []).flatMap(({ file, line, linked }) =>
      linked
        ? []
        : [finding(`ADR page ${file} is not linked from the chapter 9 page`, { file, line })],
    );
  },
});
