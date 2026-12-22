# The look of the diagrams

How `arc42-setup` writes a style file in the look the user picked: the default style, brand colours, or a complete style file of their own. Read it once the user answers the look question (SKILL.md Start step 2, offer 10; R1 item 12).

The look belongs to a System or Single-repo documentation. A subsystem draws in its system's style.

## 1. An existing style file

It stays byte-identical until the user picks another look in R1 item 12. A guide written beside it takes its legend from the classes that file defines, one row each.

Another look replaces the whole file at its place, under the name it has. Classes the old file defines beyond the eight of section 3 move into the new file unchanged, with their legend rows, because diagrams draw with them. An own file that already defines such a class keeps its own version.

**Default style:** a copy of `companion/diagram-style.d2`.

## 2. Brand colours

One accent and, if the user has one, one neutral for lines, as hex values. For a colour given in another form, propose its hex value and have it confirmed.

1. Start from a copy of `companion/diagram-style.d2`.
2. **Accent**, in four places: `subject` `fill` and `stroke`, `boundary` `stroke`, `key` `stroke`.
3. **Subject text**: run `contrast "#ffffff" "#172033" --on "<accent>"` and write the colour with the higher ratio as `subject` `font-color`.
4. **Neutral**, only when the user gave one, in six places: `B1`, `B2` and `AA2`, in `theme-overrides` and in `dark-theme-overrides`. The default's own line colours differ between the two palettes, so never pass one of them as the neutral.
5. Every other value stays as in the default.
6. **Contrast**: run `contrast "<accent>" "<neutral>" --on "#ffffff" --on "#0d1422"` (the light and the dark page). These colours draw lines, so their limit is 3:1. The subject text of item 3 has the limit 4.5:1.

## 3. A complete style file

The user names a file or pastes it. It is complete when it holds all of these:

- `layout-engine`, `theme` and `dark-theme`, under `vars.d2-config`;
- the classes `subject`, `block`, `external`, `actor`, `boundary`, `node`, `flow` and `key`, because every skill draws with these names.

When one is missing, write nothing of it: name everything that is missing and ask for the completed file or another look. Any other property of the file is the user's choice, so write it as they brought it.

Each further class needs its legend row: ask the user what the class means, all of them in one message.

**Contrast** of each colour the file sets, by what it draws:

| Colour | On | Limit |
|---|---|---|
| a class's `font-color` | the class's `fill`; with none, with `transparent` or with the label outside, both pages | text, 4.5:1 |
| `N1` of each palette | that palette's page, and each class `fill` whose class sets no `font-color` and puts no label outside (`label.near: outside-…`) | text, 4.5:1 |
| `N2` of each palette | that palette's page | text, 4.5:1 |
| a class's `stroke` | both pages | lines, 3:1 |
| `B1`, `B2`, `AA2` of each palette | that palette's page | lines, 3:1 |

A palette's page is its `N7`. Where the overrides set none, it is `#ffffff` for a light theme, `#1e1e2e` for theme 200 and `#000410` for theme 201. Give `contrast` a colour name as its hex value.

## 4. The contrast warning

Take every ratio from the run command's `contrast "<colour>" … --on "<background>" …`, with each colour in quotes. It prints one line per pair and names the limits the ratio misses; apply the limit of what the colour draws.

A low contrast is a warning: write the file as the user chose it. The one sentence of your own in the write message names every colour under its limit with the background, the ratio as printed and the limit: "Low contrast: `#f5b301` is 1.85:1 on the light page (`#ffffff`), where lines need 3:1." Colours that meet their limit go unmentioned. When `contrast` cannot run, say that the contrast was not checked, and give no ratio.

## 5. What a replaced style file leaves behind

An AsciiDoc diagram includes the file and follows it at once. The pages stay unchanged, and the hand-off names what carries the old style, one line each:

- each page with a Markdown D2 fence, an adopted D2 file with a style block (CR-STY-09), or a diagram in the Diagram bridge (CR-STY-06), under the page's owner: "`<owner>`: run `d2` on `<page>`, which refreshes the diagram style" (10.1: "`arc42-quality-scenarios`: run `tree --write`, which refreshes the diagram style");
- each plain Subsystem documentation: "`arc42-setup` in <subsystem>: Revise, refresh the copy of the system's `diagram-style.d2`".
