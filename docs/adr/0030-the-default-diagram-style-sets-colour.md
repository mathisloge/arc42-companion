<a id="adr-0030"></a>
# ADR-0030 The default diagram style sets colour, and colour is never the only cue

| | |
|---|---|
| Status | accepted |
| Date | 2026-12-22 |

## Context and problem

The classes of the default style set shape, border and line width, never colour, so that one style works on light and dark pages. The diagrams are plain as a result: the system a diagram is about differs from its neighbours only by a thicker border. D2 0.11 also draws container borders at 30 % opacity, so the dashed border of `boundary` almost disappears.

A class cannot switch its colour for dark mode, because D2 rejects theme colour codes such as `B1` in a class. D2 does let a style file replace the whole palette, once for light and once for dark, with `theme-overrides` and `dark-theme-overrides`.

## Decision drivers

- The subject and the `key` connection stand out at once.
- The style works on light and dark pages, and in greyscale.
- Skills rely on the names of the eight classes.
- A team wants its own colours.

## Considered options

- Filled: our own system is a filled block, external systems have no fill and a dashed border
- Quiet: neutral greys, and the subject has an accent-coloured border
- Drawing: thin lines and sharp corners, and the subject has a double border
- Keep classes without colour
- Ship several styles to choose from

## Decision outcome

Chosen option: Filled, because our own system stands out at once, neighbours stay dashed, and both still hold in greyscale.

- **Palette and accent.** The palette sits in the two overrides. The accent colour marks only `subject`, `boundary` and `key`, and is one value that is legible on both backgrounds. Fill, line width and dashes carry the meaning on their own.
- **Brand colours or an own file.** A user can give brand colours, which `arc42-setup` writes into both palettes, or bring a complete style file. A complete file defines the eight classes. Each further class needs a legend entry.
- **Setup warns about low contrast and does not block.**
- **An existing style file is never replaced.** `arc42-setup` Revise offers the new default.

## Consequences

- Good, because the subject, the neighbours and the `key` connection can be told apart without reading the legend.
- Good, because the visible border of `boundary` is back.
- Good, because the look is free while the class names stay fixed.
- Bad, because the style block that every Markdown diagram carries grows from about 500 to about 1,400 characters. Each palette is written on one line, so the block stays at about 20 lines.
- Bad, because the accent reaches 3.7:1 on the light page and 3.3:1 on the light fill of `boundary`: enough for lines, too little for text.
- The review preview bundles a bold font, because the label of a `key` edge is bold.

## Pros and cons of the options

The three styles were compared on this repository's eight diagrams, each in light and dark.

- **Quiet:** good as the safe choice. Its subject stands out less than a filled one.
- **Drawing:** good for its character. It separates the levels of a diagram least.
- **Keep classes without colour:** good, because the style block stays short. The subject and the `boundary` border stay hard to see.
- **Several styles:** good for choice. Each style adds a legend, tests and previews to maintain, and brand colours give most of the benefit.
- **The palette in a file of its own, imported by the style:** the import fails in D2.js, which does not see the file, so the palette stays in the style file.
