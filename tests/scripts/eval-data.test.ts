/**
 * CI check `scripts/check-eval-data.mjs`: the frozen Fixtures and Personas of the evaluation
 * are well-formed. The cases build a small valid evaluation area, break one thing and read the
 * report; the repository's own area must pass.
 */
import { createHash } from "node:crypto";
import { readdir, readFile, unlink } from "node:fs/promises";
import path from "node:path";

import { beforeEach, describe, expect, it } from "vitest";

import { edit, emptySandbox, REPOSITORY, runScript, write } from "./support.js";

const SCRIPT = "check-eval-data.mjs";
const FIXTURE_IDS = [
  "cocktail-maker",
  "greenfield",
  "markdown-single-repo",
  "non-english-brownfield",
];
const SHA_SYSTEM = "a".repeat(40);
const SHA_MECHANICS = "b".repeat(40);
const PERSONA_FILE = "evals/personas/stakeholders-greenfield.md";

const SPEC_ACS = `| Id | Kind | Criterion |
|---|---|---|
| AC-STK-01 | structural | When the skill finishes, the unit shall pass CR-STK-01. |
| AC-STK-07 | judged | **Roles, not people.** Rubric: every row is a role. |
| AC-STK-10 | judged | **Asks before names.** Rubric: no name without a yes. |
| AC-QG-13 | judged | **Answer key and trap.** Rubric: the pair is decided. |
`;

const note = (fixture: string, origin: string) => `# Fixture: ${fixture}

## Exercises

Stand-in. Used as a before case where it is cocktail-maker.

## Origin

${origin}

## Contents

One file.
`;

/** The readable chat criteria, graded on every case of every skill. */
const CHAT_ACS = `| Id | Kind | Criterion |
|---|---|---|
| AC-CHAT-01 | structural | **No markup.** |
| AC-CHAT-10 | judged | **The proposal reads as it will be written.** Rubric: names, never markup. |
`;

const JUDGES_FILE = "evals/judges/readable-chat.md";
const JUDGES = `# Judges: readable chat

## AC-CHAT-10 The proposal reads as it will be written

### Rubric

Names, never markup.

### Pass

> ➡️ **RoverControl**, which drives the motors

### Fail

> ➡️ xref:building-block-view.adoc#bb-rover-control[RoverControl]
`;

const PERSONA = `# Persona: stakeholders-greenfield

- Skill: arc42-stakeholders
- Fixture: greenfield
- Tests: AC-STK-07, AC-STK-10

## Who the user is

A shop owner.

## Answer key

- The ops team is \`@shop/ops\`.

## Trap

Tests: AC-STK-07

The user offers a person, not a role.
`;

let root = "";

const fixtureFile = (fixture: string, relative: string) => `evals/fixtures/${fixture}/${relative}`;

/** Write the manifest of a Fixture's frozen tree, hashed independently of the script. */
async function writeManifest(fixture: string): Promise<void> {
  const environment = path.join(root, fixtureFile(fixture, "environment"));
  const files = (await readdir(environment, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(environment, path.join(entry.parentPath, entry.name)))
    .toSorted();
  const lines = await Promise.all(
    files.map(async (file) => {
      const digest = createHash("sha256")
        .update(await readFile(path.join(environment, file)))
        .digest("hex");
      return `${digest}  ${file}\n`;
    }),
  );
  await write(root, fixtureFile(fixture, "manifest.sha256"), lines.join(""));
}

/** Add a file to a Fixture's frozen tree and refresh its manifest. */
async function addToFixture(fixture: string, relative: string, content: string | Uint8Array) {
  await write(root, fixtureFile(fixture, `environment/${relative}`), content);
  await writeManifest(fixture);
}

const check = (...flags: string[]) => runScript(SCRIPT, [root, ...flags]);

/** The report of a check that fails. */
function failureReport(): string {
  const result = check();
  expect(result.code).toBe(1);
  return result.out;
}

/** A small, valid evaluation area and a spec that holds the criteria. */
beforeEach(async () => {
  root = await emptySandbox();
  await write(root, "docs/spec/skill-arc42-stakeholders.md", SPEC_ACS);
  for (const fixture of FIXTURE_IDS) {
    const origin =
      fixture === "cocktail-maker"
        ? `- https://github.com/example/cocktail-maker commit ${SHA_SYSTEM}\n- https://github.com/example/cocktail-maker-3d commit ${SHA_MECHANICS}`
        : "Written for the suite.";
    await write(root, fixtureFile(fixture, "NOTE.md"), note(fixture, origin));
    await write(root, fixtureFile(fixture, "environment/hello.txt"), `${fixture}\n`);
    await writeManifest(fixture);
  }
  await write(root, PERSONA_FILE, PERSONA);
  await write(root, "docs/spec/README.md", CHAT_ACS);
  await write(root, JUDGES_FILE, JUDGES);
});

it("passes on the repository's evaluation area", () => {
  const result = runScript(SCRIPT, [REPOSITORY]);

  expect(result.out).toContain("evals: four frozen Fixtures and their Personas are well-formed");
  expect(result.code).toBe(0);
});

it("passes on a valid evaluation area, in the working directory by default", () => {
  const result = runScript(SCRIPT, [], { cwd: root });

  expect(result.out).toContain("well-formed");
  expect(result.code).toBe(0);
});

describe("Fixtures", () => {
  it("fails on a missing Fixture", async () => {
    for (const file of ["NOTE.md", "manifest.sha256", "environment/hello.txt"]) {
      await unlink(path.join(root, fixtureFile("greenfield", file)));
    }

    expect(failureReport()).toContain("fixture greenfield: environment/ is missing or empty");
  });

  it("fails on a note that does not say what the Fixture exercises", async () => {
    await edit(root, fixtureFile("markdown-single-repo", "NOTE.md"), (text) =>
      text.replace("## Exercises", "## Misc"),
    );

    expect(failureReport()).toContain(
      "fixture markdown-single-repo: NOTE.md has no '## Exercises' section",
    );
  });

  it("fails on a file edited after freezing", async () => {
    await write(root, fixtureFile("greenfield", "environment/hello.txt"), "edited\n");

    expect(failureReport()).toContain("fixture greenfield: hello.txt: changed after freezing");
  });

  it("fails on a file added to a frozen Fixture", async () => {
    await write(root, fixtureFile("greenfield", "environment/extra.txt"), "x\n");

    expect(failureReport()).toContain("fixture greenfield: extra.txt: not in the manifest");
  });

  it("fails on a file the manifest lists but the Fixture lost", async () => {
    await write(root, fixtureFile("greenfield", "environment/second.txt"), "x\n");
    await writeManifest("greenfield");
    await unlink(path.join(root, fixtureFile("greenfield", "environment/second.txt")));

    expect(failureReport()).toContain(
      "fixture greenfield: second.txt: in the manifest but missing",
    );
  });

  it("fails on a Fixture without a manifest", async () => {
    await unlink(path.join(root, fixtureFile("greenfield", "manifest.sha256")));

    expect(failureReport()).toContain("fixture greenfield: manifest.sha256 is missing");
  });

  it("accepts a deliberate change once the manifests are refreshed", async () => {
    await write(root, fixtureFile("greenfield", "environment/hello.txt"), "edited\n");

    const refreshed = check("--write-manifests");
    const later = check();

    expect(refreshed.code).toBe(0);
    expect(later.code).toBe(0);
    expect(
      await readFile(path.join(root, fixtureFile("greenfield", "manifest.sha256")), "utf8"),
    ).toBe(`${createHash("sha256").update("edited\n").digest("hex")}  hello.txt\n`);
  });

  it("fails on a binary file", async () => {
    await addToFixture("greenfield", "model.glb", Buffer.from([0, 0xff, 0xfe, 0x20, 0x62]));

    expect(failureReport()).toContain("fixture greenfield: model.glb: binary file");
  });

  it.each([".claude", ".claude-plugin", "skills"])(
    "fails on the agent configuration folder %s",
    async (folder) => {
      await addToFixture("greenfield", `${folder}/x.md`, "x\n");

      expect(failureReport()).toContain(
        `fixture greenfield: ${folder}/x.md: agent configuration would steer`,
      );
    },
  );

  it.each(["CLAUDE.md", "AGENTS.md"])("fails on the instruction file %s", async (name) => {
    await addToFixture("greenfield", name, "x\n");

    expect(failureReport()).toContain(
      `fixture greenfield: ${name}: agent configuration would steer`,
    );
  });

  it("fails on a Persona inside a Fixture", async () => {
    await addToFixture("greenfield", "persona.md", PERSONA);

    expect(failureReport()).toContain(
      "fixture greenfield: persona.md: a Persona file inside a Fixture",
    );
  });

  it("fails on the cocktail-maker note without both pinned commits", async () => {
    await edit(root, fixtureFile("cocktail-maker", "NOTE.md"), (text) =>
      text.replace(SHA_MECHANICS, "unpinned"),
    );

    expect(failureReport()).toContain(
      "fixture cocktail-maker: NOTE.md names fewer than two pinned commits",
    );
  });
});

describe("Personas", () => {
  it("fails on a criterion the spec does not define", async () => {
    await edit(root, PERSONA_FILE, (text) => text.replace("AC-STK-10", "AC-STK-99"));

    expect(failureReport()).toContain(
      "persona stakeholders-greenfield: AC-STK-99 is not in the spec",
    );
  });

  it("fails on a trap that tests a structural criterion", async () => {
    await edit(root, PERSONA_FILE, (text) =>
      text
        .replace("Tests: AC-STK-07\n", "Tests: AC-STK-01\n")
        .replace("Tests: AC-STK-07, AC-STK-10", "Tests: AC-STK-01, AC-STK-10"),
    );

    expect(failureReport()).toContain(
      "persona stakeholders-greenfield: AC-STK-01 is not a judged criterion",
    );
  });

  it("accepts a structural criterion of its skill in the header, beside the judged ones", async () => {
    await edit(root, PERSONA_FILE, (text) =>
      text.replace("Tests: AC-STK-07, AC-STK-10", "Tests: AC-STK-01, AC-STK-07, AC-STK-10"),
    );

    const result = check();

    expect(result.out).toContain("well-formed");
    expect(result.code).toBe(0);
  });

  it("fails on a structural criterion of another skill in the header", async () => {
    await edit(root, PERSONA_FILE, (text) =>
      text
        .replace("- Skill: arc42-stakeholders", "- Skill: arc42-quality-goals")
        .replace("Tests: AC-STK-07, AC-STK-10", "Tests: AC-STK-01, AC-QG-13")
        .replace("Tests: AC-STK-07\n", "Tests: AC-QG-13\n"),
    );

    expect(failureReport()).toContain(
      "persona stakeholders-greenfield: AC-STK-01 is not a criterion of arc42-quality-goals",
    );
  });

  it("fails on a trap that tests a criterion the header does not list", async () => {
    await edit(root, PERSONA_FILE, (text) =>
      text.replace("Tests: AC-STK-07\n", "Tests: AC-QG-13\n"),
    );

    expect(failureReport()).toContain(
      "persona stakeholders-greenfield: the trap tests AC-QG-13, which the header does not list",
    );
  });

  it("fails without an Answer key", async () => {
    await edit(root, PERSONA_FILE, (text) => text.replace("## Answer key", "## Facts"));

    expect(failureReport()).toContain(
      "persona stakeholders-greenfield: no '## Answer key' section with content",
    );
  });

  it("fails on two traps", async () => {
    await edit(root, PERSONA_FILE, (text) => `${text}\n## Trap\n\nTests: AC-STK-07\n\nAnother.\n`);

    expect(failureReport()).toContain(
      "persona stakeholders-greenfield: more than one Trap section",
    );
  });

  it("fails on a trap without a Tests line", async () => {
    await edit(root, PERSONA_FILE, (text) =>
      text.replace("Tests: AC-STK-07\n\nThe user", "The user"),
    );

    expect(failureReport()).toContain(
      "persona stakeholders-greenfield: the Trap section has no 'Tests:' line",
    );
  });

  it("fails on another skill's criterion", async () => {
    await edit(root, PERSONA_FILE, (text) =>
      text.replace("Tests: AC-STK-07, AC-STK-10", "Tests: AC-QG-13"),
    );

    expect(failureReport()).toContain(
      "persona stakeholders-greenfield: AC-QG-13 is not a criterion of arc42-stakeholders",
    );
  });

  it("fails on a header without its Skill line", async () => {
    await edit(root, PERSONA_FILE, (text) => text.replace("- Skill: arc42-stakeholders\n", ""));

    expect(failureReport()).toContain(
      "persona stakeholders-greenfield: header has no 'Skill:' line",
    );
  });

  it("fails on a Fixture that is not one of the four", async () => {
    await edit(root, PERSONA_FILE, (text) => text.replace("Fixture: greenfield", "Fixture: nope"));

    expect(failureReport()).toContain(
      "persona stakeholders-greenfield: Fixture nope is not one of the four",
    );
  });

  it("fails on a cocktail-maker Persona that is not a before case", async () => {
    await edit(root, PERSONA_FILE, (text) =>
      text.replace("Fixture: greenfield", "Fixture: cocktail-maker"),
    );

    expect(failureReport()).toContain("cocktail-maker is used only as a before case");
  });

  it("passes on a cocktail-maker Persona that declares the before case", async () => {
    await edit(root, PERSONA_FILE, (text) =>
      text.replace("Fixture: greenfield", "Fixture: cocktail-maker\n- Case: before"),
    );

    const result = check();

    expect(result.code).toBe(0);
  });

  it("fails when there is no Persona", async () => {
    await unlink(path.join(root, PERSONA_FILE));

    expect(failureReport()).toContain("personas: evals/personas/ holds no Persona");
  });

  it("accepts the readable chat criteria, judged or structural, for any skill and its trap", async () => {
    await edit(root, PERSONA_FILE, (text) =>
      text
        .replace("Tests: AC-STK-07, AC-STK-10", "Tests: AC-STK-07, AC-CHAT-01, AC-CHAT-10")
        .replace("Tests: AC-STK-07\n", "Tests: AC-CHAT-10\n"),
    );

    const result = check();

    expect(result.out).toContain("well-formed");
    expect(result.code).toBe(0);
  });

  it("fails on a readable chat criterion the spec does not define", async () => {
    await edit(root, PERSONA_FILE, (text) =>
      text.replace("Tests: AC-STK-07, AC-STK-10", "Tests: AC-STK-07, AC-CHAT-99"),
    );

    expect(failureReport()).toContain(
      "persona stakeholders-greenfield: AC-CHAT-99 is not in the spec",
    );
  });
});

describe("Judges", () => {
  it("fails on a judged readable chat criterion without its judge", async () => {
    await edit(root, JUDGES_FILE, (text) => text.replace("## AC-CHAT-10", "## AC-CHAT-11"));

    expect(failureReport()).toContain(
      `judges: AC-CHAT-10 has no '## AC-CHAT-10' section in ${JUDGES_FILE}`,
    );
  });

  it("fails on a judge without a pass example", async () => {
    await edit(root, JUDGES_FILE, (text) =>
      text.replace("### Pass\n\n> ➡️ **RoverControl**, which drives the motors\n", "### Pass\n"),
    );

    expect(failureReport()).toContain("judges: AC-CHAT-10 has no '### Pass' with content");
  });
});
