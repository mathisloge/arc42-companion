/**
 * `changes <file>… [--proposed <copy>]… [--open] [--preview]`: the Change summary of one
 * write (ADR 0026, ADR 0027), one block per file in the order given. Each step takes the
 * result of the one before: `write.ts` says what the write changed, `read-diagrams.ts` reads
 * its changed diagrams with D2.js, `said.ts` words it, and `change-text.ts`, `change-json.ts`
 * and `view.ts` lay it out. Read-only, except `--preview` and `--open`, which write only into
 * the workspace folder: both render every changed diagram as `d2 preview` does; `--open` then
 * asks the run's reviewer (`reviewer.ts`) to show the write and names the page it wrote.
 */
import { fileJson } from "./change-json.js";
import { changeText } from "./change-text.js";
import { relativeTo, writeJson, type Io } from "./io.js";
import { readDiagrams } from "./read-diagrams.js";
import { reviewerFor } from "./reviewer.js";
import { reviewPageLine, saidFile } from "./said.js";
import { reviewView } from "./view.js";
import { changesInWrite } from "./write.js";

/** `changes <file>… [--proposed <copy>]… [--open] [--preview]`. */
export async function changes(
  options: { files: string[]; proposed: string[]; open: boolean; preview: boolean; json: boolean },
  io: Io,
): Promise<number> {
  const changed = await changesInWrite(options, io);
  const read = await readDiagrams(changed, { previews: options.preview || options.open }, io);
  const write = read.map((file) => ({
    versions: file.versions,
    said: saidFile(file.versions.shown, file.summary, file.header),
  }));
  const said = write.map((file) => file.said);
  // With --proposed the new side exists only in the copy until the yes: nothing links.
  const review = reviewView(said, { links: options.proposed.length === 0 });
  const page = options.open ? (await reviewerFor(io).show(write, review)).page : null;
  const shown = page === null ? null : relativeTo(io.cwd, page);
  const text = changeText(said) + (shown === null ? "" : `${reviewPageLine(shown)}\n`);
  if (options.json) {
    writeJson(io, {
      files: said.map(fileJson),
      review,
      summary: text,
      ...(shown === null ? {} : { review_page: shown }),
      exit_code: 0,
    });
  } else {
    io.stdout.write(text);
  }
  return 0;
}
