# Security policy

## Reporting a vulnerability

Report it privately through GitHub: on the repository's **Security** tab, choose **Report a vulnerability**. Please do not open a public issue.

Include what you found, how to reproduce it and the version (`npx arc42-companion --version`, or the version in `.claude-plugin/plugin.json`). You get an answer within 14 days.

## Supported versions

Only the latest release is fixed. arc42-companion is pre-1.0.

## Scope

The plugin's skills run in Claude Code with your permissions, and its `arc42-companion` tool reads and writes files in your documentation. A report is in scope when a skill or the tool does something you did not ask for. That includes writing outside the documentation, running commands the skill does not name, or a crafted document making the tool execute code.
