# Research: how an agent waits for a click in a local browser review

Ticket: issue #16 (map #14, blocks #19). Context: ADR 0026 reviews each write unstaged; `arc42-companion changes` prints the Change summary. The plan is a local web viewer, started by the CLI, where the user clicks Yes or No.
Researched 2026-12-10 against primary sources: the Claude Code docs (code.claude.com, local CLI 2.1.337), the Codex docs and the `openai/codex` source at tag `rust-v0.175.0` (released 2026-12-09), the VS Code source at tag `1.150.0` (2026-12-09), the Node.js v24.24.0 docs, Microsoft Learn's WSL pages (updated 2026-06-02) and the MCP specification 2025-11-25. Cursor has no primary source; see §1.3.

## TL;DR

- **Do not make the click depend on one long blocking tool call.** The hosts differ too much: Claude Code allows 10 minutes at most in the foreground, Codex returns after at most 30 s and expects the model to poll, and Cursor publishes no limits.
- **Recommended pattern: detached server + short `status`/`wait` calls + chat fallback.**
  - `review open` starts a detached server, opens the browser and returns at once with the URL.
  - The skill ends its turn with the Change summary and "click Yes or No in the browser, or answer here".
  - The next turn reads the decision with `review status`, which returns at once.
  - On Claude Code the skill can also start `review wait` with `run_in_background`. When the user clicks, the command exits and the agent continues without the user typing anything. Background commands have no time limit in interactive sessions.
- **Sandboxes block the server.** Claude Code's Linux sandbox gives a command a private `localhost` that the user's browser cannot reach; the sandbox is off by default. Codex's default `workspace-write` sandbox on Linux denies `bind` and `listen` outright. On both hosts the server has to run outside the sandbox: through `excludedCommands` in Claude Code, and through an escalation request in Codex.
- **Opening the browser:** use `$BROWSER` when it is set. VS Code Remote sets it to a helper that opens the URL on the user's local machine. Otherwise use `open` on macOS, `cmd /c start` on Windows, `explorer.exe` under WSL and `xdg-open` on a Linux desktop. On a bare SSH session, open nothing. **Always print the URL as well.**
- **Port and security:** call `listen(0, '127.0.0.1')`. Use a 256-bit per-run token, send no CORS headers, check `Host` and `Origin` (the MCP spec's DNS-rebinding rule), deny framing, accept one decision and then exit.

## 1. Host limits

| Host (version) | Foreground tool call | Background / long-running | How the agent learns a process ended | Sandbox effect on a localhost server | Source |
|---|---|---|---|---|---|
| **Claude Code** terminal and VS Code (2.1.337) | Default 120 s (`BASH_DEFAULT_TIMEOUT_MS`), maximum 600 s (`BASH_MAX_TIMEOUT_MS`). At the timeout the command **moves to the background**; it is not killed, unless it starts with `sleep` or `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1` is set. | `run_in_background: true`. **No time limit** in interactive local sessions (terminal, desktop, VS Code). Unattended runs (`-p`, SDK, CI, cloud): 30 min by default, 2 h at most; 10 min for a `-p` run given a text prompt. `Monitor` watches: 5 min by default, 30 min at most. | Output goes to a file that the agent reads. Background tasks are cleaned up when Claude Code exits. Wake-up on exit: see §5. | Sandbox **off by default**. Linux/WSL2: a sandboxed command's `localhost` is private, so the host's browser cannot reach a server started there; use `excludedCommands`. macOS: needs `network.allowLocalBinding`, and `open` fails (Apple Events are blocked) unless `allowAppleEvents` is set or `open *` is excluded. | [tools-reference](https://code.claude.com/docs/en/tools-reference) (§ Timeout and output limits, Background commands, Monitor tool); [interactive-mode](https://code.claude.com/docs/en/interactive-mode) (§ How backgrounding works); [sandboxing](https://code.claude.com/docs/en/sandboxing) (§ A command fails to reach a server on localhost; § Security limitations) |
| **Codex CLI** (0.175.0) | `exec_command` waits `yield_time_ms` (default 10 000 ms, clamped to 250–30 000 ms; on Windows the floor is 10 000 ms) and then **returns a `session_id` while the process keeps running**. | Unified exec is stable on all platforms. The model polls with `write_stdin`: empty polls wait 5–300 s, and `background_terminal_max_timeout` defaults to 300 000 ms. At most 64 processes. Managed requirements can switch this off and leave only one-shot `exec_command`. | The model polls. Event-driven wake-up is an open request (openai/codex#32188). | Default `workspace-write` has the network **off**. The Linux seccomp filter in `Restricted` mode denies `bind`, `listen`, `accept` and `connect`, so the server cannot start sandboxed. It needs `sandbox_permissions: require_escalated` (the user approves) or a network-enabled profile. `allow_local_binding` defaults to `false`. | [config-reference](https://developers.openai.com/codex/config-reference) (`background_terminal_max_timeout`, `features.unified_exec`, `sandbox_workspace_write.network_access`); [agent-approvals-security](https://developers.openai.com/codex/agent-approvals-security); source: `codex-rs/core/src/unified_exec/mod.rs` L69–78, `core/src/tools/handlers/shell_spec.rs` L12–15 and L113, `linux-sandbox/src/seccomp.rs` L245–255 |
| **Cursor agent CLI** | No primary source. Community forum reports say a foreground call is moved to a background terminal after about 10 min. | Not documented. | Not documented. | Not documented. | See §1.3 |

### 1.1 Claude Code details worth knowing

- A blocking `review wait` that runs past 10 minutes is not lost: Claude Code moves it to the background and reports the task ID.
- A background command that a *foreground subagent* started ends with that subagent. Start the server from the main conversation, or detach it, which `review open` does anyway.
- On macOS and Linux, stopping a task from `/tasks`, or Claude Code exiting, also stops processes that detached with `setsid`. So the viewer does not outlive the session. That is acceptable, and it is a reason to keep the decision in a state file rather than only in server memory.
- ADR 0026's review-pane mod already gives Claude Code a native Yes/No. The browser viewer matters most for the other hosts and for users without the mod.

### 1.2 Codex details worth knowing

- A blocking CLI *works* in Codex: the process survives the 10–30 s yield, and the model polls it with `write_stdin`. But each poll is a model step, which costs tokens and adds turns. A wait command that returns at once is cheaper.
- On WSL2 the seccomp filter also denies VM sockets, because "in WSL2 they also allow Windows process launch" (`seccomp.rs` L59–62). Inside the Codex sandbox, `explorer.exe <url>` therefore probably fails. *Inferred from the source comment; not tested.*
- Interrupting a turn leaves the exec process running (openai/codex#42717, open). The server's own idle timeout must handle cleanup.

### 1.3 Cursor

On 2026-12-10, `cursor.com/docs/cli/overview` and `cursor.com/docs/agent/tools/terminal` answered with **308 redirects to `docs.grok.com/build/...`** ("Grok Build"). Those pages give no timeout or background limits. Third-party write-ups say Cursor became Grok Build around 2026-11-30 and that `agent`/`cursor-agent` automations keep working. That was **not verified** against a first-party announcement. Treat Cursor as "no limits known": the pattern in §2 must work with plain polling and the chat fallback.

## 2. Viable patterns

| Pattern | How | Pros | Cons |
|---|---|---|---|
| **A. Detached server, non-blocking status, chat fallback** (recommended) | `review open <paths>` spawns the server (`detached: true`, `stdio: 'ignore'`, `unref()`), writes `.arc42/review/<id>.json` (port, token, pid, `decision: null`), opens the browser, prints the URL and exits. The skill ends its turn. Next turn: `review status <id>` prints `yes`, `no` or `pending`. If the user answers in chat, the skill uses that answer and runs `review close <id>`. | Works on every host and every timeout, and costs no model polling. The core stays text, as ADR 0026 requires: the browser is an extra. | The user has to send any message after the click, except on Claude Code (A+). |
| **A+. Pattern A plus a background `review wait`** (Claude Code) | After `review open`, run `review wait <id>` with `run_in_background: true`. It blocks until the click, prints the decision and exits. | The click starts the next agent step without the user typing. There is no time limit in interactive sessions. | Wake-up on exit is not documented (§5). Unattended runs cap it at 30 min / 2 h. |
| **B. One blocking CLI (`review` serves and waits)** | One foreground call that returns the decision. | Simplest code, one call. | Claude Code: moves to the background after at most 10 min. Codex: returns after at most 30 s and the model must poll. Cursor: unknown. The server dies with the call if the host kills it. |
| **C. `Monitor` on the state file or a WebSocket** (Claude Code) | The watch emits one line per decision. | Event-driven. | Deadline of 5 min by default and 30 min at most. Claude-only. Not better than A+. |

**Who runs `git add` or `git restore`?** Recommendation: the server only *records* the decision, and the skill applies it. Then a chat answer and a click take the same code path, and ADR 0026's "Yes runs `git add`, no runs `git restore`" stays in the skill. This is a design choice for #19, not a research finding.

## 3. Opening the browser

Try these in order and stop at the first that applies. **Always print the URL as well.**

1. **`$BROWSER` set** → run it with the URL. VS Code's remote server sets `BROWSER` to `bin/helpers/browser.sh` (`.cmd` on Windows), "a command that opens a browser on the local machine" (`src/vs/server/node/extensionHostConnection.ts` L60–62, VS Code 1.150.0). That covers VS Code Remote-SSH, WSL and Dev Containers terminals.
2. **macOS** → `open <url>`. Inside Claude Code's macOS sandbox, `open` fails with `-600` (sandboxing doc).
3. **Windows** → `cmd.exe /c start "" <url>`. `start` is a `cmd` builtin.
4. **WSL** (`WSL_DISTRO_NAME` set, or `/proc/sys/fs/binfmt_misc/WSLInterop` present) → `explorer.exe <url>` or `cmd.exe /c start "" <url>`. Windows tools run from WSL as `<tool>.exe`, and `cmd` builtins through `cmd.exe /C` (MS Learn, *Working across file systems*). Interop can be disabled; then print the URL only.
5. **Linux with `DISPLAY` or `WAYLAND_DISPLAY`** → `xdg-open <url>`.
6. **`SSH_CONNECTION` set and none of the above** → open nothing. Print the URL and an `ssh -L <port>:127.0.0.1:<port> <host>` hint.

**Can the browser reach the server?**

- *WSL2 NAT mode (default):* a Windows browser reaches a WSL server via `localhost` (MS Learn, *Accessing network applications with WSL*).
- *WSL2 mirrored mode:* `127.0.0.1` works but IPv6 `::1` "is not supported". So bind and print `127.0.0.1`, not `localhost`, which a browser may resolve to `::1`.
- *VS Code remote:* `remote.autoForwardPorts` defaults to `true`, and `remote.autoForwardPortsSource` defaults to `process` on Linux remotes and `output` on Windows/macOS remotes. A listening process is therefore forwarded on its own, and by default (`onAutoForward: notify`) a notification shows. The forwarded **local port can differ** from the remote one (`requireLocalPort` defaults to `false`). The `Host` check must accept any port (`remote.contribution.ts` L227–300).

## 4. Port choice and security checklist

- **Port:** `server.listen(0, '127.0.0.1')`, then read `server.address().port` after `'listening'`. Port 0 lets the OS pick an unused port, so a fixed port cannot collide. **Never omit `host`**: Node then listens on `::` or `0.0.0.0`, which is every interface (Node v24 `net` docs, `server.listen`).
- **Bind loopback only.** The MCP spec says local servers "SHOULD bind only to localhost (127.0.0.1) rather than all network interfaces (0.0.0.0)" (MCP 2025-11-25, Transports § Security Warning).
- **Per-run token:** 32 bytes from `crypto.randomBytes`, base64url. It goes in the URL that opens the page. The page sends it on the decision `POST` in a custom header such as `X-Review-Token`. Compare with `crypto.timingSafeEqual`, and answer 403 on a mismatch. Use the URL fragment (`#t=…`) so the token never reaches server logs or `Referer`.
- **No CORS:** send no `Access-Control-Allow-*` headers and answer `OPTIONS` with 405. A custom header on `POST` forces a CORS preflight, so a foreign page cannot send the decision blind.
- **DNS rebinding:** the MCP spec says servers "MUST validate the `Origin` header … to prevent DNS rebinding attacks" and answer 403 when it is invalid. Also check `Host`: its hostname must be `127.0.0.1`, `localhost` or `[::1]`, with any port (forwarding, §3).
- **Clickjacking** (the button *is* the approval): send `Content-Security-Policy: default-src 'self'; frame-ancestors 'none'` and `X-Frame-Options: DENY`. Load no external assets.
- **One shot:** the first valid decision wins. Later `POST`s get 409. The server writes the state file and exits. An **idle timeout** (for example 30 min) exits it with `decision: null`, because hosts may leave it running (Codex #42717) or kill it.
- **State file** under the git-ignored `.arc42/`, mode `0600`, because it holds the token.
- **Read-only content:** the page shows the Change summary and the diagram that the CLI rendered. Nothing on the page can trigger a write except the one decision.

## 5. Open uncertainties

- **Claude Code wake-up on background exit (A+).** The public docs say background output goes to a file the agent reads. The documentation read here does not say that a background command's exit *starts a new turn* when the session is idle. The CLI's own tool description (2.1.337) says a background command "re-invokes you when it exits". Verify by hand before #19 relies on it.
- **Cursor / Grok Build:** no first-party limits, and the rename comes from third-party sources only.
- **Codex:** no documented hard timeout for an `exec_command` session beyond the yield and poll windows. Whether `require_escalated` for a long-lived server is approved per call or can be allowed by a rule was not checked.
- **Claude Code in VS Code on a remote host:** whether the Bash tool inherits the extension host's `BROWSER` was not tested. It is likely, because the extension runs in the remote extension host whose environment gets `BROWSER`.
- **WSL + Codex sandbox:** that `explorer.exe` is blocked is inferred from a source comment, not tested.
- **Browser-side protection:** Chromium's Local/Private Network Access prompts for public sites that reach loopback were not researched. The checklist above does not rely on them.
