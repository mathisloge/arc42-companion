/**
 * Build step: copies the Source Sans 3 fonts, regular and bold, that `d2 preview` rasterises
 * with (Adobe, SIL Open Font License 1.1), unchanged, from the pinned `source-sans` package
 * into `build/fonts/`, with their licence as `OFL.txt`. A font is larger than a tracked file
 * may be, so none is ever committed; the package ships `build/`.
 *
 * Usage: node scripts/bundle-font.mjs [repo-root]
 * Exit 0 when copied, 1 when the font package is not installed or lacks a file.
 */
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";

const FONTS = ["SourceSans3-Regular.ttf", "SourceSans3-Bold.ttf"];
const LICENCE = "LICENSE.md";

function main(root) {
  const source = path.join(root, "node_modules", "source-sans");
  const missing = [...FONTS.map((font) => path.join("TTF", font)), LICENCE].filter(
    (file) => !existsSync(path.join(source, file)),
  );
  if (missing.length > 0) {
    process.stderr.write(
      `${source}: the source-sans package is not installed or lacks ${missing.join(", ")}\n`,
    );
    return 1;
  }
  const target = path.join(root, "build", "fonts");
  mkdirSync(target, { recursive: true });
  for (const font of FONTS) copyFileSync(path.join(source, "TTF", font), path.join(target, font));
  copyFileSync(path.join(source, LICENCE), path.join(target, "OFL.txt"));
  return 0;
}

process.exitCode = main(path.resolve(process.argv[2] ?? "."));
