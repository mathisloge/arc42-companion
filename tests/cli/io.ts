import type { Fetcher, Io } from "../../ts/cli/index.js";

/** A fetcher that reaches nothing, as every URL does in a test unless a case provides it. */
const UNREACHABLE: Fetcher = { fetch: () => Promise.resolve("unreachable") };

/**
 * An `Io` on a working directory that collects what the CLI writes; `d2` stands in for D2.js.
 * A test adds a recording `editor` or `browser`, never a stand-in reviewer: the real
 * reviewers run over them.
 */
export function testIo(
  cwd: string,
  fetcher: Fetcher = UNREACHABLE,
  d2?: Io["d2"],
): Io & { out(): string; err(): string } {
  let out = "";
  let err = "";
  return {
    cwd,
    fetcher,
    d2,
    stdout: { write: (text) => void (out += text) },
    stderr: { write: (text) => void (err += text) },
    out: () => out,
    err: () => err,
  };
}
