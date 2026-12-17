/**
 * Which CLI the review-pane mod runs (`choose-cli.ts`), through `claude plugin test`: one
 * case per branch, with stubs for a file's presence and for running a command.
 */
import { expect, test } from "claude-code/testing";

import { chooseCli, type Ran } from "./choose-cli";

const ROOT = "/plugins/arc42-companion";
const VERSION = "0.1.0-dev.40";
const BUILD = ["node", `${ROOT}/build/cli/bin.js`];
const NPX = ["npx", "--yes", `arc42-companion@${VERSION}`];
const PNPM = ["pnpm", "dlx", `arc42-companion@${VERSION}`];
const ON_PATH = ["arc42-companion"];

/** What a form answers to `--version`: the version it prints, or null when it cannot start. */
type Answer = string | null;

/**
 * The choice over a plugin root that holds a build or not, each form answering `--version` as
 * `answers` says (a form not named prints nothing and exits 1); the probes are recorded.
 */
async function choose(build: boolean, answers: ReadonlyMap<readonly string[], Answer>) {
  const probes: string[][] = [];
  const chosen = await chooseCli({
    root: ROOT,
    version: VERSION,
    exists: (file) => Promise.resolve(build && file === BUILD[1]),
    run: (argv): Promise<Ran> => {
      probes.push([...argv]);
      const form = [...answers.keys()].find((key) => key.join(" ") === argv.slice(0, -1).join(" "));
      const answer = form === undefined ? undefined : answers.get(form);
      if (answer === null) return Promise.reject(new Error("spawn ENOENT"));
      return Promise.resolve(
        answer === undefined ? { exitCode: 1, stdout: "" } : { exitCode: 0, stdout: `${answer}\n` },
      );
    },
  });
  return { chosen, probes: probes.map((argv) => argv.slice(0, -1)) };
}

test("a source checkout runs its own build when it prints the plugin's version", async () => {
  const { chosen, probes } = await choose(true, new Map([[BUILD, VERSION]]));

  expect(chosen).toEqual(BUILD);
  expect(probes).toEqual([BUILD]);
});

test("a build that prints another version falls through to the run command", async () => {
  const { chosen, probes } = await choose(
    true,
    new Map([
      [BUILD, "0.1.0-dev.39"],
      [NPX, VERSION],
    ]),
  );

  expect(chosen).toEqual(NPX);
  expect(probes).toEqual([BUILD, NPX]);
});

test("without a build the run command's forms are tried in order: npx first", async () => {
  const { chosen, probes } = await choose(false, new Map([[NPX, VERSION]]));

  expect(chosen).toEqual(NPX);
  expect(probes).toEqual([NPX]);
});

test("pnpm dlx when npx prints another version", async () => {
  const { chosen, probes } = await choose(
    false,
    new Map([
      [NPX, "0.0.0"],
      [PNPM, VERSION],
    ]),
  );

  expect(chosen).toEqual(PNPM);
  expect(probes).toEqual([NPX, PNPM]);
});

test("a form that cannot start at all is passed over like one that answers wrongly", async () => {
  const { chosen, probes } = await choose(
    false,
    new Map<readonly string[], Answer>([
      [NPX, null],
      [PNPM, null],
      [ON_PATH, VERSION],
    ]),
  );

  expect(chosen).toEqual(ON_PATH);
  expect(probes).toEqual([NPX, PNPM, ON_PATH]);
});

test("nothing that answers with the plugin's version gives none", async () => {
  const { chosen, probes } = await choose(
    true,
    new Map<readonly string[], Answer>([
      [BUILD, null],
      [ON_PATH, "0.0.1"],
    ]),
  );

  expect(chosen).toBeNull();
  expect(probes).toEqual([BUILD, NPX, PNPM, ON_PATH]);
});
