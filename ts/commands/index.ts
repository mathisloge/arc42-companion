/**
 * One function per subcommand, each returning its exit code: `check` is here, every other one
 * in its own file, which the CLI imports directly. A usage problem throws `UsageError` and an
 * environment problem `EnvironmentError`; the CLI turns both into exit code 2.
 *
 * No other module writes into the working tree. `d2` and `tree --write` write the
 * documentation itself; `d2 preview`, `changes --preview` and `changes --open` write only into
 * the workspace folder (`workspaceFolder` in `io.ts`).
 */
import { narrowedCheck, type Narrowing, type SkillOwner } from "../engine/index.js";
import { renderCheck } from "../report/index.js";
import { gitFetcher, type Fetcher } from "../workspace/index.js";
import { openFor, withUnits, type Io } from "./io.js";

export { EnvironmentError, parseOwner, UsageError, type Io } from "./io.js";
export { gitFetcher, type Fetcher, type SkillOwner };

/**
 * `check`: every Check rule over every unit under the working directory. `offline` skips
 * fetching other repositories, so what only a fetch could reach stays unverified; `code`
 * adds the rules that run only with `check --code` (CR-VIEW-11).
 */
export async function check(
  options: { json: boolean; offline: boolean; code: boolean } & Narrowing,
  io: Io,
): Promise<number> {
  const workspace = withUnits(
    await openFor(io, { offline: options.offline, validate: true }),
    options.units,
  );
  const checked = narrowedCheck(workspace, { code: options.code, narrowing: options });
  io.stdout.write(renderCheck(checked, { json: options.json, colour: io.stdout.isTTY === true }));
  return checked.reported.exitCode;
}
