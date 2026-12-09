# Run command

Every deterministic step runs through the `arc42-companion` CLI at exactly the plugin's version. Replace `<subcommand>` with the step to run.

```sh
npx --yes arc42-companion@0.1.0-dev.12 <subcommand>
```

The release process writes the version into this line. Do not edit it by hand. All forms need Node 24 or later.

## Fallback

Try these in order and use the first that works:

1. `npx`, as above.
2. `pnpm dlx`, with the same package and version.
3. An `arc42-companion` on `PATH` whose `arc42-companion --version` prints exactly the version pinned above.

Without any of these:

- A writing skill still writes its content, says which steps were not validated, and gives one install line: `npm install --global arc42-companion@0.1.0-dev.12`. Q42 tags are proposed from the nine dimensions only, and the skill says characteristics were not checked.
- `arc42-check` stops entirely and reports that the check did not run.
