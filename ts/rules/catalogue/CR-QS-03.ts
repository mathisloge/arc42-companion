/**
 * CR-QS-03 One Headline scenario per ranked goal, equal to 1.2. The Headline scenario repeats
 * the Target in the goal's overview row and the Floor in its block; 1.2 owns both numbers, so
 * a change of them goes to `arc42-quality-goals`. A goal without scenarios is CR-QS-04's.
 */
import { qualityGoals, scenarios } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-QS-03",
  severity: "error",
  title: "One Headline scenario per ranked goal, equal to 1.2",
  owner: "arc42-quality-scenarios",
  skipsOn: ["10", "1.2"],
  check({ unit, finding }) {
    const chapter = scenarios(unit);
    const goals = qualityGoals(unit);
    if (chapter === null || goals === null) return [];
    const { file } = chapter;
    const label = (key: string): string => unit.labels.text(`scenario.${key}`);
    const headline = label("headline");
    const seen = new Set<number>();
    return goals.ranked.flatMap((goal) => {
      if (seen.has(goal.number)) return [];
      seen.add(goal.number);
      const headlines = chapter.scenarios.filter(
        (scenario) =>
          !scenario.withdrawn && scenario.goalNumber === goal.number && scenario.headline,
      );
      const [first, second] = headlines;
      if (first === undefined) {
        return [
          finding(`${goal.id} has no ${headline} scenario`, {
            file,
            line: chapter.goalLine(goal.number),
          }),
        ];
      }
      if (second !== undefined) {
        const names = headlines.map((scenario) => scenario.id).join(", ");
        return [
          finding(`${goal.id} has more than one ${headline} scenario: ${names}`, {
            file,
            line: second.fields.headline?.line ?? second.line,
          }),
        ];
      }
      const lead = `${goal.id} ${headline} scenario ${first.id}`;
      const checks = [
        { key: "target", wanted: goal.row?.target ?? null },
        { key: "floor", wanted: goal.floor?.text ?? null },
      ] as const;
      return checks.flatMap(({ key, wanted }) => {
        if (wanted === null || wanted === "") return [];
        const field = first.fields[key];
        const written = field?.text ?? "";
        if (written === wanted) return [];
        const problem =
          written === "" ? `has no ${label(key)}` : `has the ${label(key)} "${written}"`;
        return [
          finding(`${lead} ${problem}, 1.2 has "${wanted}"`, {
            file,
            line: field?.line ?? first.line,
          }),
        ];
      });
    });
  },
});
