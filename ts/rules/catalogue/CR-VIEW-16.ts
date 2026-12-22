/**
 * CR-VIEW-16 `via` names a known interface (ADR 0023): in a View chapter, the text after the
 * last `via` of an edge or message label, without the technology in parentheses, is an
 * interface name of the unit. Not decided while chapter 3 or 5 is Not yet written or not in
 * plugin form.
 */
import { edgeName, interfaceMentions } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

export default defineRule({
  id: "CR-VIEW-16",
  severity: "warning",
  title: "`via` names a known interface",
  owner: OWNER_OF_THE_PAGE,
  skipsOn: ["3", "5"],
  check({ unit, finding }) {
    return interfaceMentions(unit)
      .filter(({ known }) => known === false)
      .map(({ edge, name, file, line }) =>
        finding(
          name === ""
            ? `edge "${edgeName(edge)}" names nothing after via, which is reserved for the name of an interface`
            : `edge "${edgeName(edge)}" names "${name}" after via: no Interface cell of chapter 3 or of the level-1 Interfaces table holds that name`,
          { file, line },
        ),
      );
  },
});
