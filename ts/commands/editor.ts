/**
 * The `bin`'s editor (`Io.editor`): VS Code's `code`, when the process runs inside VS Code
 * (`TERM_PROGRAM=vscode` and `code` on `PATH`; tool-package.md, `changes --open`).
 */
import { constants } from "node:fs";
import { access } from "node:fs/promises";
import path from "node:path";

import { x } from "tinyexec";

import type { Editor } from "./io.js";

export type Env = Readonly<Record<string, string | undefined>>;

/** Whether `program` is an executable file in a folder of `PATH`. */
export async function onPath(program: string, env: Env): Promise<boolean> {
  for (const folder of (env["PATH"] ?? "").split(path.delimiter).filter(Boolean)) {
    const found = await access(path.join(folder, program), constants.X_OK).then(
      () => true,
      () => false,
    );
    if (found) return true;
  }
  return false;
}

/** VS Code's `code` as the editor, inside VS Code; undefined elsewhere. */
export async function vsCodeEditor(env: Env): Promise<Editor | undefined> {
  if (env["TERM_PROGRAM"] !== "vscode" || !(await onPath("code", env))) return undefined;
  return {
    open: async (...args) => {
      await x("code", args, { nodeOptions: { env: { ...env } } });
    },
  };
}
