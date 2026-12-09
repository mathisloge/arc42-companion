# Attribution

Everything in this folder, and in its copies at `skills/<name>/references/arc42/`, is material adapted from arc42 and Q42. It is licensed under the Creative Commons Attribution-ShareAlike 4.0 International licence (CC BY-SA 4.0): see `LICENSE` in this folder and <https://creativecommons.org/licenses/by-sa/4.0/>.

arc42-companion is an independent project, not affiliated with or endorsed by the arc42 authors. Nothing here is shipped unchanged; every adapted file says what was changed.

## Sources

Each source is pinned to the upstream commit the adapted files were taken from. A source that no file has been adapted from yet carries the commit that was current on the date given.

| Source | Licensor | Pin | Adapted into |
|---|---|---|---|
| [arc42 template](https://github.com/arc42/arc42-template), English | Gernot Starke, Peter Hruschka and contributors of the arc42 community | `b0620339647143e1f15a689a97e36ab7fd886b74` (2026-11-28) | `en/labels.yml`: chapter and section headings; `en/help.md`: the help text of each chapter; `en/concept-topics.md`: the categories and topics of possible cross-cutting concepts |
| [docs.arc42.org](https://github.com/arc42/docs.arc42.org-site), the arc42 online manual | Gernot Starke and contributors of the arc42 community | `f1bb4890389aaa69973051c11c93f3f30d05eb55` (2026-12-02) | nothing yet |
| [Q42, quality.arc42.org](https://github.com/arc42/quality.arc42.org-site) | the arc42 community | `549dc6966d7d03e34f694458762f2b21f5399d94` (2026-12-02) | `en/q42-dimensions.md`: the nine dimensions and the stakeholder hints of their pages; the Q42 characteristic list, which lives in the `arc42-companion` package (`data/q42/`), not in this folder |

The Q42 characteristic list is not in this folder: it is data inside the `arc42-companion` package, with its own `LICENSE` and `ATTRIBUTION.md`.

## Header of an adapted file

Every adapted file starts with a comment holding these four lines, in the comment syntax of its format (`#` for YAML, `//` for AsciiDoc, `<!-- -->` for Markdown):

```text
Source: <URL of the upstream file or folder, at the pinned commit>
Adapted from <work> by <licensor>.
Licence: CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/ (LICENSE at the root of this reference folder).
Changes: <what was changed>.
```

## Not bundled

No text of ISO/IEC 25010, of Bass, Clements and Kazman, or of an IEEE standard is bundled here or anywhere in the plugin.

## Refreshing

An upstream refresh is manual: re-adapt the file, change its header and the pin above, and release.
