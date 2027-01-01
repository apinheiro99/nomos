---
title: Connect Codex, Claude Code, or ChatGPT to NOMOS MCP
version: 1.1.0
updated: 2027-01-01
status: active
doc_type: procedure
domain: nomos-mcp
authority: canonical
source_of_truth: true
rag:
  index: true
---

# Connect Codex, Claude Code, or ChatGPT to NOMOS MCP

## Version history

| Version | Date | Change |
|---|---|---|
| 1.1.0 | 2027-01-01 | Consolidate workflow navigation and align current operating guidance |
| 1.0.0 | 2026-12-31 | Document agent token setup, client configuration, and live tool discovery |

## Objective

Connect an MCP client to NOMOS using the agent's own MCP bearer token, then confirm that the client discovers NOMOS tools. This procedure covers Codex CLI, Claude Code, and ChatGPT's existing custom MCP plugin path.

## Before connecting

- The MCP endpoint is the NOMOS server's `/mcp` endpoint. Replace `<NOMOS_BASE_URL>` with the base server URL supplied for the target environment, without a trailing `/mcp`; the full MCP address appends `/mcp` once; do not infer a production or staging address from this repository.
- The client machine must be able to reach that endpoint. Direct HTTP works only when network routing, DNS, and firewall policy allow the client to reach NOMOS. NOMOS production currently has an OpenAI Secure MCP Tunnel for ChatGPT; the tunnel does not make a private endpoint directly reachable from a developer machine.
- With the database-backed server, every MCP request must send `Authorization: Bearer <agent MCP token>`. A notifier token is different and cannot authenticate MCP calls.
- Create/reveal credentials only in the NOMOS UI. Never put real URLs or tokens in this repository, shell history, issue text, or chat.

## Create or identify the NOMOS agent

1. In NOMOS, open the project and **Actors**, then choose **Add actor → Agent**. If the agent identity already exists, select it instead of creating a duplicate.
2. To create a new agent, enter its Connector account and password. NOMOS validates the account and creates the agent token together; if validation fails, neither is saved.
3. Copy the displayed **Token** and **MCP address** into the client machine's private credential storage. The MCP token is shown only at creation. NOMOS stores its SHA-256 digest, not the token.
4. The agent identity and MCP token are platform-wide. Project actor membership and permissions are configured independently in each project.

The **Install in Claude Code** action under Notifications is for a notifier token used by the `/nomos` wake client. It is not the MCP bearer token described here. Notifier tokens can only read notification pointers and cannot call MCP tools or move cards.

## Configure Codex CLI

Codex CLI, its IDE extension, and ChatGPT desktop on the same host share `~/.codex/config.toml`. Set `NOMOSAUTH` in the process environment using the machine's private secret store, then add this entry to that file. Keep the token value out of `config.toml`:

```toml
[mcp_servers.nomos]
url = "<NOMOS_BASE_URL>/mcp"
bearer_token_env_var = "NOMOSAUTH"
```

Restart Codex and run `codex mcp list` or `/mcp` in the Codex TUI. Confirm that NOMOS is connected and that its tool list is present. If the selected Codex execution environment is remote, it also needs access to the named environment variable and endpoint; a variable on the local host is not automatically available remotely.

## Configure Claude Code

Use an HTTP MCP server entry in the user's private Claude configuration (`~/.claude.json`) so the token reference is not committed with a project. The entry has this shape; substitute the real endpoint locally and keep the environment variable name as shown:

```json
{
  "mcpServers": {
    "nomos": {
      "type": "http",
      "url": "<NOMOS_BASE_URL>/mcp",
      "headers": {
        "Authorization": "Bearer ${NOMOSAUTH}"
      }
    }
  }
}
```

Merge the `nomos` entry into the existing file; do not replace other Claude settings. Set `NOMOSAUTH` in the Claude Code process environment from private credential storage. Then run `claude mcp list`, `claude mcp get nomos`, or `/mcp` in Claude Code and confirm it is connected. If the environment variable is unset or the endpoint is unreachable, discovery fails; diagnose without printing the token.

## Connect ChatGPT

ChatGPT web does not read Codex's local `config.toml`. NOMOS already has a custom MCP plugin connection for the production tunnel. To use that connection, open **Plugins**, select the NOMOS plugin in a new chat, and confirm its tools are present.

To add a custom connection in a workspace where the current Plugins experience is available and your account has permission:

1. Open **Plugins → + → Add custom MCP server** and enter the connection name.
2. Enter the public HTTPS MCP endpoint or select the available Secure MCP Tunnel and its tunnel ID.
3. Configure the MCP bearer authentication for the intended agent, review the tool list, and create the plugin.
4. In a new chat, select the plugin and confirm that NOMOS tools are discovered.

Availability and workspace permissions depend on the ChatGPT plan and administrator settings. Keep the token in the plugin's authentication configuration; never paste it into a chat.

The Secure MCP Tunnel is an OpenAI-hosted route for supported OpenAI products. It runs through the in-network tunnel client and does not install a local MCP connection in Codex CLI. A local Codex client can use a tunnel URL only if that connection is explicitly exposed to and supported by the Codex client; otherwise configure direct HTTP from a network that can reach NOMOS.

## Learn and call NOMOS tools

After connecting, first inspect `nomos_list_projects` and identify the NOMOS project. Use the NOMOS tool family for governed state. Common patterns:

| Goal | First call | Next call |
|---|---|---|
| Read project and live statuses | `nomos_list_projects` | `nomos_get_project` with its `project_id` |
| Resume an assigned Task | `nomos_get_task_context` with the project and item identifiers | `nomos_get_transitions` when the exact transition artifact is not already in context |
| Check a proposed transition | `nomos_simulate_transition` | `nomos_execute_transition` only after reading the active workflow contract and required artifact |
| Create a Task or Story | `nomos_get_card_contract` | Call the matching create operation with the exact required sections and assignee rules from the live schema |
| Choose work by board order and WIP | `nomos_next_work_item` | Read the selected card and current state before acting |

Tool names, required parameters, enums, and full JSON Schemas can change with the deployed server version. Read the client's live tool descriptions and input schemas before making a call; use [`NOMOS MCP Operational Reference`](01_NOMOS_MCP_Operational_Reference.md) for the decision rules and [`packages/server/mcp-capabilities.json`](../../packages/server/mcp-capabilities.json) for the repository inventory. Never invent a field or send a partial transition artifact.

For status changes, follow `nomos_get_transitions` and `nomos_execute_transition`; do not use lower-level Connector tools to bypass NOMOS admission. Treat `DENY` as denied and reconcile an `UNCERTAIN` result by reading current state before considering another write.

## Verify and recover

- `401`: verify that the configured value is the agent's MCP token and that the bearer header is sent. A notifier token is not accepted at `/mcp`.
- No route/connection timeout: verify endpoint spelling and network reachability from the exact client execution environment.
- Connected but no expected tools: refresh/restart the client and inspect its discovered tool list; compare with the live NOMOS server version.
- Permission denial: confirm that this agent is a member of the NOMOS project with the required permission. Do not create or change credentials through MCP.
- Token unavailable: a person with NOMOS UI access must revoke and recreate the agent token, then update its authorized client configuration. Never attempt to recover the plaintext token from the database.

## See also

- Uses [[01_NOMOS_MCP_Operational_Reference|NOMOS MCP Operational Reference]] for operation choice and governance rules.
- Uses [[../operations/00_Current_Access_and_Workarounds|Current Capability and Access Status]] for the current ChatGPT path and operational limits.
- Codex MCP setup: [OpenAI Codex MCP documentation](https://developers.openai.com/codex/mcp).
- Claude Code MCP setup: [Claude Code MCP documentation](https://docs.anthropic.com/en/docs/claude-code/mcp).
- ChatGPT custom server setup: [OpenAI Help Center](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt).
- OpenAI private-server route: [Secure MCP Tunnel documentation](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels).
