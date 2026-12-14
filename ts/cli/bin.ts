#!/usr/bin/env node
import { gitFetcher, run, systemBrowser, vsCodeEditor } from "./index.js";

process.exitCode = await run(process.argv.slice(2), {
  cwd: process.cwd(),
  stdout: process.stdout,
  stderr: process.stderr,
  stdin: process.stdin,
  editor: await vsCodeEditor(process.env),
  browser: await systemBrowser(process.env, process.platform),
  fetcher: gitFetcher(),
});
