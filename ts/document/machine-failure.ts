/**
 * This machine cannot do what the run needs right now (open one more file, start git, load a
 * parser's native binary), which says nothing about the documentation. It ends the run with exit
 * code 2: going on without the file would hide a Finding or report a false one.
 */
export class MachineFailure extends Error {
  override readonly name = "MachineFailure";
}
