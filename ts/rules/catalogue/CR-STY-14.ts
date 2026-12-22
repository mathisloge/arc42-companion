/**
 * CR-STY-14 One label per key in a unit.
 *
 * A key is an element's own key, whatever container it sits in; an element without a label
 * shows its key and is not compared. A port is compared like a shape, by its key with `if-`. Keys are compared across diagrams only, as the rule
 * says ("in two diagrams"): inside one diagram D2 scopes a key by its container, so
 * `checkout.step` and `refund.step` are different elements (as are the quality tree's
 * `subsystem-<name>` nodes under different goals).
 */
import { diagrams } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

export default defineRule({
  id: "CR-STY-14",
  severity: "warning",
  title: "One label per key in a unit",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    const first = new Map<string, { label: string; at: string; diagram: number }>();
    return diagrams(unit).d2.flatMap(({ diagram, labels }, index) => {
      const local = new Map<string, { label: string; line: number }>();
      for (const { line, key, label } of labels) {
        if (!local.has(key)) local.set(key, { label, line });
      }
      return [...local].flatMap(([key, { label, line }]) => {
        const seen = first.get(key);
        if (seen === undefined) {
          const { file, line: where } = diagram.source.at(line);
          first.set(key, { label, at: `${file}:${where}`, diagram: index });
          return [];
        }
        if (seen.diagram === index || seen.label === label) return [];
        return [
          finding(
            `key "${key}" is labelled "${label}" here and "${seen.label}" in ${seen.at}`,
            diagram.source.at(line),
          ),
        ];
      });
    });
  },
});
