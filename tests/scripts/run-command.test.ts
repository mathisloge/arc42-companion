/**
 * Release check `scripts/check-run-command.mjs`: the shared reference's run command resolves
 * with npx, as written, and prints the version of package.json. A fake `npx` on the `PATH`
 * stands in for the registry; it logs its arguments and prints what the test says.
 */
import { chmod, readFile } from "node:fs/promises";
import path from "node:path";

import { beforeEach, expect, it } from "vitest";

import { emptySandbox, runScript, write } from "./support.js";

const SCRIPT = "check-run-command.mjs";
const RUN_COMMAND = "shared/companion/run-command.md";
const REFERENCE = (lines: string) => `# Run command

\`\`\`sh
${lines}
\`\`\`

## Fallback

1. \`npx\`, as above.
`;

let root = "";

/**
 * A fake `npx` that logs its arguments to `calls.log` and its working directory to `cwd.log`,
 * and prints `$FAKE_OUTPUT`, exit `$FAKE_EXIT`.
 */
async function installFakeNpx(): Promise<void> {
  await write(
    root,
    "bin/npx",
    `#!/bin/sh\nprintf '%s\\n' "$*" > "${root}/calls.log"\npwd > "${root}/cwd.log"\necho "$FAKE_OUTPUT"\nexit "\${FAKE_EXIT:-0}"\n`,
  );
  await chmod(path.join(root, "bin", "npx"), 0o755);
}

/** Run the check, with the fake npx printing `output` and exiting with `exit`. */
function check(output: string, exit = 0) {
  return runScript(SCRIPT, [root], {
    env: {
      ...process.env,
      PATH: `${path.join(root, "bin")}${path.delimiter}${process.env["PATH"] ?? ""}`,
      FAKE_OUTPUT: output,
      FAKE_EXIT: String(exit),
    },
  });
}

beforeEach(async () => {
  root = await emptySandbox();
  await write(root, "package.json", JSON.stringify({ version: "1.2.3" }));
  await write(root, RUN_COMMAND, REFERENCE("npx --yes arc42-companion@1.2.3 <subcommand>"));
  await installFakeNpx();
});

it("runs the command as written with --version and passes on the version of package.json", async () => {
  const result = check("1.2.3");

  expect(result.out).toContain("$ npx --yes arc42-companion@1.2.3 --version");
  expect(result.out).toContain("run command resolves to 1.2.3");
  expect(result.code).toBe(0);
  expect(await readFile(path.join(root, "calls.log"), "utf8")).toBe(
    "--yes arc42-companion@1.2.3 --version\n",
  );
});

it("runs npx outside the repository, where no package.json names the package", async () => {
  // In the release checkout, package.json has the package's own name and version, so npx
  // takes the checkout for the package and runs a bin that was never installed.
  const result = runScript(SCRIPT, [], {
    cwd: root,
    env: {
      ...process.env,
      PATH: `${path.join(root, "bin")}${path.delimiter}${process.env["PATH"] ?? ""}`,
      FAKE_OUTPUT: "1.2.3",
    },
  });
  expect(result.code).toBe(0);

  const cwd = (await readFile(path.join(root, "cwd.log"), "utf8")).trim();
  expect(path.relative(root, cwd).startsWith("..")).toBe(true);
});

it("defaults to the working directory", () => {
  const result = runScript(SCRIPT, [], {
    cwd: root,
    env: {
      ...process.env,
      PATH: `${path.join(root, "bin")}${path.delimiter}${process.env["PATH"] ?? ""}`,
      FAKE_OUTPUT: "1.2.3",
    },
  });

  expect(result.code).toBe(0);
});

it("fails when the command prints another version", () => {
  const result = check("1.2.4");

  expect(result.out).toContain("run command did not print 1.2.3");
  expect(result.code).toBe(1);
});

it("fails when the command fails, whatever it printed", () => {
  const result = check("1.2.3", 1);

  expect(result.out).toContain("run command did not print 1.2.3");
  expect(result.code).toBe(1);
});

it("fails when the runner is not installed", () => {
  const result = runScript(SCRIPT, [root], {
    env: { ...process.env, PATH: path.join(root, "nowhere") },
  });

  expect(result.out).toContain("run command did not print 1.2.3");
  expect(result.code).toBe(1);
});

it("fails when the shared reference has no run command line", async () => {
  await write(root, RUN_COMMAND, REFERENCE("echo nothing"));

  const result = check("1.2.3");

  expect(result.out).toContain(`${RUN_COMMAND}: expected one run-command line, found 0`);
  expect(result.code).toBe(1);
});

it("fails when the shared reference has two run command lines", async () => {
  await write(
    root,
    RUN_COMMAND,
    REFERENCE(
      "npx --yes arc42-companion@1.2.3 <subcommand>\nnpx arc42-companion@1.2.3 <subcommand>",
    ),
  );

  const result = check("1.2.3");

  expect(result.out).toContain(`${RUN_COMMAND}: expected one run-command line, found 2`);
  expect(result.code).toBe(1);
});
