/** What the `d2` and `bridge` tests share: a plain single-repo Setup record, temporary working directories and a CLI call. */
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach } from "vitest";

import { run } from "../../ts/cli/index.js";
import { testIo } from "../cli/io.js";

/** The Setup record of a plain single-repo unit with chapters 1 and 3 in `01-…` and `03-…` pages. */
export function plainRecord(format: "markdown" | "asciidoc", bridge: boolean): string {
  const extension = format === "markdown" ? "md" : "adoc";
  return `version: 1
mode: single-repo
format: ${format}
site:
  kind: plain
  playbook: null
language: en
chapters:
  "1": { page: 01-introduction-and-goals.${extension}, anchor: section-introduction-and-goals }
  "1.2": absent
  "1.3": absent
  "1.4": absent
  "2": absent
  "3": { page: 03-context-and-scope.${extension}, anchor: section-context-and-scope }
  "4": absent
  "5": absent
  "6": absent
  "7": absent
  "8": absent
  "9": absent
  "10": absent
  "10.1": absent
  "10.2": absent
  "11": absent
  "12": absent
labels: {}
diagram_bridge: ${bridge}
`;
}

/** Makes temporary working directories named `<prefix>…`, removed after each test. */
export function tempRoots(prefix: string): () => Promise<string> {
  const roots: string[] = [];
  afterEach(async () => {
    await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
  });
  return async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), prefix));
    roots.push(root);
    return root;
  };
}

/** Run a subcommand; returns the exit code and what the CLI wrote. */
export async function cli(root: string, ...args: string[]) {
  const io = testIo(root);
  const code = await run(args, io);
  return { code, out: io.out(), err: io.err() };
}
