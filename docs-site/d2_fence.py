"""The ```d2 fences of the documentation site: each becomes an inline SVG at build time.

`scripts/docs-site.mjs` puts this folder on the Python path and names the pinned D2 in
DOCS_SITE_D2 (`d2lang@<version>`). The diagram's own `d2-config` sets layout and themes.
"""

import os
import re
import subprocess

from pymdownx.superfences import SuperFencesException

# D2's dark theme follows the reader's system. The site has a switch of its own.
SYSTEM_DARK = "@media screen and (prefers-color-scheme:dark){"
SITE_DARK = '[data-md-color-scheme="slate"]{'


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
    # D2 names its drawing after the source, so two equal diagrams on a page share one full view.
    drawing = re.search(r'class="(d2-\d+) d2-svg" width="(\d+)"', svg)
    if drawing is None:
        raise SuperFencesException("D2 names its drawing in a new way: adapt d2_fence.py")
    name, width = drawing.groups()
    return (
        f'<div class="{class_name}">{svg}'
        f'<button type="button" popovertarget="full-{name}">Show at full size</button>'
        f'<div popover id="full-{name}"><div style="width:{width}px">{svg}</div></div></div>'
    )
