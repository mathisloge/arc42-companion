/**
 * `arc42-companion q42`: list the Q42 tags, filter them by dimension, resolve a synonym,
 * through `run`. The cases are those of the Python subcommand's tests. The list is package
 * data, so the command needs no documentation unit and runs in an empty folder.
 */
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { z } from "zod";

import { run } from "../../ts/cli/index.js";
import { testIo } from "../cli/io.js";

const DIMENSIONS = [
  "#efficient",
  "#flexible",
  "#maintainable",
  "#operable",
  "#reliable",
  "#safe",
  "#secure",
  "#suitable",
  "#usable",
];

const listing = z.object({ entries: z.array(z.record(z.string(), z.unknown())) });

let empty = "";

beforeEach(async () => {
  empty = await mkdtemp(path.join(os.tmpdir(), "arc42-q42-"));
});

afterEach(async () => {
  await rm(empty, { recursive: true, force: true });
});

/** Run `arc42-companion q42 …args` in an empty working directory. */
async function q42(...args: string[]): Promise<{ code: number; out: string; err: string }> {
  const io = testIo(empty);
  const code = await run(["q42", ...args], io);
  return { code, out: io.out(), err: io.err() };
}

/** The tab-separated lines of a listing, by tag. */
function rows(output: string): Map<string, string[]> {
  return new Map(
    output
      .split("\n")
      .filter((line) => line !== "")
      .map((line) => line.split("\t"))
      .map((columns) => [columns[0] ?? "", columns]),
  );
}

describe("listing", () => {
  it("has the nine dimensions and the characteristics, each once", async () => {
    const { code, out } = await q42();

    expect(code).toBe(0);
    const listed = rows(out);
    expect(
      [...listed.values()].filter((row) => row[1] === "dimension").map((row) => row[0]),
    ).toEqual(DIMENSIONS);
    expect(listed.get("#access-control")).toEqual([
      "#access-control",
      "characteristic",
      "Access Control",
      "#secure",
      "https://quality.arc42.org/qualities/access-control",
    ]);
    expect(listed.get("#safe")?.[4]).toBe("https://quality.arc42.org/tag-safe");
  });

  it("leaves synonyms out: they resolve to their canonical tag", async () => {
    const listed = rows((await q42()).out);

    expect(listed.has("#availability")).toBe(true);
    expect(listed.has("#high-availability")).toBe(false);
  });

  it("writes the same entries with their synonyms as JSON", async () => {
    const { code, out } = await q42("--json");

    expect(code).toBe(0);
    const { entries } = listing.parse(JSON.parse(out));
    const byTag = new Map(entries.map((entry) => [entry["tag"], entry]));
    expect(byTag.get("#availability")).toEqual({
      tag: "#availability",
      kind: "characteristic",
      name: "Availability",
      dimensions: ["#reliable", "#usable"],
      url: "https://quality.arc42.org/qualities/availability",
      synonyms: ["#high-availability", "#uptime"],
    });
    expect(byTag.get("#safe")).toEqual({
      tag: "#safe",
      kind: "dimension",
      name: "safe",
      dimensions: [],
      url: "https://quality.arc42.org/tag-safe",
      synonyms: [],
    });
  });
});

describe("--dimension", () => {
  it("lists the characteristics tagged with that dimension", async () => {
    const { code, out } = await q42("--dimension", "safe");

    expect(code).toBe(0);
    const listed = rows(out);
    expect(listed.has("#safety")).toBe(true); // tagged safe, reliable, secure
    expect(listed.has("#access-control")).toBe(false); // tagged secure only
    for (const row of listed.values()) {
      expect(row[1]).toBe("characteristic");
      expect(row[3]?.split(",")).toContain("#safe");
    }
  });

  it("takes the tag with or without its hash", async () => {
    expect((await q42("--dimension", "#safe")).out).toBe((await q42("--dimension", "safe")).out);
  });

  it("exits 2 for a dimension outside the nine", async () => {
    const { code, out, err } = await q42("--dimension", "fast");

    expect(code).toBe(2);
    expect(out).toBe("");
    expect(err).toContain("fast is not a Q42 dimension; the dimensions are #efficient,");
  });
});

describe("--resolve", () => {
  it.each([
    ["#safe", "#safe"], // a dimension
    ["#availability", "#availability"], // a characteristic
    ["high-availability", "#availability"], // a synonym, without the hash
    ["#HIGH-AVAILABILITY", "#availability"], // case does not matter
    ["High Availability", "#availability"], // a name as written on the site
    ["DORA", "#devops-metrics"], // a synonym that is upper case on the site
    ["Evaluability", "#analysability"], // a synonym the site lists as "aka"
  ])("prints the canonical tag of %s", async (given, canonical) => {
    const { code, out } = await q42("--resolve", given);

    expect(code).toBe(0);
    expect(out).toBe(`${canonical}\n`);
  });

  it("exits 1 for an unknown tag and names it", async () => {
    const { code, out, err } = await q42("--resolve", "#fast");

    expect(code).toBe(1);
    expect(out).toBe("");
    expect(err).toBe("unknown Q42 tag #fast\n");
  });

  it("exits 2 when combined with --dimension", async () => {
    const { code, out } = await q42("--resolve", "safe", "--dimension", "safe");

    expect(code).toBe(2);
    expect(out).toBe("");
  });

  it("writes the canonical entry as JSON, also for an unknown tag", async () => {
    const found: unknown = JSON.parse((await q42("--resolve", "uptime", "--json")).out);
    expect(found).toMatchObject({ query: "uptime", known: true, canonical: "#availability" });

    const unknown = await q42("--resolve", "#fast", "--json");
    expect(unknown.code).toBe(1);
    expect(JSON.parse(unknown.out)).toEqual({ query: "#fast", known: false });
  });
});
