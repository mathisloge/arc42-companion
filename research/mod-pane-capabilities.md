# What a review-pane mod can show in VS Code and the terminal

Question (issue #15): which UI elements a Claude Code mod Pane offers in Claude Code in VS Code and in the terminal, and whether a mod can open a URL in the browser or start a long-running local process.

Sources, all read on 2026-12-10:

- **[T]** the mod API's type declarations, `claude-code.d.ts`, "Written by Claude Code 2.1.341" (what the engine lays beside a loaded mod as `.claude-plugin/types/claude-code/index.d.ts`; the `plugin-authoring` skill writes the same file). Line numbers below refer to that file.
- **[R]** `plugin-authoring` skill `reference.md`, Claude Code 2.1.341.
- **[X]** the VS Code extension `anthropic.claude-code-2.1.341-linux-x64` (minified `webview/index.js`, `extension.js`), read for behaviour the types leave to "the surface".
- `hooks/register.tsx` and ADR 0026 for the current mod.

## Element table per surface

`$.ui.resolve(e)` hands each surface its own element table; an element a surface lacks renders as a fragment ([T] `interface Elements`, l. 5648–5741).

| Element | terminal | vscode |
| --- | --- | --- |
| Box, Text, Button, Input, Select, Link, Code, Markdown, Progress | yes | yes |
| Svg | **no** | yes |
| Image | yes (kitty / iTerm2 / tmux passthrough, else `alt`) | **`alt` only** ([R] l. 228) |
| Client (own drawing module), Raster | yes | no |
| HTML / a webview of the mod's own | **no** | **no**: no element takes HTML; the VS Code webview draws the engine's element tree itself |

## Capabilities

| Capability | terminal | VS Code | Source |
| --- | --- | --- | --- |
| Rich text | `Text` color, background, dim, bold, italic, underline, strikethrough, inverse; one size; `size` and `weight` ignored | same plus `size` (`caption`…`title`), `weight`, `mono`, `tabular`; always cuts long lines at the end | [T] `TextProps` l. 19744 |
| Model-style Markdown (headings, lists, tables, fences, links) | `Markdown` element, drawn as an assistant reply is; `https:`/`http:`/`file:` links only | same | [T] `MarkdownProps` l. 8625 |
| Highlighted code, line gutter, unified diff | `Code` (`language`, `startLine`, `format: 'diff'`) | same | [T] `CodeProps` l. 2326 |
| Links | `Link`: OSC 8 hyperlink, else text plus dim URL; a click opens what the terminal opens | `Link`; the click is the surface's | [T] `LinkProps` l. 8563 |
| Link opens `path:line` in the editor | no editor; OSC 8 `file:` link opens per terminal (ADR 0026 already rejects relying on it) | likely: the webview's Markdown turns `…#L12` into `:12` and routes file links to `open_file` with a location ([X]); not tested for a mod's `Link`/`Markdown` | [X], unverified |
| Link answered by the mod | `Markdown` `onLinkPress` + `pressableLinks`: a press raises `ui.press` with the `href` | same | [T] l. 8660 |
| Collapsible section | **no element**; build it: a `Button` toggles a state atom and the section draws `display: "none"` | same | [T] `BoxProps.display`, `atom`/`update` |
| Hover reveal | keyed `Box` + `hover: { display: "flex" }` | same | [T] `BoxProps.hover` l. 1328 |
| Sticky header (only part of the pane scrolls) | `Box overflowY="scroll"`: what is above and below stays put | **no**: "Terminal only for now: other surfaces scroll the whole tree" | [T] l. 1445–1458 |
| Horizontal scroll | no, cuts at the edge | no, cuts at the edge | [T] `overflowX` l. 1436 |
| Button styling | `[ label ]`; `variant: "primary"` in accent color; `plain` (`1: label`); `dimColor`; `hover`; `hotkey`; card buttons with a left bar | native button; `variant`, `dimColor`, `hover`; a card Button draws **its label only** | [T] `ButtonProps` l. 1585–1712 |
| Pane placement | `dock` beside the transcript (fullscreen, ≥110 cols) or `inline` above the prompt; `placement: "full"` takes the window | the webview attaches and renders panes (`engine_ui_panes`, `engine_ui_render` in [X]); the seat values it reports are not documented per surface | [T] `Pane` l. 16223, `$.ui.open` l. 11099–11130 |
| Copy to clipboard | `$.ui.copy({ text, surface })` | same | [R] l. 306 |
| Open a URL in the browser programmatically | **no `$.ui` call for it** in 2.1.341; only the person's click on a `Link`. Workaround: `$.process.run(["xdg-open", url])` (`open` on macOS) | same, but `$.process` runs where the CLI runs (on a remote host under Remote-SSH) | [T] `$.ui` l. 3196 ff., `process` l. 5079 |
| Start a long-running local process | yes: `$.process.spawn` from `session.start` lives as long as its loop; `$.process.open` holds a child on stdin/stdout. Both end on unload, reload, lost worker or session exit | same API; the VS Code extension runs the native CLI (`resources/native-binary/claude`), so the hooks worker is the CLI's | [T] l. 5079–5200, [R] l. 331–333, [X] |
| Talk to a local server | `$.http.fetch` / `$.http.stream` (http/https, or `socketPath` for a Unix socket); no server API, the mod is only a client | same | [T] `http` l. 5000 |

## What this means for a host-independent review view

- One element tree serves both: `Markdown`, `Code` (including `format: 'diff'`), `Text`, `Button`, `Link` are common. Svg is VS Code only; the terminal needs the `alt` fallback the mod already has (`hooks/register.tsx` l. 233).
- HTML is out on both: a richer view means a page served by a separate local process, which the mod can start (`$.process.spawn`) and link to (`Link`), but not open by itself except through a platform opener command.
- A sticky header works in the terminal only; in VS Code the whole pane scrolls. Collapsible sections are a toggle the mod draws itself.

## Open uncertainties

- Whether a mod's `Link` or `Markdown` link `path#L12` (or `file:` URL) opens the file at that line in the VS Code editor: inferred from the minified webview 2.1.341, not run.
- Which `placement` VS Code reports for a Pane (dock, inline, full) and whether `placement: "full"` is honoured there: the types describe the terminal and desktop seats only.
- Whether `$.process` is available in a VS Code session: the type comment says "CLI only"; the extension runs the CLI binary, so it should be, but this was not run.
- No changelog entry was found locally; the API is read from the 2.1.341 types. The terminal CLI here is 2.1.337, so a mod targeting 2.1.323+ should feature-check (`"Svg" in elements`) rather than assume.
- `xdg-open` from a mod is a host command: it is under the session's process hooks and the sandbox if `{ sandbox: true }` is set, and does nothing useful over SSH.
