"""The ```d2 fences of the documentation site: each becomes an inline SVG at build time.

The page holds each drawing once. It is a popover that `overrides/main.html` also shows while it
is closed, fitted to the text column; opened, it fills the window at the drawing's own size.

`scripts/docs-site.mjs` puts this folder on the Python path and names the pinned D2 in
DOCS_SITE_D2 (`d2lang@<version>`). The diagram's own `d2-config` sets layout and themes.
"""

import html
import os
import re
import subprocess

from pymdownx.superfences import SuperFencesException

# D2's dark theme follows the reader's system. The site has a switch of its own.
SYSTEM_DARK = "@media screen and (prefers-color-scheme:dark){"
SITE_DARK = '[data-md-color-scheme="slate"]{'


def d2_options(language, inputs, options, attrs, md):
    """Accept `title="..."`, the name `page.mjs` gives each diagram: the heading it stands under."""
    options.update(inputs)
    return True


def d2_svg(source, language, class_name, options, md, **kwargs):
    d2 = subprocess.run(
        ["uvx", os.environ["DOCS_SITE_D2"], "--no-xml-tag", "-", "-"],
        input=source,
        capture_output=True,
        text=True,
        encoding="utf-8",
    )
    if d2.returncode != 0:
        # SuperFences shows a fence as plain code after any other exception.
        raise SuperFencesException(f"D2 cannot draw a diagram:\n{d2.stderr}\n{source}")
    svg = d2.stdout.replace(SYSTEM_DARK, SITE_DARK)
    if "prefers-color-scheme" in svg:
        raise SuperFencesException("D2 writes its dark theme in a new way: adapt d2_fence.py")
    # D2 names its drawing after the source, so two equal diagrams on a page open the same one.
    drawing = re.search(r'class="(d2-\d+) d2-svg" width="(\d+)" height="(\d+)"', svg)
    if drawing is None:
        raise SuperFencesException("D2 names its drawing in a new way: adapt d2_fence.py")
    name, width, height = drawing.groups()
    label = html.escape("Diagram: " + options["title"] if "title" in options else "Diagram")
    svg = svg.replace("<svg ", f'<svg role="img" aria-label="{label}" ', 1)
    # The frame keeps the drawing's place in the text while the drawing is open.
    return (
        f'<div class="{class_name}">'
        f'<div style="max-width:{width}px;aspect-ratio:{width}/{height}">'
        f'<div popover id="full-{name}" style="--d2-width:{width}px">'
        # The button takes the focus, so that the arrow keys scroll the drawing around it.
        f'<button type="button" autofocus popovertarget="full-{name}" popovertargetaction="hide"'
        f' aria-label="Close">&times;</button>{svg}</div></div>'
        f'<button type="button" popovertarget="full-{name}">Show at full size</button></div>'
    )
