/** CR-STK-01 Stakeholder ids unique and slug-form. */
import { isSlug, stakeholders } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-STK-01",
  severity: "error",
  title: "Stakeholder ids unique and slug-form",
  owner: "arc42-stakeholders",
  skipsOn: ["1.3"],
  check({ unit, finding }) {
    const { section, rows } = stakeholders(unit);
    if (section === null) return [];
    const defined = new Map<string, number>(); // id → the line of its first row
    return rows.flatMap(({ id, line }) => {
      const first = defined.get(id);
      let problem: string | null = null;
      if (id === "") problem = "stakeholder row has no id";
      else if (!isSlug(id)) {
        problem = `stakeholder id \`${id}\` is not a lowercase kebab-case slug`;
      } else if (first !== undefined) {
        problem = `stakeholder id \`${id}\` is already defined at line ${first}`;
      }
      if (first === undefined) defined.set(id, line);
      return problem === null ? [] : [finding(problem, { file: section.file, line })];
    });
  },
});
