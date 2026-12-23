/**
 * `arc42-companion bridge verify`: recompute every bridge hash, check every bridge SVG
 * exists and find the orphan SVGs, read-only, through `run`. It decides what CR-STY-06
 * decides, so the CR-STY-06 case folders are its cases too.
 */
import { mkdtemp, readFile, readdir, rename, rm, symlink } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { run } from "../../ts/cli/index.js";
import { testIo } from "../cli/io.js";
import { EXPECTED, ruleCases, stage } from "../rule-cases/cases.js";

interface Verified {
  units: { folder: string; bridge: boolean; bridges: number }[];
  problems: { unit: string; file: string; line: number | null; message: string }[];
  exit_code: number;
}

interface Expected {
  file: string;
  line: number | null;
  message: string;
}

const removers: (() => Promise<void>)[] = [];

afterEach(async () => {
  await Promise.all(removers.splice(0).map((remove) => remove()));
});

const cases = ruleCases().filter(({ rule }) => rule === "CR-STY-06");

/** A copy of a CR-STY-06 case folder, as a working directory. */
async function staged(name: string): Promise<string> {
  const found = cases.find((item) => item.name === name);
  if (found === undefined) throw new Error(`no CR-STY-06 case ${name}`);
  const prepared = await stage(found.folder);
  removers.push(() => prepared.remove());
  return prepared.work;
}

/** An empty folder. */
async function emptyFolder(): Promise<string> {
  const folder = await mkdtemp(path.join(os.tmpdir(), "arc42-bridge-"));
  removers.push(() => rm(folder, { recursive: true, force: true }));
  return folder;
}

/** Every file under a folder with its text. */
async function snapshot(folder: string): Promise<Record<string, string>> {
  const files = await readdir(folder, { recursive: true, withFileTypes: true });
  const entries = await Promise.all(
    files
      .filter((entry) => entry.isFile())
      .map(async (entry) => {
        const file = path.join(entry.parentPath, entry.name);
        return [path.relative(folder, file), await readFile(file, "utf8")] as const;
      }),
  );
  return Object.fromEntries(entries.toSorted(([a], [b]) => (a < b ? -1 : 1)));
}

/** `bridge verify` in a working directory. */
async function verify(cwd: string, ...args: string[]) {
  const io = testIo(cwd);
  const code = await run(["bridge", "verify", ...args], io);
  return { code, out: io.out(), err: io.err() };
}

function jsonOf(text: string): Verified {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json report
  return JSON.parse(text) as Verified;
}

/** The findings a CR-STY-06 case lists; none for a good case. */
async function expectedOf(name: string, folder: string): Promise<Expected[]> {
  if (name.startsWith("good")) return [];
  const text = await readFile(path.join(folder, EXPECTED), "utf8");
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- expected.json lists findings
  return (JSON.parse(text) as Expected[]).map(({ file, line, message }) => ({
    file,
    line,
    message,
  }));
}

describe("the CR-STY-06 cases", () => {
  for (const { name, folder } of cases) {
    it(`${name}: reports what CR-STY-06 reports`, async () => {
      const work = await staged(name);
      const expected = await expectedOf(name, folder);

      const result = await verify(work, "--json");

      expect(result.err).toBe("");
      const report = jsonOf(result.out);
      expect(report.problems.map(({ file, line, message }) => ({ file, line, message }))).toEqual(
        expected,
      );
      expect(report.exit_code).toBe(expected.length === 0 ? 0 : 1);
      expect(result.code).toBe(expected.length === 0 ? 0 : 1);
    });
  }
});

it("a current bridge passes, and the text report says what was verified", async () => {
  const work = await staged("good");

  const result = await verify(work);

  expect(result.code).toBe(0);
  expect(result.out).toBe("docs/system (Diagram bridge on, 1 bridged diagram)\n  no problems\n");
});

it("the text report names each problem at its file and line", async () => {
  const work = await staged("bad");

  const result = await verify(work);

  expect(result.code).toBe(1);
  expect(result.out).toBe(
    "docs/system (Diagram bridge on, 1 bridged diagram)\n" +
      "  03-context-and-scope.md:6  Diagram bridge context-shop is stale: it records src=d7aaf305295f, " +
      "its source and style hash to 646593bd128b\n",
  );
});

it("a unit with the bridge off is not verified", async () => {
  const work = await staged("good-bridge-off");

  const result = await verify(work);

  expect(result.code).toBe(0);
  expect(result.out).toBe("docs/system (Diagram bridge off)\n");
});

it("the JSON report lists the units with their bridge, and the problems by unit", async () => {
  const work = await staged("bad-orphan");

  const report = jsonOf((await verify(work, "--json")).out);

  expect(report.units).toEqual([{ folder: "docs/system", bridge: true, bridges: 1 }]);
  expect(report.problems.map(({ unit }) => unit)).toEqual(["docs/system"]);
  expect(report.exit_code).toBe(1);
});

it("changes nothing", async () => {
  const work = await staged("bad-orphan");
  const before = await snapshot(work);

  await verify(work);

  expect(await snapshot(work)).toEqual(before);
});

it("a working directory without a documentation unit is a usage error", async () => {
  const result = await verify(await emptyFolder());

  expect(result.code).toBe(2);
  expect(result.err).toContain("no documentation unit found");
});

it("reads a link to an SVG as the SVG, for a diagram and for an orphan", async () => {
  const work = await staged("good");
  const [svg] = (await readdir(work, { recursive: true }))
    .filter((file) => file.endsWith(".svg"))
    .map((file) => path.join(work, file));
  if (svg === undefined) throw new Error("the case holds no SVG");
  const elsewhere = path.join(work, "drawn.svg");
  await rename(svg, elsewhere);
  await symlink(elsewhere, svg);

  expect(jsonOf((await verify(work, "--json")).out).problems).toEqual([]);

  await symlink(elsewhere, path.join(path.dirname(svg), "orphan.svg"));
  const { code, out } = await verify(work, "--json");

  expect(code).toBe(1);
  expect(jsonOf(out).problems.map(({ file }) => path.basename(file))).toEqual(["orphan.svg"]);
});
