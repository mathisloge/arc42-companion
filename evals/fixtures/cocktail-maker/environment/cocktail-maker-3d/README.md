# cocktail-maker-3d

Mechanical design of the cocktail machine in Python with build123d (first part: peristaltic pump). Decisions are recorded as ADRs in `docs/`. Points still to check on real parts or to decide are in the chapter 11 Risks and Technical Debt (`docs/modules/ROOT/pages/risks-and-technical-debt.adoc`).

Pump docs in `docs/modules/ROOT/pages/`: `pump.adoc` (overview, bill of materials, interface to the pod), `pump-printing.adoc` (fit coupon, slicer settings), `pump-assembly.adoc` and `pump-service.adoc` (steps in pictures). The model is the Python package `cm3d.pod.pump`.

## Printed parts

The print jobs are in `src/cm3d/pod/pump/prints.py`; the bill of materials comes from the `bom.py` modules in `src/cm3d/` and is written by `uv run cm3d bom` to the pages `structure.adoc` and `purchasing.adoc` (with a CSV per shop).

- `housing`: closed pump housing (pot) with the motor side at the back
- `lid`: lid that guards the rotor and supports it at the front
- `bed_<gap>`: tube bed for the tube gap `<gap>` (1.4 to 2.0 mm), exported as `_body` and `_label`
- `rotor_hub`: hub on the motor shaft that carries the three roller axles and the lock screw
- `rotor_cap`: cap at the front of the rotor with the support bearing
- `fit_coupon`: test piece for the fit values, printed once before the other parts

Printed fit values live only in `cm3d.common.fits` (`src/cm3d/common/fits.py`) and are calibrated with the common fit coupon (`common_fit_coupon`, page `common-printing.adoc`).

## Prerequisites

- [uv](https://docs.astral.sh/uv/) (installs Python 3.12 and the dependencies)
- VS Code extension "OCP CAD Viewer" by bernhard-42, to view the build123d models
- Node.js, only for the docs preview

## Setup

```
uv sync
uv run pre-commit install
```

`pre-commit install` sets up the hooks for the commit and for the commit message (Conventional Commits). `uv run cz commit` is an interactive alternative to `git commit` that writes a valid message.

## Commands

```
uv run cm3d test [-k EXPR] [--fast]   # pytest suite; --fast skips the tests marked slow
uv run cm3d export [pattern]          # print jobs to build/stl and build/3mf, with mesh check
uv run cm3d render [pattern]          # doc pictures (pyvista) and 3D models (GLB) of the docs
uv run cm3d mesh FILE...              # check STL files
uv run cm3d bom [--check]             # bill of materials pages and CSV files; --check only verifies
uv run cm3d vendor fetch [NAME]     # download the vendor CAD files to build/vendor and verify them
uv run cm3d vendor list             # state of every vendor file (ok, missing, mismatch)
uv run cm3d inspect TARGET [--with F] [--section z=5] [--pose L=V] [--sweep L]   # measurements as text
uv run cm3d look TARGET [--with F] [--cut y=12] [--pose L=V] [--sweep L]         # contact sheet to build/look
```

`TARGET` is a print job, a scene or a `module:function` path, and `--with module:function` adds hardware.
`cm3d inspect` prints the shapes, the holes and pins, the walls thinner than `MIN_WALL`, the gap or overlap of each pair, the sections and the sweeps.
`cm3d look` writes one PNG with the iso, bottom, front and right views and one tile per cut, with the section faces filled.
A movable joint and its `RigidJoint` share one label, so `--pose` and `--sweep` find the pair (CM3D-016).

A second-material STL (for example `*_label.stl`) fails `cm3d mesh` alone by design ("not on the bed"); `cm3d export` checks it together with its body.

`cm3d render` writes `docs/modules/ROOT/images/<module>/<name>.png` for every scene in a `scenes.py` module (`cm3d.pod.pump.scenes` gives `pump`) and then fails for every `image::` reference in the pages without a file. The pattern matches `<module>/<name>`, so `cm3d render bottle` renders every picture of the bottle module and `cm3d render bottle/asm-` only its assembly steps. Parts already mounted are grey (`done`), the parts of the step orange (`new`). It also writes `docs/modules/ROOT/attachments/models/<module>/<name>.glb` for every `Model` in a `models.py` module, and fails for every page that embeds a model without a file (CM3D-036). A page embeds a model with an iframe on `_attachments/viewer/index.html?model=<module>/<name>`. The Mini Scales pictures of the pod electronics show the vendor STL and are only rendered after `cm3d vendor fetch` (otherwise `cm3d render` prints FAIL for them).

Vendor files: the vendor CAD files (BIGTREETECH Octopus and TMC5160T Pro STEP, M5Stack Mini Scales STL) are not in the repository, because the BIGTREETECH files state no licence and the Octopus STEP is 24 MB. `cm3d vendor fetch` downloads them to `build/vendor/` and checks size and sha256 against the pinned values; tests that compare a model with a vendor file are skipped without it (CM3D-013).

## Viewer

Open a model in the VS Code extension "OCP CAD Viewer" by running its show module, for example `uv run python -m cm3d.<package>.show`, while the viewer is open.
The viewer is a dev dependency only; the models and the tools do not import it.

## Docs preview

```
npm install
npm run docs
```

Builds the docs of this repository alone with Antora into `build/site` (open `build/site/mechanics/index.html`). The build fails on every warning, for example a broken cross reference.

## Add to the main docs site

The docs are the Antora component `mechanics` (`docs/antora.yml`). To show them in the main docs site, add this entry to `content.sources` in the `antora-playbook.yml` of the main repository:

```yaml
- url: https://github.com/mathisloge/cocktail-maker-3d.git
  branches: main
  start_path: docs
```

The component then appears next to System and Station. The pictures are committed, so the main site needs no CAD tools.
