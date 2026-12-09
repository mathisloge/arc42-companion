/**
 * CR-QS-01 Scenario well-formed (ADR 0010). A withdrawn scenario is a tombstone and has no
 * form to break. One Finding names everything wrong with a scenario, at its heading.
 */
import { scenarios, type Scenario } from "../../domain/index.js";
import { defineRule } from "../rule.js";

/** The fields every scenario holds, in the order the spec lists them. */
const REQUIRED = [
  "source",
  "stimulus",
  "environment",
  "artifact",
  "response",
  "measure",
  "kind",
  "state",
] as const;
const KINDS = ["usage", "change", "failure"];

type Label = (name: string) => string;

/** Whether a field holds a value. */
function written(scenario: Scenario, name: keyof Scenario["fields"]): boolean {
  const text = scenario.fields[name]?.text;
  return text !== undefined && text !== "";
}

/** What is wrong with a scenario, one phrase each. */
function problemsOf(scenario: Scenario, label: Label): string[] {
  const problems = REQUIRED.filter((name) => !written(scenario, name)).map(
    (name) => `no ${label(name)}`,
  );
  const { state, goals, kind } = scenario;
  const waits = state?.kind === "open" && state.detail !== "";
  const targeted = written(scenario, "target");
  if (!targeted && !waits) {
    problems.push(
      `no ${label("target")}, and the ${label("state")} is not open with what it waits on`,
    );
  }
  if (!written(scenario, "goal")) problems.push(`no ${label("goal")}`);
  else if (goals.length === 0) problems.push(`${label("goal")} names no quality goal`);
  else if (goals.length > 1) {
    const ids = goals.map(({ id }) => id).join(", ");
    problems.push(`${label("goal")} names ${goals.length} quality goals (${ids}), not exactly one`);
  }
  if (scenario.q42Tags.length === 0) problems.push(`no ${label("q42")} tag`);
  if (kind !== "" && !KINDS.includes(kind.toLowerCase())) {
    problems.push(
      `${label("kind")} "${kind}" is not ${KINDS.slice(0, -1).join(", ")} or ${KINDS.at(-1)}`,
    );
  }
  // A bare `open` is not an allowed value: an open scenario names what it waits on. Without a
  // Target the phrase above already says so.
  const bareOpen = state?.kind === "open" && !waits;
  const allowed = state?.kind !== null && (!bareOpen || !targeted);
  if (state !== null && state.text !== "" && !allowed) {
    problems.push(
      `${label("state")} "${state.text}" is not open: <what it waits on>, proposed, agreed or withdrawn`,
    );
  }
  return problems;
}

export default defineRule({
  id: "CR-QS-01",
  severity: "error",
  title: "Scenario well-formed",
  owner: "arc42-quality-scenarios",
  skipsOn: ["10"],
  check({ unit, finding }) {
    const chapter = scenarios(unit);
    if (chapter === null) return [];
    const label: Label = (name) => unit.labels.text(`scenario.${name}`);
    return chapter.scenarios
      .filter((scenario) => !scenario.withdrawn)
      .flatMap((scenario) => {
        const problems = problemsOf(scenario, label);
        if (problems.length === 0) return [];
        return [
          finding(`${scenario.id} is not well-formed: ${problems.join("; ")}`, {
            file: chapter.file,
            line: scenario.line,
          }),
        ];
      });
  },
});
