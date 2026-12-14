/**
 * The `bin`'s browser (`Io.browser`), built from the environment in the opener order of
 * tool-package.md (*The `browser` adapter*): the command in `$BROWSER`, `open` on macOS,
 * `cmd /c start` on Windows, `explorer.exe` with the Windows path on WSL, then `xdg-open`.
 * It opens one file without waiting for it; when the opener fails, nothing opens.
 */
import { execFile, spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";

import { onPath, type Env } from "./editor.js";
import type { Browser } from "./io.js";

/** Run `program` with `args`, detached, without waiting for it; a failure is ignored. */
function launch(program: string, args: readonly string[], verbatim = false): Promise<void> {
  try {
    const child = spawn(program, args, {
      detached: true,
      stdio: "ignore",
      windowsVerbatimArguments: verbatim,
    });
    child.on("error", () => undefined);
    child.unref();
  } catch {
    // The opener could not start: nothing opens.
  }
  return Promise.resolve();
}

/** Whether the process runs in WSL. */
async function inWsl(env: Env): Promise<boolean> {
  if (env["WSL_DISTRO_NAME"] !== undefined) return true;
  const version = await readFile("/proc/version", "utf8").catch(() => "");
  return /microsoft/iu.test(version);
}

/** A file's Windows path, through `wslpath -w`; the path itself where that fails. */
async function windowsPath(file: string): Promise<string> {
  const run = promisify(execFile);
  return run("wslpath", ["-w", file]).then(
    ({ stdout }) => stdout.trim(),
    () => file,
  );
}

/** The browser the environment offers; undefined where it offers none. */
export async function systemBrowser(
  env: Env,
  platform: NodeJS.Platform,
): Promise<Browser | undefined> {
  const command = env["BROWSER"];
  if (command !== undefined && command !== "") return { open: (file) => launch(command, [file]) };
  if (platform === "darwin") return { open: (file) => launch("open", [file]) };
  if (platform === "win32") {
    // The empty first argument is the window title, so the quoted path is what opens.
    return { open: (file) => launch("cmd", ["/c", "start", '""', `"${file}"`], true) };
  }
  if ((await inWsl(env)) && (await onPath("explorer.exe", env))) {
    return { open: async (file) => launch("explorer.exe", [await windowsPath(file)]) };
  }
  if (await onPath("xdg-open", env)) return { open: (file) => launch("xdg-open", [file]) };
  return undefined;
}
