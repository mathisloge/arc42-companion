/**
 * Build step: copies the Source Sans 3 font that `d2 preview` rasterises with (Adobe, SIL
 * Open Font License 1.1), unchanged, from the pinned `source-sans` package into
 * `build/fonts/`, with its licence as `OFL.txt`. The font is larger than a tracked file may
 * be, so it is never committed; the package ships `build/`.
 *
 * Usage: node scripts/bundle-font.mjs [repo-root]
 * Exit 0 when copied, 1 when the font package is not installed.
 */
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";

const FONT = "SourceSans3-Regular.ttf";

function main(root) {
  const source = path.join(root, "node_modules", "source-sans");
  const font = path.join(source, "TTF", FONT);
  const licence = path.join(source, "LICENSE.md");
  if (!existsSync(font) || !existsSync(licence)) {
    process.stderr.write(`${source}: the source-sans package is not installed\n`);
    return 1;
  }
  const target = path.join(root, "build", "fonts");
  mkdirSync(target, { recursive: true });
  copyFileSync(font, path.join(target, FONT));
  copyFileSync(licence, path.join(target, "OFL.txt"));
  return 0;
}

process.exitCode = main(path.resolve(process.argv[2] ?? "."));
