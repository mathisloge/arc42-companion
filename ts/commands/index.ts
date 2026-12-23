/**
 * One function per subcommand, each returning its exit code: `check` is here, every other one
 * in its own file, which the CLI imports directly. A usage problem throws `UsageError` and an
 * environment problem `EnvironmentError`; the CLI turns both into exit code 2.
 *
 * No other module writes into the working tree. `d2` and `tree --write` write the
 * documentation itself; `d2 preview`, `changes --preview` and `changes --open` write only into
 * the workspace folder (`workspaceFolder` in `io.ts`).
 */
import { narrowedCheck, type SkillOwner } from "../engine/index.js";
import { renderCheck } from "../report/index.js";
import { gitFetcher, type Fetcher } from "../workspace/index.js";
import { selected, unitsFor, type Io } from "./io.js";

export { ParserUnavailable } from "../document/index.js";
export { EnvironmentError, parseOwner, UsageError, type Io } from "./io.js";
export { gitFetcher, type Fetcher, type SkillOwner };

/**
 * `check`: every Check rule over the units named, or every unit under the working directory,
 * narrowed to what `owners` own. `offline` skips
 * fetching other repositories, so what only a fetch could reach stays unverified; `code`
 * adds the rules that run only with `check --code` (CR-VIEW-11).
 */
export async function check(
  options: {
    json: boolean;
    offline: boolean;
    code: boolean;
    units: readonly string[];
    owners: readonly SkillOwner[];
  },
  io: Io,
): Promise<number> {
  const units = unitsFor(io, { offline: options.offline, validate: true });
  const checked = narrowedCheck(await selected(units, options.units, io), options);
  io.stdout.write(renderCheck(checked, { json: options.json, colour: io.stdout.isTTY === true }));
  return checked.reported.exitCode;
}
