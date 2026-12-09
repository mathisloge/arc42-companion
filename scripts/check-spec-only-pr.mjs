/**
 * CI check: a pull request that changes `docs/spec/` changes nothing outside `docs/`.
 *
 * Build guardrail 1: the spec is read-only for implementers, and a spec change is its own PR.
 *
 * Usage: node scripts/check-spec-only-pr.mjs <base-sha> <head-sha>
 * Exit 0 when the rule holds, 1 otherwise.
 */
import { execFileSync } from "node:child_process";

/** Paths changed between the merge base of `base` and `head`, and `head`. */
function changedFiles(base, head) {
  const output = execFileSync("git", ["diff", "--name-only", `${base}...${head}`], {
    encoding: "utf8",
  });
  return output.split("\n").filter((line) => line !== "");
}

/** Print the offending paths; return 0 when the rule holds, else 1. */
function main(base, head) {
  const files = changedFiles(base, head);
  if (!files.some((file) => file.startsWith("docs/spec/"))) {
    console.log("spec-only PR rule: no change to docs/spec/");
    return 0;
  }
  const outside = files.filter((file) => !file.startsWith("docs/"));
  for (const file of outside) {
    console.log(`${file}: changed in the same PR as docs/spec/ (guardrail 1)`);
  }
  if (outside.length > 0) return 1;
  console.log("spec-only PR rule: docs/spec/ changes stand alone");
  return 0;
}

const [base, head] = process.argv.slice(2);
if (base === undefined || head === undefined) {
  console.error("usage: node scripts/check-spec-only-pr.mjs <base-sha> <head-sha>");
  process.exitCode = 2;
} else {
  process.exitCode = main(base, head);
}
