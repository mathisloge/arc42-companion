# Attribution

`characteristics.yml` in this folder is material adapted from Q42, the quality model of arc42. It is licensed under the Creative Commons Attribution-ShareAlike 4.0 International licence (CC BY-SA 4.0): see `LICENSE` in this folder and <https://creativecommons.org/licenses/by-sa/4.0/>. The rest of the `arc42-companion` package is MIT.

arc42-companion is an independent project, not affiliated with or endorsed by the arc42 authors. Nothing here is shipped unchanged.

## Source

The source is pinned to the upstream commit the file was generated from. The same pin is recorded in `shared/arc42-cc-by-sa/ATTRIBUTION.md` of the repository, which the generating script reads.

| Source | Licensor | Pin | Adapted into |
|---|---|---|---|
| [Q42, quality.arc42.org](https://github.com/arc42/quality.arc42.org-site) | the arc42 community | `549dc6966d7d03e34f694458762f2b21f5399d94` (2026-12-02) | `characteristics.yml`: the nine dimensions, every characteristic with its dimension tags and page URL, and the synonym to canonical mapping |

## Changes

The file keeps, from the pages under `_qualities/` and `_data/standard_tags.yaml` of the source: the name of each characteristic, its dimension tags, the URL of its page on quality.arc42.org, and the names that stand for it (the site's alias pages and the names a page lists as "aka"). The tag of a characteristic is the last part of its page URL, in lower case. No definition, related quality, standard or requirement example is copied.

## Refreshing

An upstream refresh is manual: bump the pin in `shared/arc42-cc-by-sa/ATTRIBUTION.md` and in this file, regenerate the list with `node scripts/build-q42-characteristics.mjs`, and release. This folder is the only copy of the list.
