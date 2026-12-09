/**
 * Fetching another repository: the one place a `git` process copies one. `openWorkspace`
 * asks a `Fetcher` for a read-only shallow copy of a repository; the CLI's adapter runs
 * `git`, tests pass one that redirects to local bare repositories.
 */
import { x } from "tinyexec";

/** What a fetch came to. */
export type FetchOutcome =
  /** The repository's content is in the requested folder. */
  | "fetched"
  /** The repository was reached and has no such branch. */
  | "no-branch"
  /** The repository could not be reached or read. */
  | "unreachable";

/** A repository, and the branch of it to copy (the default branch when null). */
export interface FetchRequest {
  readonly repo: string;
  readonly branch: string | null;
  /** An empty or new folder; the repository's content goes straight into it. */
  readonly into: string;
}

/** Copies a repository read-only: nothing is pushed, nothing is written outside `into`. */
export interface Fetcher {
  fetch(request: FetchRequest): Promise<FetchOutcome>;
}

const FETCH_TIMEOUT_MS = 60_000;

/** The adapter the CLI uses: a shallow `git clone` that never asks for credentials. */
export function gitFetcher(): Fetcher {
  return {
    async fetch({ repo, branch, into }) {
      const args = ["-c", "protocol.ext.allow=never", "clone", "--quiet"];
      args.push("--depth", "1", "--single-branch", "--no-tags");
      if (branch !== null) args.push(`--branch=${branch}`);
      args.push("--", repo, into);
      const env = {
        ...process.env,
        GIT_TERMINAL_PROMPT: "0",
        LC_ALL: "C",
        GIT_SSH_COMMAND: process.env["GIT_SSH_COMMAND"] ?? "ssh -o BatchMode=yes",
      };
      try {
        const done = await x("git", args, { nodeOptions: { env }, timeout: FETCH_TIMEOUT_MS });
        if (done.exitCode === 0) return "fetched";
        return done.stderr.includes("Remote branch") && done.stderr.includes("not found")
          ? "no-branch"
          : "unreachable";
      } catch {
        // git is not installed, or did not finish in time.
        return "unreachable";
      }
    },
  };
}
