/**
 * CR-STY-13 Every diagram link has a text link next to the diagram.
 *
 * "Next to the diagram" is the diagram's section of the page: a text link there (Markdown
 * `[text](target)`, an AsciiDoc link or xref macro) must lead to the same target. A bare URL
 * or a link inside a diagram is no text link.
 */
import { diagrams } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

export default defineRule({
  id: "CR-STY-13",
  severity: "warning",
  title: "Every diagram `link` has a text link",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return diagrams(unit).d2.flatMap(({ diagram, links, textLinksAround }) =>
      links
        .filter(({ target }) => !textLinksAround.includes(target))
        .map(({ line, target }) =>
          finding(
            `the link to ${target} has no text link next to the diagram`,
            diagram.source.at(line),
          ),
        ),
    );
  },
});
