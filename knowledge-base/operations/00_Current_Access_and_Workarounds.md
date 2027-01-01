---
title: NOMOS Current Capability and Access Status
version: 1.4.0
updated: 2027-01-01
status: active
doc_type: procedure
domain: nomos-operations
authority: canonical
source_of_truth: true
rag:
  index: true
---

# NOMOS Current Capability and Access Status

## Version history

| Version | Date | Change |
|---|---|---|
| 1.4.0 | 2027-01-01 | Consolidate workflow navigation and align current operating guidance |

## Purpose

Give a new agent a verified starting point for what can be used now, what remains incomplete, and how to reach the live NOMOS runtime without relying on chat history.

This is a point-in-time operational guide. Code/tests/runtime and live NOMOS/Taiga state override stale prose.

## Current access path

ChatGPT web reaches NOMOS through its configured custom MCP plugin and the production Secure MCP Tunnel. The tunnel is an OpenAI route to the private MCP server; it is not a local Codex CLI connection. A local Codex CLI or Claude Code can connect directly over HTTP only when that machine can reach the NOMOS endpoint and supplies an agent MCP bearer token. Follow [[../mcp/02_Connecting_NOMOS_MCP|Connect Codex, Claude Code, or ChatGPT to NOMOS MCP]] for client setup.

Runtime connection values and tokens stay outside the public repository. Never copy endpoint/token values into tracked source, documentation, logs, or chat. The Claude Code **Install in Claude Code** command uses a notifier token for wake messages; it does not provide the MCP bearer credential.

If NOMOS tools are missing, inspect the configured client connection and use the setup guide. Do not assume another project or connector supplies access.

## Verify current capabilities

Use [[../mcp/01_NOMOS_MCP_Operational_Reference|MCP operational reference]] for tool selection and its linked capability inventory. Read the live tool schema, system status, active workflow and project actors before relying on a feature or permission. Product gaps, current assignments and release evidence belong in live cards and GitLab; a historical Markdown checklist is not current runtime proof.

## Operating Taiga

Use [[05_Taiga_Dogfood_Workflow|Taiga dogfood workflow]] for the current project procedure. The critical rule is: **Taiga is live operational truth; NOMOS governs allowed operations through the active workflow.** Read both immediately before acting.

Direct Taiga mutation is appropriate only for supported non-governed administrative properties. A NOMOS `DENY` is never permission to bypass governance with a lower-level Taiga status/owner mutation.

## Wake and notifications

A wake is only a prompt to look. It is not an execution instruction and may repeat. On wake:

1. read pending NOMOS notifications for the actor/project;
2. read the live Task context and allowed transitions;
3. inspect Taiga/source evidence as required;
4. act only on current authoritative state;
5. mark consumed notification pointers read.

ChatGPT and Claude Code receive notifications; Codex follows [[../workflow/09_Temporary_Codex_Polling|the temporary polling procedure]] until direct delivery is available. A notification transport does not prove that the full workflow completed.

## Claude Code: `/nomos`

1. In the UI, open Notifications, press **Install in Claude Code** and choose the agent. Paste the command in a terminal (Linux or macOS). A new token replaces the agent's previous one.
2. In a chat, `/nomos` lists the projects and `/nomos <project>` connects that chat. Use one chat per project; `/nomos off` disconnects. The line under the prompt reads `● Wake-up on: <project>` (green) or `off` (red: NOMOS does not answer or refuses the token), checked every 30 s. The Chrome extension shows the same on its icon and popup (use the currently published version). The mod updates itself: at chat start and every 10 minutes it compares `~/.nomos-plugin` with `/claude-plugin.zip` (same token), rewrites what changed and asks for `/reload-plugins`. The extension does the same from `/chrome-extension.zip` (admin networks) after one **Choose extension folder** in its popup, and reloads itself.
3. The connection lives in the chat's memory: connect again in a new session.
4. Do not run the local runner (`packages/client/dist/cli.js`) for the same chat, or it is woken twice.

## Failure handling

- `401` from MCP: authentication failed; diagnose without printing the token.
- `DENY`: governance rejected the operation; inspect reasons/allowed destinations.
- `UNCERTAIN`: reconcile/read back; never repeat blindly.
- Connector/runtime disagreement with this KB: trust verified runtime/code, then update the KB.

## Documentation boundaries

- `docs/architecture.md`: durable architecture and invariants.
- `docs/engineering.md`: durable engineering/test standard.
- `knowledge-base/`: NOMOS operating procedures and reusable operational knowledge.
- Taiga/NOMOS: live backlog, state, order, assignment and work evidence.
- GitLab MCP Knowledge Base: GitLab CI/CD, runner, build/release/deploy procedures.
- Temporary investigation material: temporary workspace only; never permanent `docs/` clutter.
