import path from "node:path";

import { expect, it } from "vitest";

import plugin from "../../.claude-plugin/plugin.json" with { type: "json" };
import { run } from "../../ts/cli/index.js";
import { testIo } from "./io.js";

const REPOSITORY = path.resolve(import.meta.dirname, "..", "..");

it("--version prints the plugin version and exits 0", async () => {
  const io = testIo(REPOSITORY);

  const code = await run(["--version"], io);

  expect(code).toBe(0);
  expect(io.out()).toBe(`${plugin.version}\n`);
  expect(io.err()).toBe("");
});

it("an unknown option is a usage error: exit 2 and a message on stderr", async () => {
  const io = testIo(REPOSITORY);

  const code = await run(["--no-such-option"], io);

  expect(code).toBe(2);
  expect(io.out()).toBe("");
  expect(io.err()).toContain("--no-such-option");
});
