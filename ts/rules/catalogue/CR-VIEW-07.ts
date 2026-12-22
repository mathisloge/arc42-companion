/**
 * CR-VIEW-07 Context edges agree with Input and Output. An edge from a partner to the
 * subject (or into it) stands for Input, an edge from the subject to the partner for Output;
 * a two-way edge counts for both directions, an undirected edge for neither. Nothing is
 * decided without one subject in the context diagram, nor from an interface table with the
 * column Started by, whose Input and Output say nothing about who starts.
 */
import { context } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-VIEW-07",
  severity: "warning",
  title: "Context edges agree with Input and Output",
  owner: "arc42-views",
  skipsOn: ["3"],
  check({ unit, finding }) {
    const chapter = context(unit);
    const subject = chapter?.subject ?? null;
    if (chapter === null || subject === null) return [];
    const { name } = subject;
    const hasEdge = (partner: string, inbound: boolean): boolean =>
      subject.arrow(partner, inbound) !== null;
    return chapter.interfaces.rows.flatMap(({ former, partner: { key }, line, input, output }) => {
      if (!former || key === null) return [];
      const where = { file: chapter.file, line };
      return [
        { field: "Input", text: input.text, from: key, to: name, inbound: true },
        { field: "Output", text: output.text, from: name, to: key, inbound: false },
      ].flatMap(({ field, text, from, to, inbound }) => {
        const drawn = hasEdge(key, inbound);
        if (text !== "" && !drawn)
          return [
            finding(
              `partner "${key}" has an ${field}, but the context diagram has no edge from "${from}" to "${to}"`,
              where,
            ),
          ];
        if (text === "" && drawn)
          return [
            finding(
              `partner "${key}" has no ${field}, but the context diagram has an edge from "${from}" to "${to}"`,
              where,
            ),
          ];
        return [];
      });
    });
  },
});
