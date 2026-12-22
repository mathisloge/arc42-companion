/**
 * Rasterising a preview's SVG to PNG with resvg-wasm (ADR 0026). D2 embeds its fonts as
 * WOFF2, which resvg cannot read, so the bundled Source Sans 3 (OFL), regular and bold, is
 * passed in; the build copies both from the `source-sans` package into `build/fonts/`, with
 * their `OFL.txt`.
 */
import { readFile } from "node:fs/promises";

import { initWasm, Resvg } from "@resvg/resvg-wasm";

/** Turns an SVG into PNG bytes; rejects when it cannot. */
export type Rasteriser = (svg: string) => Promise<Uint8Array>;

/** The width of every preview PNG, in pixels. */
const WIDTH = 1200;

// ts/diagrams/ in development and build/diagrams/ when installed sit two levels below the package.
const FONTS = ["SourceSans3-Regular.ttf", "SourceSans3-Bold.ttf"].map(
  (file) => new URL(`../../build/fonts/${file}`, import.meta.url),
);

let wasm: Promise<void> | null = null;

/** The start of the rule D2 styles bold labels with: `.d2-123 .text-bold{`. */
const BOLD_RULE = /\.d2-\d+ \.text-bold\s*\{/gu;

/**
 * The SVG with the weight of its bold labels stated. D2 makes a label bold only by naming its
 * embedded bold font, so without that font resvg would draw the label in the regular one.
 */
function withBoldWeight(svg: string): string {
  return svg.replace(BOLD_RULE, (rule) => `${rule}font-weight:bold;`);
}

/** The real rasteriser: resvg-wasm with the bundled fonts and no system fonts. */
export const rasterise: Rasteriser = async (svg) => {
  wasm ??= readFile(new URL(import.meta.resolve("@resvg/resvg-wasm/index_bg.wasm"))).then((bytes) =>
    initWasm(bytes),
  );
  await wasm;
  const fonts = await Promise.all(FONTS.map((font) => readFile(font))).catch(() => {
    throw new Error("a bundled font is missing");
  });
  const resvg = new Resvg(withBoldWeight(svg), {
    fitTo: { mode: "width", value: WIDTH },
    background: "white",
    font: { fontBuffers: fonts, defaultFontFamily: "Source Sans 3", loadSystemFonts: false },
  });
  const image = resvg.render();
  try {
    return image.asPng();
  } finally {
    image.free();
    resvg.free();
  }
};
