/**
 * CR-QG-05 Every Serves id exists in 1.3. Applies while 1.3 is Not yet written (it defines no
 * stakeholder, so every id is unknown) and is not decided while 1.3 is written but not in
 * plugin form (CR-SET-06 reports it). A subsystem defines no goals (CR-QG-01). The owner is
 * set per Finding: a likely typo of a 1.3 id is `arc42-quality-goals`'s to fix, and the
 * message names that id; otherwise 1.3 lacks the role and `arc42-stakeholders` adds it.
 */
import { chapter, likelyTypoOf, qualityGoals, stakeholders } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-QG-05",
  severity: "error",
  title: "Every Serves id exists in 1.3",
  owner: "arc42-stakeholders",
  skipsOn: ["1.2"],
  check({ unit, finding }) {
    if (unit.record.mode === "subsystem" || chapter(unit, "1.3").availability === "not-in-form")
      return [];
    const ids = stakeholders(unit).rows.map(({ id }) => id);
    const defined = new Set(ids);
    const serves = unit.labels.text("quality-goals.serves");
    return qualityGoals(unit).definitions.flatMap(({ kind, file, block }) => {
      const field = block?.fields.serves;
      if (kind === "withdrawn" || block === null || field === undefined) return [];
      return block.serves
        .filter((stakeholder) => !defined.has(stakeholder))
        .map((stakeholder) => {
          const message = `${block.id} names \`${stakeholder}\` under ${serves}, but 1.3 defines no such stakeholder`;
          const meant = likelyTypoOf(stakeholder, ids);
          return meant === null
            ? finding(message, { file, line: field.line })
            : finding(`${message}; did you mean \`${meant}\`?`, {
                file,
                line: field.line,
                owner: { skill: "arc42-quality-goals" },
              });
        });
    });
  },
});
