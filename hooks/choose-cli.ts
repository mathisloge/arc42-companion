/**
 * Which CLI the review-pane mod runs (packaging-and-releases.md §1, Which CLI it runs; ADR
 * 0028): one from its own tree, so that the view it reads has the shape it draws. A plugin
 * loaded from a source checkout runs the checkout's build, `node <root>/build/cli/bin.js`,
 * when the plugin's root holds one; then the run command of `shared/companion/` at the
 * plugin's version: `npx`, then `pnpm dlx`, then an `arc42-companion` on `PATH`. Each form
 * counts only when its `--version` prints the plugin's version. Engine-free and typechecked
 * with the package: the mod passes the means to test a file's presence and to run a command,
 * and keeps the result for as long as it is loaded. The format check is what guards a view of
 * another shape; this choice makes one rare.
 */

/** What a command printed and how it exited. */
export interface Ran {
  readonly exitCode: number;
  readonly stdout: string;
}

/** What the choice needs: the plugin's root and version, and the means to look and to run. */
export interface ChooseCliInput {
  readonly root: string;
  readonly version: string;
  /** Whether a file exists. */
  readonly exists: (file: string) => Promise<boolean>;
  /** Runs a command; rejects when it cannot start at all. */
  readonly run: (argv: readonly string[]) => Promise<Ran>;
}

/** The run command's forms at `version`, in order. */
const runCommand = (version: string): readonly (readonly string[])[] => [
  ["npx", "--yes", `arc42-companion@${version}`],
  ["pnpm", "dlx", `arc42-companion@${version}`],
  ["arc42-companion"],
];

/**
 * The argv prefix of the CLI to run: the checkout's build, else the first form of the run
 * command, each only when its `--version` prints `version`; null when nothing answers.
 */
export async function chooseCli({
  root,
  version,
  exists,
  run,
}: ChooseCliInput): Promise<readonly string[] | null> {
  const build = `${root}/build/cli/bin.js`;
  const candidates = [...((await exists(build)) ? [["node", build]] : []), ...runCommand(version)];
  for (const candidate of candidates) {
    const probe = await run([...candidate, "--version"]).catch(() => null);
    if (probe?.exitCode === 0 && probe.stdout.trim() === version) return candidate;
  }
  return null;
}
