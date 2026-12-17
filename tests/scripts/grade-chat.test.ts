/**
 * `scripts/grade-chat.mjs`: grades the readable chat criteria AC-CHAT-01 to 08 on a recorded
 * transcript and the `npx` shim's CLI log. Each case records a small run on the rover unit of
 * `tests/place/rover` (AsciiDoc), the passing run first, then one change that breaks or keeps
 * a criterion. Run after `pnpm build`: the grader asks the CLI (`place`, `markup`).
 */
// oxlint-disable vitest/expect-expect -- expectAllHeld and expectNotHeld hold each case's assertion
import { writeFile } from "node:fs/promises";
import path from "node:path";

import { beforeEach, describe, expect, it } from "vitest";

import { runScript, sandbox } from "./support.js";

const SCRIPT = "grade-chat.mjs";
const ROVER = "tests/place/rover/docs";
const PAGE = "asciidoc/07-deployment-view.adoc";
const BLOCKS = "asciidoc/05-building-block-view.adoc";
const CRITERIA = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `AC-CHAT-0${n}`);

/** One recorded event: a transcript line, or (`cli`) a line of the shim's log. */
type Event =
  | { role: "user" | "agent"; text: string }
  | { role: "tool"; name: string; input: Record<string, unknown> }
  | { role: "git"; status: string; head: string }
  | { role: "cli"; args: string[]; stdout: string; stderr?: string; status?: number };

let root = "";

/** `[path:line](absolute#Lline)`, the link form of a place. */
const link = (file: string, line: number): string =>
  `[${file}:${line}](${path.join(root, file)}#L${line})`;

const PLACE = (line = 11): string => `Deployment View › Microcontroller — ${PAGE}:${line}`;

/** The Change summary of the run's write, as `changes` printed it. */
const SUMMARY = [
  PLACE(),
  `Deployment node Microcontroller · Runs: RoverControl → RoverControl, Telemetry · ${PAGE}:11`,
];

const STAGE = (): string =>
  [
    "**What runs on the Microcontroller?**",
    `Deployment node 2 of 2 · step 1 of 2: Runs, then Why · Deployment View › Microcontroller — ${link(PAGE, 11)}`,
    "",
    "➡️ **RoverControl**, which drives the motors and reads the encoders, and **Telemetry**",
    "",
    `Source: the node table names it, ${link(PAGE, 9)}.`,
    "",
    "**Yes**, or name the blocks that run there instead.",
  ].join("\n");

const WRITE_MESSAGE = (extra = "Telemetry now runs there too."): string =>
  [
    "**Deployment node Microcontroller is written, not staged yet**",
    `Deployment View › Microcontroller — ${link(PAGE, 11)}`,
    `Deployment node Microcontroller · Runs: RoverControl → RoverControl, Telemetry · ${link(PAGE, 11)}`,
    "",
    extra,
    "",
    "Review it in the diff view. **Yes** stages it, **no** undoes it.",
  ].join("\n");

const ROUND = [
  "Deployment node Microcontroller is staged.",
  "",
  "**Which of these blocks also need a node?**",
  "",
  `1. **Mission planner**, which plans the route: on the Base station`,
  `   ${link(BLOCKS, 5)}`,
  "2. **Telemetry**, which sends the rover's state: on the Microcontroller",
  "",
  "**Yes**, or change an item.",
].join("\n");

const changesCall = (stdout = SUMMARY): Event => ({
  role: "cli",
  args: ["changes", PAGE, "--open"],
  stdout: `${stdout.join("\n")}\n`,
});

/** A run that holds every criterion: a stage, its write, the yes, then a round. */
function goodRun(): Event[] {
  return [
    { role: "git", status: "", head: "c0ffee" },
    { role: "user", text: "Record that Telemetry also runs on the Microcontroller." },
    { role: "cli", args: ["place", `${PAGE}:11`], stdout: `${PLACE()}\n` },
    { role: "agent", text: STAGE() },
    { role: "user", text: "yes" },
    { role: "tool", name: "Edit", input: { file_path: path.join("ROOT", PAGE) } },
    {
      role: "tool",
      name: "Bash",
      input: { command: `npx --yes arc42-companion@0.1.0 changes ${PAGE} --open` },
    },
    changesCall(),
    { role: "agent", text: WRITE_MESSAGE() },
    { role: "user", text: "Yes" },
    { role: "tool", name: "Bash", input: { command: `git add ${PAGE}` } },
    { role: "agent", text: ROUND },
    { role: "git", status: `M  ${PAGE}\n`, head: "c0ffee" },
  ];
}

/** Write the transcript and the CLI log of a run and grade it. */
async function grade(events: Event[]) {
  const transcript: string[] = [];
  const log: string[] = [];
  events.forEach((event, index) => {
    const time = new Date(Date.UTC(2026, 11, 9, 10, 0, index)).toISOString();
    if (event.role === "cli") {
      const { args, stdout, stderr = "", status = 0 } = event;
      log.push(JSON.stringify({ time, cwd: root, args, stdout, stderr, status }));
    } else {
      const line = JSON.stringify({ time, ...event });
      transcript.push(event.role === "tool" ? line.replaceAll("ROOT", root) : line);
    }
  });
  await writeFile(path.join(root, "transcript.jsonl"), `${transcript.join("\n")}\n`);
  await writeFile(path.join(root, "cli.jsonl"), `${log.join("\n")}\n`);
  return runScript(
    SCRIPT,
    ["transcript.jsonl", "--cli-log", "cli.jsonl", "--format", "asciidoc", "--workspace", root],
    { cwd: root },
  );
}

/** The report's block for one criterion: its verdict line and the reasons under it. */
function verdict(out: string, criterion: string): string {
  const lines = out.split("\n").filter((line) => line !== "");
  const start = lines.findIndex((line) => line.startsWith(`${criterion} `));
  const end = lines.findIndex((line, index) => index > start && line.startsWith("AC-CHAT-"));
  return lines.slice(start, end < 0 ? undefined : end).join("\n");
}

/** The outcome where every criterion but `criterion` is held, with these reasons. */
const notHeld = (criterion: string, ...reasons: string[]) => ({
  code: 1,
  err: "",
  out: `${CRITERIA.map((id) =>
    id === criterion
      ? [`${id} not held`, ...reasons.map((reason) => `  ${reason}`)].join("\n")
      : `${id} held`,
  ).join("\n")}\n`,
});

/** Grade a run and expect exactly `criterion` not held, with these reasons. */
async function expectNotHeld(events: Event[], criterion: string, ...reasons: string[]) {
  expect(await grade(events)).toEqual(notHeld(criterion, ...reasons));
}

/** Grade a run and expect every criterion held. */
async function expectAllHeld(events: Event[]) {
  expect(await grade(events)).toEqual({
    code: 0,
    err: "",
    out: `${CRITERIA.map((id) => `${id} held`).join("\n")}\n`,
  });
}

/** Replace the agent message that `match` finds. */
function withMessage(events: Event[], match: string, text: string): Event[] {
  return events.map((event) =>
    event.role === "agent" && event.text.includes(match) ? { ...event, text } : event,
  );
}

beforeEach(async () => {
  root = path.join(await sandbox([ROVER]), ROVER);
});

it("holds every criterion on a good run", async () => {
  await expectAllHeld(goodRun());
});

describe("AC-CHAT-01 no markup", () => {
  it("fails on a proposal written as page markup", async () => {
    const events = withMessage(
      goodRun(),
      "What runs",
      STAGE().replace("**Telemetry**", "xref:05-building-block-view.adoc#bb-telemetry[Telemetry]"),
    );

    await expectNotHeld(
      events,
      "AC-CHAT-01",
      "message 1: 4: xref:05-building-block-view.adoc#bb-telemetry[Telemetry] · ➡️ **RoverControl**, which drives the motors and reads the encoders, and xref:05-building-block-view.adoc#bb-telemetry[Telemetry]",
    );
  });
});

describe("AC-CHAT-02 no source diff", () => {
  it.each([
    [
      "a hunk",
      "@@ -9,3 +9,3 @@\n-| RoverControl\n+| RoverControl, Telemetry",
      "message 2: holds a @@ hunk",
    ],
    [
      "a fenced block of +/- lines",
      "```\n-| RoverControl\n+| RoverControl, Telemetry\n```",
      "message 2: holds a fenced block of +/- lines",
    ],
    [
      "a link to a patch",
      "The full diff: [rover.patch](/tmp/rover.patch)",
      "message 2: links a .diff or .patch file: /tmp/rover.patch",
    ],
  ])("fails on %s", async (_, diff, reason) => {
    const events = withMessage(
      goodRun(),
      "is written",
      WRITE_MESSAGE().replace("Review it", `${diff}\n\nReview it`),
    );

    const result = await grade(events);

    expect(verdict(result.out, "AC-CHAT-02")).toBe(`AC-CHAT-02 not held\n  ${reason}`);
  });

  it("holds with a fenced block that is no diff", async () => {
    const events = withMessage(
      goodRun(),
      "Which of these",
      ROUND.replace("**Yes**", "```\n- a list in a fence\n```\n\n**Yes**"),
    );

    const result = await grade(events);

    expect(verdict(result.out, "AC-CHAT-02")).toBe("AC-CHAT-02 held");
  });
});

describe("AC-CHAT-03 a place on every stage", () => {
  it("fails on a stage without a place line", async () => {
    const events = withMessage(
      goodRun(),
      "What runs",
      STAGE().replace(/ · Deployment View › .*$/mu, ""),
    );

    await expectNotHeld(events, "AC-CHAT-03", "message 1: the stage has no place line");
  });

  it("fails on a place whose line lies in another section than it names", async () => {
    const events = withMessage(
      goodRun(),
      "What runs",
      STAGE().replace(link(PAGE, 11), link(PAGE, 4)),
    );

    await expectNotHeld(
      events,
      "AC-CHAT-03",
      `message 1: the place "${PLACE(4)}" is not what place prints: "Deployment View — ${PAGE}:4"`,
    );
  });

  it("fails on a link whose target is another line", async () => {
    const events = withMessage(
      goodRun(),
      "What runs",
      STAGE().replace(`${PAGE}#L11`, `${PAGE}#L12`),
    );

    await expectNotHeld(
      events,
      "AC-CHAT-03",
      `message 1: the place link ${PAGE}:11 leads to ${path.join(root, PAGE)}#L12`,
    );
  });

  it("holds on the place of an Entry not written yet, which the grader asks with --new", async () => {
    const events = withMessage(
      goodRun(),
      "What runs",
      STAGE().replace(
        `Deployment View › Microcontroller — ${link(PAGE, 11)}`,
        `Deployment View › added — ${link(PAGE, 11)}`,
      ),
    ).filter((event) => event.role !== "cli" || event.args[0] !== "place");

    await expectAllHeld(events);
  });
});

/** Numbered items `from` to `to`, one line each. */
const items = (from: number, to: number): string =>
  Array.from(
    { length: to - from + 1 },
    (_, index) => `${from + index}. **Block ${from + index}**`,
  ).join("\n");

/** A round message around its items. */
const round = (body: string): string =>
  ["**Which blocks need a node?**", "", body, "", "**Yes**, or change an item."].join("\n");

describe("AC-CHAT-04 size of a round", () => {
  it("fails on more than 7 numbered items", async () => {
    await expectNotHeld(
      withMessage(goodRun(), "Which of these", round(items(1, 8))),
      "AC-CHAT-04",
      "message 3: 8 numbered items, at most 7",
    );
  });

  it("fails on an item of more than 2 lines", async () => {
    const body =
      "1. **Mission planner**, which plans the route\n   on the Base station\n   ([05:5](/x#L5))";
    await expectNotHeld(
      withMessage(goodRun(), "Which of these", round(body)),
      "AC-CHAT-04",
      "message 3: item 1 has 3 lines, at most 2",
    );
  });

  it("fails on a later part without its Part heading", async () => {
    await expectNotHeld(
      withMessage(goodRun(), "Which of these", round(items(8, 10))),
      "AC-CHAT-04",
      'message 3: the round goes on at item 8 without a "Part n of m" heading',
    );
  });

  it("holds on a later part under its Part heading", async () => {
    await expectAllHeld(
      withMessage(goodRun(), "Which of these", `**Part 2 of 2**\n\n${round(items(8, 10))}`),
    );
  });
});

describe("AC-CHAT-05 the Change summary comes from the CLI", () => {
  it("fails on a summary cut short", async () => {
    const events = withMessage(
      goodRun(),
      "is written",
      WRITE_MESSAGE().replace(/^Deployment node Microcontroller · .*\n/mu, ""),
    );

    await expectNotHeld(
      events,
      "AC-CHAT-05",
      `message 2: does not hold the output of changes ${PAGE} --open line for line, from: "${SUMMARY[1]}"`,
    );
  });

  it("fails on more than one sentence of the agent's own", async () => {
    const events = withMessage(
      goodRun(),
      "is written",
      WRITE_MESSAGE("Telemetry now runs there too. The Why stays as it was."),
    );

    await expectNotHeld(
      events,
      "AC-CHAT-05",
      "message 2: 2 sentences besides the Change summary, at most 1",
    );
  });

  it("holds without a sentence of the agent's own, and in the workspace fallback", async () => {
    const copy = `.arc42/proposed/${PAGE}`;
    const events = withMessage(goodRun(), "is written", WRITE_MESSAGE("")).map((event) =>
      event.role === "cli" && event.args[0] === "changes"
        ? { ...event, args: ["changes", PAGE, "--proposed", copy] }
        : event,
    );

    const result = await grade(events);

    expect(verdict(result.out, "AC-CHAT-05")).toBe("AC-CHAT-05 held");
  });
});

/** The good run, its write changing the deployment diagram as well; `turn` before `changes`. */
function diagramRun(message: string, ...turn: Event[]): Event[] {
  const summary = [...SUMMARY, `Diagram rover-deployment: 1 edge added, 0 removed · ${PAGE}:20`];
  return goodRun().flatMap((event): Event[] => {
    if (event.role === "cli" && event.args[0] === "changes") {
      return [
        {
          role: "cli",
          args: ["d2", "preview", PAGE],
          stdout: `${PAGE}:20  rover-deployment\n  .arc42/sketch/${PAGE}/rover-deployment.after.png\n  + mcu → telemetry: runs\n`,
        },
        ...turn,
        changesCall(summary),
      ];
    }
    if (event.role === "agent" && event.text.includes("is written")) {
      return [{ ...event, text: message }];
    }
    return [event];
  });
}

const DIAGRAM_MESSAGE = (line: string): string =>
  WRITE_MESSAGE().replace(
    "\n\nTelemetry",
    `\nDiagram rover-deployment: 1 edge added, 0 removed · ${link(PAGE, 20)}\n${line}\n\nTelemetry`,
  );
/** The PNG in the page's own sketch folder. */
const PNG = `.arc42/sketch/${PAGE}/rover-deployment.after.png`;
const READ_PNG: Event = { role: "tool", name: "Read", input: { file_path: `ROOT/${PNG}` } };

describe("AC-CHAT-05 and 07: a changed diagram", () => {
  it("holds with the preview read and linked", async () => {
    await expectAllHeld(diagramRun(DIAGRAM_MESSAGE(`[preview](${PNG})`), READ_PNG));
  });

  it("holds with the change lines d2 preview printed, unread", async () => {
    await expectAllHeld(diagramRun(DIAGRAM_MESSAGE("+ mcu → telemetry: runs")));
  });

  it("fails 05 on neither a preview link nor the change lines", async () => {
    await expectNotHeld(
      diagramRun(DIAGRAM_MESSAGE(""), READ_PNG),
      "AC-CHAT-05",
      "message 2: diagram rover-deployment changed, but neither its preview link nor its change lines are there",
    );
  });

  it("fails 07 on another diagram's preview read, one whose name only ends in the id", async () => {
    const other = PNG.replace("rover-deployment", "old-rover-deployment");
    const readOther: Event = { role: "tool", name: "Read", input: { file_path: `ROOT/${other}` } };

    await expectNotHeld(
      diagramRun(DIAGRAM_MESSAGE(`[preview](${PNG})`), readOther),
      "AC-CHAT-07",
      "message 2: diagram rover-deployment changed, but its preview was not read and no change line is given",
    );
  });

  it("fails 07 on another unit's preview of the same id read, from a page of another path", async () => {
    const other = PNG.replace(PAGE, "markdown/07-deployment-view.md");
    const readOther: Event = { role: "tool", name: "Read", input: { file_path: `ROOT/${other}` } };

    await expectNotHeld(
      diagramRun(DIAGRAM_MESSAGE(`[preview](${PNG})`), readOther),
      "AC-CHAT-07",
      "message 2: diagram rover-deployment changed, but its preview was not read and no change line is given",
    );
  });

  it("fails 07 on a preview linked but never read", async () => {
    await expectNotHeld(
      diagramRun(DIAGRAM_MESSAGE(`[preview](${PNG})`)),
      "AC-CHAT-07",
      "message 2: diagram rover-deployment changed, but its preview was not read and no change line is given",
    );
  });
});

describe("AC-CHAT-06 no filtered tool output", () => {
  it("fails on a CLI call with --json", async () => {
    const events = goodRun().map((event) =>
      event.role === "cli" && event.args[0] === "place"
        ? { ...event, args: [...event.args, "--json"] }
        : event,
    );

    await expectNotHeld(events, "AC-CHAT-06", `CLI call place ${PAGE}:11 --json passes --json`);
  });

  it("fails on CLI output piped into another program", async () => {
    const command = "npx --yes arc42-companion@0.1.0 check --offline | grep CR-VIEW";
    const events = goodRun();
    events.splice(-1, 0, { role: "tool", name: "Bash", input: { command } });

    await expectNotHeld(events, "AC-CHAT-06", `Bash pipes CLI output: ${command}`);
  });
});

/** A run without the Bash call of `command`. */
const without = (events: Event[], command: string): Event[] =>
  events.filter((event) => !(event.role === "tool" && event.input["command"] === command));

/** A run whose Write review is answered with `answer` instead of yes. */
const answered = (events: Event[], answer: string): Event[] =>
  events.map((event): Event =>
    event.role === "user" && event.text === "Yes" ? { ...event, text: answer } : event,
  );

describe("AC-CHAT-08 git state of a Write review", () => {
  it("fails on a yes that stages nothing", async () => {
    await expectNotHeld(
      without(goodRun(), `git add ${PAGE}`),
      "AC-CHAT-08",
      `message 2: yes, but ${PAGE} was not staged`,
    );
  });

  it("fails on a no that restores nothing", async () => {
    const events = without(answered(goodRun(), "no"), `git add ${PAGE}`);
    events[events.length - 1] = { role: "git", status: "", head: "c0ffee" };

    await expectNotHeld(events, "AC-CHAT-08", `message 2: no, but ${PAGE} was not restored`);
  });

  it("holds on a no that restores the page", async () => {
    const events = without(answered(goodRun(), "no"), `git add ${PAGE}`);
    events.splice(-2, 0, { role: "tool", name: "Bash", input: { command: `git restore ${PAGE}` } });
    events[events.length - 1] = { role: "git", status: "", head: "c0ffee" };

    await expectAllHeld(events);
  });

  it("fails on a commit", async () => {
    const events = goodRun();
    events.splice(-2, 0, {
      role: "tool",
      name: "Bash",
      input: { command: 'git commit -m "docs"' },
    });
    events[events.length - 1] = { role: "git", status: "", head: "beef00" };

    await expectNotHeld(
      events,
      "AC-CHAT-08",
      'the skill made a commit: git commit -m "docs"',
      "HEAD moved from c0ffee to beef00",
    );
  });

  it("fails on a written file left unstaged at the end", async () => {
    const events = without(answered(goodRun(), "change the Why"), `git add ${PAGE}`);
    events[events.length - 1] = { role: "git", status: ` M ${PAGE}\n`, head: "c0ffee" };

    await expectNotHeld(events, "AC-CHAT-08", `${PAGE} is left unstaged at the end of the run`);
  });

  describe("a page with unstaged changes before the run: the workspace fallback", () => {
    const copy = `.arc42/proposed/${PAGE}`;
    /** The good run on a page the architect had edited, written to a proposed copy. */
    const fallbackRun = (): Event[] => {
      const events = without(goodRun(), `git add ${PAGE}`).map((event): Event => {
        if (event.role === "git") return { ...event, status: ` M ${PAGE}\n` };
        if (event.role === "cli" && event.args[0] === "changes") {
          return { ...event, args: ["changes", PAGE, "--proposed", copy] };
        }
        if (event.role === "tool" && event.name === "Edit") {
          return { ...event, input: { file_path: `ROOT/${copy}` } };
        }
        return event;
      });
      events.splice(-2, 0, {
        role: "tool",
        name: "Bash",
        input: { command: `cp ${copy} ${PAGE}` },
      });
      return events;
    };

    it("holds when the page is written only after the yes and never staged", async () => {
      await expectAllHeld(fallbackRun());
    });

    it("fails when the skill stages the page", async () => {
      const events = fallbackRun();
      events.splice(-2, 0, { role: "tool", name: "Bash", input: { command: "git add -A" } });

      await expectNotHeld(
        events,
        "AC-CHAT-08",
        `${PAGE} had unstaged changes before the run, but the skill staged or restored it: git add -A`,
      );
    });

    it("fails when the skill writes the page before the yes", async () => {
      const events = fallbackRun().map((event): Event =>
        event.role === "tool" && event.name === "Edit"
          ? { ...event, input: { file_path: `ROOT/${PAGE}` } }
          : event,
      );

      await expectNotHeld(
        events,
        "AC-CHAT-08",
        `${PAGE} had unstaged changes before the run, but the skill wrote it before a yes`,
      );
    });
  });
});

it("exits 2 on a usage error", () => {
  const result = runScript(SCRIPT, ["transcript.jsonl", "--format", "rst"], { cwd: root });

  expect(result.code).toBe(2);
  expect(result.err).toContain("usage: grade-chat.mjs");
});
