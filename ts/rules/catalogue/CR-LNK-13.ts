/**
 * CR-LNK-13 AsciiDoc cross references resolve on their page. Asciidoctor resolves a cross
 * reference without a page part only within the document it renders, so one whose id its
 * document does not define is a dead link: reported at the reference, naming the page that
 * defines the id and the link to write instead, or that the anchor does not exist. A
 * document with an include the check cannot resolve is not decided; Markdown pages hold no
 * such reference.
 */
import { unresolvedReferences } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

export default defineRule({
  id: "CR-LNK-13",
  severity: "error",
  title: "AsciiDoc cross references resolve on their page",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return unresolvedReferences(unit).map(({ file, line, id, elsewhere }) =>
      finding(
        elsewhere === null
          ? `Anchor \`${id}\` does not exist.`
          : `Anchor \`${id}\` is on \`${elsewhere.page}\`, not on this page: write \`${elsewhere.link}\`.`,
        { file, line },
      ),
    );
  },
});
