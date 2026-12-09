/**
 * `check` and `todos` with `--unit` and `--owner` (tool-package.md, Subcommands;
 * check-rules.md section 3): they narrow what is reported, never what is read; different
 * flags combine with AND, a repeated flag with OR; the exit code is computed over the
 * reported Findings. Without `--owner`, the text report of `check` ends with the Hand-off block.
 *
 * The workspaces are rule cases: CR-LNK-01 `bad-owners` holds two units, `docs/payment` with
 * errors of many owners (`user (chapter 1)` and `user` among them) and `docs/system` with
 * one info Finding; CR-BP-09 `bad` holds one unit with Open points in 1.2, 4 and 10;
 * CR-SET-07 `bad-greenfield` holds only a report-only Finding.
 */
import path from "node:path";

import { expect, it } from "vitest";

import { run } from "../../ts/cli/index.js";
import { stage } from "../rule-cases/cases.js";
import { testIo } from "./io.js";

const RULES = path.resolve(import.meta.dirname, "..", "rules");
const TWO_UNITS = path.join(RULES, "CR-LNK-01", "bad-owners");
const OPEN_POINTS = path.join(RULES, "CR-BP-09", "bad");

interface Ran {
  code: number;
  out: string;
  err: string;
}

/** Run the CLI with `argv` in the staged case folder `folder`. */
async function runIn(folder: string, ...argv: string[]): Promise<Ran> {
  const staged = await stage(folder);
  try {
    const io = testIo(staged.work, staged.fetcher, staged.d2);
    const code = await run(argv, io);
    return { code, out: io.out(), err: io.err() };
  } finally {
    await staged.remove();
  }
}

interface JsonReport {
  units: { folder: string }[];
  findings: { unit: string; rule: string; owner: string | null }[];
  exit_code: number;
}

function parsed(ran: Ran): JsonReport {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json report
  return JSON.parse(ran.out) as JsonReport;
}

it("--unit reports only that unit, and the exit code follows what is reported", async () => {
  const ran = await runIn(TWO_UNITS, "check", "--json", "--unit", "docs/system");

  expect(ran.err).toBe("");
  expect(ran.code).toBe(0);
  const report = parsed(ran);
  expect(report.units.map(({ folder }) => folder)).toEqual(["docs/system"]);
  expect(report.findings.map(({ unit, rule }) => `${unit} ${rule}`)).toEqual([
    "docs/system CR-SET-05",
  ]);
  expect(report.exit_code).toBe(0);
});

it("a repeated --owner is OR, --unit with --owner is AND, and user takes every Finding the user owns", async () => {
  const both = parsed(
    await runIn(
      TWO_UNITS,
      "check",
      "--json",
      "--owner",
      "arc42-setup",
      "--owner",
      "arc42-concepts",
    ),
  );
  expect(both.findings.map(({ unit, rule, owner }) => `${unit} ${rule} ${owner}`)).toEqual([
    "docs/payment CR-SET-04 arc42-setup",
    "docs/payment CR-SET-04 arc42-setup",
    "docs/payment CR-LNK-01 arc42-setup",
    "docs/payment CR-LNK-01 arc42-concepts",
    "docs/payment CR-BP-03 arc42-concepts",
    "docs/payment CR-SET-06 arc42-concepts",
    "docs/system CR-SET-05 arc42-setup",
  ]);

  const andUnit = parsed(
    await runIn(TWO_UNITS, "check", "--json", "--owner", "arc42-concepts", "--unit", "docs/system"),
  );
  expect(andUnit.findings).toEqual([]);
  expect(andUnit.exit_code).toBe(0);

  const user = parsed(await runIn(TWO_UNITS, "check", "--json", "--owner", "user"));
  expect(user.findings.map(({ owner }) => owner)).toEqual(["user (chapter 1)", "user"]);
});

it("with --owner, each unit has a header, the owner's Findings by file in line order, and the other owners counted in chain order", async () => {
  const ran = await runIn(TWO_UNITS, "check", "--owner", "arc42-setup");

  expect(ran.err).toBe("");
  expect(ran.code).toBe(1);
  expect(ran.out).toBe(
    [
      "docs/payment · arc42-setup: 3 findings (3 errors)",
      "  CR-LNK-01  01-introduction-and-goals.md:19  ../system/01-introduction-and-goals.md#qg-09: page 01-introduction-and-goals.md has no anchor qg-09 in docs/system",
      "  CR-SET-04  arc42.yml:18  a Subsystem documentation requires chapter 3, which is absent",
      "  CR-SET-04  arc42.yml:20  a Subsystem documentation requires chapter 5, which is absent",
      "  Other owners: arc42-stakeholders 2, arc42-quality-goals 2, arc42-quality-scenarios 4, arc42-concepts 3, user (chapter 1) 1, user 1",
      "docs/system · arc42-setup: 1 finding (0 errors)",
      "  CR-SET-05  01-introduction-and-goals.md:2  chapters absent: 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12",
      "    <!-- arc42:ignore CR-SET-05 -->",
      "  Other owners: none",
      "",
    ].join("\n"),
  );
});

it("with --owner and no Finding of its own, each unit still prints one line, never nothing", async () => {
  const ran = await runIn(TWO_UNITS, "check", "--owner", "arc42-views");

  expect(ran.code).toBe(0);
  expect(ran.out).toBe(
    [
      "docs/payment · arc42-views: no findings (other owners: arc42-setup 3, arc42-stakeholders 2, arc42-quality-goals 2, arc42-quality-scenarios 4, arc42-concepts 3, user (chapter 1) 1, user 1)",
      "docs/system · arc42-views: no findings (other owners: arc42-setup 1)",
      "",
    ].join("\n"),
  );
});

it("several --owner flags share one header, in chain order", async () => {
  const ran = await runIn(
    TWO_UNITS,
    "check",
    "--unit",
    "docs/system",
    "--owner",
    "arc42-views",
    "--owner",
    "arc42-setup",
  );

  expect(ran.out.split("\n")[0]).toBe(
    "docs/system · arc42-setup, arc42-views: 1 finding (0 errors)",
  );
});

it("without --owner, the report ends with the Hand-off block: Findings and Open points per owner in chain order, report-only rules left out", async () => {
  const ran = await runIn(OPEN_POINTS, "check");

  expect(ran.out).toContain("CR-BP-09  01-introduction-and-goals.md:2  7 Open points");
  expect(
    ran.out.endsWith(
      [
        "",
        "Hand-off:",
        "  arc42-setup: 1 finding",
        "  arc42-quality-goals: 2 Open points",
        "  arc42-quality-scenarios: 15 findings, 3 Open points",
        "  arc42-views: 1 finding",
        "  arc42-decisions: 1 finding, 2 Open points",
        "",
      ].join("\n"),
    ),
  ).toBe(true);
});

it("with --unit only, the Hand-off block counts the reported units; user (chapter N) comes before user", async () => {
  const payment = await runIn(TWO_UNITS, "check", "--unit", "docs/payment");

  expect(payment.out).not.toContain("docs/system (System documentation)");
  expect(
    payment.out.endsWith(
      [
        "",
        "Hand-off:",
        "  arc42-setup: 3 findings",
        "  arc42-stakeholders: 2 findings",
        "  arc42-quality-goals: 2 findings",
        "  arc42-quality-scenarios: 4 findings",
        "  arc42-concepts: 3 findings",
        "  user (chapter 1): 1 finding",
        "  user: 1 finding",
        "",
      ].join("\n"),
    ),
  ).toBe(true);
});

it("with nothing to hand off, the block is one line; a report-only Finding hands off nothing", async () => {
  const ran = await runIn(path.join(RULES, "CR-SET-07", "bad-greenfield"), "check");

  expect(ran.code).toBe(0);
  expect(ran.out).toContain("CR-SET-07  01-introduction-and-goals.md:2  not yet written");
  expect(ran.out.endsWith("\n\nNext: nothing to hand off.\n")).toBe(true);
});

it("todos narrows its list as check does: an Open point's owner is the owner of its chapter", async () => {
  const ran = await runIn(
    OPEN_POINTS,
    "todos",
    "--unit",
    "docs/system",
    "--owner",
    "arc42-decisions",
    "--owner",
    "arc42-quality-goals",
  );

  expect(ran.code).toBe(0);
  expect(ran.out).toBe(
    [
      "docs/system/01-introduction-and-goals.md:15\t1.2\tfield\tTime to swap a Pod bottle: open",
      "docs/system/01-introduction-and-goals.md:61\t1.2\tfield\topen",
      "docs/system/04-solution-strategy.md:6\t4\tmarker\twhether the Pods get their own watchdog is not decided.",
      "docs/system/04-solution-strategy.md:11\t4\tmarker\twhich team owns the Pod firmware is not decided.",
      "",
    ].join("\n"),
  );
  const json = await runIn(OPEN_POINTS, "todos", "--json", "--owner", "user");
  expect(JSON.parse(json.out)).toEqual({ open_points: [] });
});

it("an unknown --unit or --owner is a usage error: exit 2 and a message on stderr", async () => {
  const unit = await runIn(TWO_UNITS, "check", "--unit", "docs/nowhere");
  const owner = await runIn(OPEN_POINTS, "todos", "--owner", "arc42-check");

  expect(unit.code).toBe(2);
  expect(unit.out).toBe("");
  expect(unit.err).toContain("docs/nowhere");
  expect(owner.code).toBe(2);
  expect(owner.err).toContain("arc42-check");
});

it("the exit code is computed over the reported Findings: another owner's error does not fail the run", async () => {
  const unfiltered = await runIn(OPEN_POINTS, "check", "--json");
  const decisions = await runIn(OPEN_POINTS, "check", "--json", "--owner", "arc42-decisions");

  expect(unfiltered.code).toBe(1);
  expect(decisions.code).toBe(0);
  expect(parsed(decisions).findings.map(({ rule }) => rule)).toEqual(["CR-SET-06"]);
});
