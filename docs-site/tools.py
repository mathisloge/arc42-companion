# /// script
# requires-python = ">=3.12"
# dependencies = [
#   "zensical==0.1.7",
#   # Zensical's fork of mike is not on PyPI.
#   "mike @ https://github.com/squidfunk/mike/releases/download/2.2.0%2Bzensical-0.1.2/mike-2.2.0%2Bzensical.0.1.2-py3-none-any.whl",
# ]
# ///
"""Run a tool of the documentation site: `uv run --locked --script docs-site/tools.py zensical build`.

`tools.py.lock` holds the exact version and hash of both tools and of everything they depend on,
and uv installs nothing else. After a change above: `uv lock --script docs-site/tools.py`.
"""

import subprocess
import sys

sys.exit(subprocess.run(sys.argv[1:]).returncode)
