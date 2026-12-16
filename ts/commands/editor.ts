/**
 * The `bin`'s editor (`Io.editor`): VS Code's `code`, when the process runs inside VS Code
 * (`TERM_PROGRAM=vscode` and `code` on `PATH`; tool-package.md, `changes --open`).
 */
import { x } from "tinyexec";

import { onPath, type Editor, type Env } from "./io.js";

/** VS Code's `code` as the editor, inside VS Code; undefined elsewhere. */
export async function vsCodeEditor(env: Env): Promise<Editor | undefined> {
  if (env["TERM_PROGRAM"] !== "vscode" || !(await onPath("code", env))) return undefined;
  return {
    open: async (...args) => {
      await x("code", args, { nodeOptions: { env: { ...env } } });
    },
  };
}
