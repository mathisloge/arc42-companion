# Target D2 version

Skills write the syntax of one D2 version, pinned here and nowhere else. It moves forward with plugin releases, 1.0 included, and skills never fall back to older syntax. The `arc42-companion` package reads this file for its D2 steps. The D2 version is never recorded in a Setup record.

The target is the version in the command below. Run D2 as `d2` when one is on `PATH`, otherwise as:

```sh
uvx d2lang@0.10.1 <d2 arguments>
```

Check the renderer with `d2 --version`, or Kroki's `/health` on Antora setups. When it is older than the target, name the remedy: for a self-hosted Kroki, an image built with `--build-arg D2_VERSION=<target>`; for the public instance (`kroki-server-url` on `kroki.io`), which cannot be rebuilt, a self-hosted Kroki built that way (a CI service or a compose service) with `kroki-server-url` pointing to it.
