/**
 * The one smoke test of the built `bin` (`pnpm build` first; `pnpm test` does): every
 * other behaviour is tested through `run`.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";

import { expect, it } from "vitest";

import manifest from "../../package.json" with { type: "json" };

const REPOSITORY = path.resolve(import.meta.dirname, "..", "..");

it("the built bin prints the version of the package's manifest", () => {
  const bin = path.join(REPOSITORY, manifest.bin["arc42-companion"]);

  const result = spawnSync(process.execPath, [bin, "--version"], { encoding: "utf8" });

  expect(result.stderr).toBe("");
  expect(result.status).toBe(0);
  expect(result.stdout).toBe(`${manifest.version}\n`);
});

it("the built bin finds the Q42 list the package ships", () => {
  const bin = path.join(REPOSITORY, manifest.bin["arc42-companion"]);

  const result = spawnSync(process.execPath, [bin, "q42", "--resolve", "uptime"], {
    encoding: "utf8",
  });

  expect(result.stderr).toBe("");
  expect(result.status).toBe(0);
  expect(result.stdout).toBe("#availability\n");
  expect(manifest.files).toContain("data/");
});
