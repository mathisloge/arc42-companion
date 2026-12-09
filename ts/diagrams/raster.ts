/**
 * Rasterising a preview's SVG to PNG with resvg-wasm (ADR 0026). D2 embeds its fonts as
 * WOFF2, which resvg cannot read, so the bundled Source Sans 3 (OFL) is passed in; the build
 * copies it from the `source-sans` package into `build/fonts/`, with its `OFL.txt`.
 */
import { readFile } from "node:fs/promises";

import { initWasm, Resvg } from "@resvg/resvg-wasm";

/** Turns an SVG into PNG bytes; rejects when it cannot. */
export type Rasteriser = (svg: string) => Promise<Uint8Array>;

/** The width of every preview PNG, in pixels. */
const WIDTH = 1200;

// ts/diagrams/ in development and build/diagrams/ when installed sit two levels below the package.
const FONT = new URL("../../build/fonts/SourceSans3-Regular.ttf", import.meta.url);

let wasm: Promise<void> | null = null;

/** The real rasteriser: resvg-wasm with the bundled font and no system fonts. */
export const rasterise: Rasteriser = async (svg) => {
  wasm ??= readFile(new URL(import.meta.resolve("@resvg/resvg-wasm/index_bg.wasm"))).then((bytes) =>
    initWasm(bytes),
  );
  await wasm;
  const font = await readFile(FONT).catch(() => {
    throw new Error("the bundled font is missing");
  });
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: WIDTH },
    background: "white",
    font: { fontBuffers: [font], defaultFontFamily: "Source Sans 3", loadSystemFonts: false },
  });
  const image = resvg.render();
  try {
    return image.asPng();
  } finally {
    image.free();
    resvg.free();
  }
};
