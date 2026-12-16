---
title: Run in production
description: >-
  Run AI Assistants for Backstage with multiple replicas, and handle upgrades, logs, and troubleshooting.
---

# Run in production

## Replicas

The backend plugin supports multiple replicas without session affinity. In-progress turns and their output streams are written to the plugin database, so working indicators, the **Stop** button, and resuming an active conversation work consistently regardless of which replica handles each request. Reopening an active conversation replays the output generated so far (including reasoning and tool calls) and tails new chunks roughly half a second behind live output. Stream buffer rows are cleaned up 60 seconds after a turn finishes.

- **Assistant definitions:** Cached in memory per replica. Changes saved in the admin editor take effect immediately on the replica that handled the save and within 60 seconds on other replicas.
- **MCP connections:** Managed per process, with each replica running its own background maintenance task.
- **Signals:** By default, Backstage Signals only reach browsers connected to the replica that emitted the event unless your events service is configured for cross-instance delivery (see the Backstage Signals documentation). While a turn is running, the frontend also polls conversation status every 5 seconds so indicators clear even without cross-instance Signals.

## Upgrading and backups

Database migrations are forward-only and execute automatically on startup. Always upgrade the backend before or alongside schema changes; running an older backend version against a newer schema fails at startup with Knex's `"migration directory is corrupt"` error.

Before upgrading, back up the durable tables together:

- `assistants`
- `assistants_meta`
- `threads`
- `messages`
- If using MCP servers: `mcp_tool_cache`, `mcp_oauth_tokens`, and `mcp_oauth_clients`

The `stream_chunks`, `mcp_oauth_state`, and `mcp_elicitations` tables only store short-lived in-flight state and do not need to be backed up.

## Logs

Key log messages emitted by the backend plugin:

- **Startup:**
  - `AI Assistants backend plugin initialized` (info): Includes counts for configured models, `defaultModel`, `builtinActions`, and assistants.
  - `default assistant designated: the oldest assistant open to every signed-in user` (info) or `no default assistant` (warn): Logged when upgrading from a version without a default assistant designation. If warned, designate a default assistant in the admin editor.
  - `MCP server '<id>' is per-user over stdio` (warn): Noted on startup when a `stdio` MCP server is configured with `userCredentials`.
- **Admin changes:**
  - `default assistant designated` (info): Logs the assistant ID and the admin who made the change.
- **Chat turns:**
  - `chat turn started`, `chat turn finished`, and `chat turn aborted (stop)` (info): Track turn lifecycle.
  - `chat turn errored` (error): Includes the provider error message and response body when available.
  - `chat stream error surfaced to client` (error): Logged when a provider failure is rendered in the conversation as `The assistant couldn't finish this turn: <reason>`.
  - `auto-title failed` (warn): Logged if automatic thread naming fails; the conversation keeps its current title.
- **Tools and approvals:**
  - `Approval gate active for assistant '<id>'` (info): Logged on turns that have at least one approval-gated tool.
  - `assistants.tool.audit` (info): Emitted for every approval decision (Backstage actions log `server: backstage`), gated MCP tool outcome, argument-rule rejection, and MCP elicitation. Includes `user`, `assistantId`, `threadId`, `server`, `tool`, `decision`, and identifying `target` fields.
  - `Assistant action '<name>' is not available; skipping` (warn): An `allowedTools` entry is not exposed by Backstage's actions service.
  - `requireApproval lists tool(s) not available to assistant '<id>': ...` (warn): A gated tool assigned to an assistant did not resolve on that turn.
  - `client tool '<name>' dropped: <reason>` (warn): A browser client tool declaration was rejected (not in the assistant's allowlist, invalid name, collision with a server tool, or over size limits).
- **MCP servers and OAuth:**
  - `MCP server '<id>' tool listing failed: ...` (warn): Refresh failed; the previous tool list remains cached.
  - `MCP server '<id>' not connected; '<tool>' skipped this turn` (warn): A turn attempted to use an unreachable shared server.
  - `MCP server '<id>' does not list tool(s) named in its config: ...` (warn): A tool name in `requireApproval`, `argumentRules`, `approvalPreview`, or a preview's `base.tool` does not match any tool advertised by the server. Check for typos so write tools are not left unguarded.
  - `MCP server '<id>' asked for input: refused (<reason>)` (warn): An elicitation request could not be shown (no active call to attach to, URL mode, unsupported browser, or more than 3 questions on one call) and returned an error to the server.
  - `MCP server '<id>' connect failed for <user>: ...` (warn): A per-user server rejected the user's token or was unreachable; the model is informed.
  - For OAuth-enabled MCP servers: `MCP server '<id>' connected`, `MCP server '<id>' disconnected`, `MCP server '<id>' sign-in failed for <user>: ...`, `MCP server '<id>' token refresh failed for <user>: ...`, and `MCP server '<id>' sign-in expired; the user must connect again`. Tokens, authorization codes, and PKCE verifiers are never logged.

## Troubleshooting

| Symptom                                                                                                           | Cause                                                                                                       | Fix                                                                                                               |
| ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| An assistant shows no tools; log says `Assistant action '<name>' is not available; skipping`                      | `assistants` is missing from `backend.actions.pluginSources`, or `builtinActions` is `false`                | Add `assistants` (and other plugin sources) to `pluginSources`, and set `builtinActions: true` for built-in tools |
| Backend exits with `assistants.defaultModel '<id>' is not one of the configured models`                           | `defaultModel` does not match any `<providerId>:<model>` declared under `assistants.providers`              | Update `defaultModel` to a valid configured model ID                                                              |
| Provider `401` or `403` under `chat turn errored`                                                                 | Invalid API key, wrong `baseUrl` or Azure `apiVersion`, or missing environment variable in the backend      | Verify the key, URL, and that the environment variable is exported to the backend process                         |
| Turn executes tool calls and ends with no final reply on an Anthropic-type provider with a custom deployment name | `@ai-sdk/anthropic` defaults to a 4096-token output ceiling when it does not recognize the model ID         | Set `maxOutputTokens` explicitly on that model in `app-config.yaml`                                               |
| MCP server never becomes reachable; log shows `MCP server '<id>' tool listing failed: ... timed out after <n>ms`  | The server takes longer than `connectTimeoutMs` to start                                                    | Increase `connectTimeoutMs` (servers started via `uvx` or `npx` often need `15000` to `20000`)                    |
| Users see "You are not permitted to use assistants"                                                               | Your permission policy denies `assistant.use`                                                               | Grant `assistant.use`; see [Permissions](permissions.md)                                                          |
| The admin editor gear icon is missing from the sidebar                                                            | Your permission policy denies `assistant.manage`                                                            | Grant `assistant.manage`; see [Permissions](permissions.md)                                                       |
| "Connect GitHub" remains after signing in, or the sign-in popup fails                                             | Missing `github` auth provider in `auth.providers`, or missing `integrations` entry for the configured host | Configure both the auth provider and the integration host so they match `userCredentials`                         |
| An MCP OAuth sign-in popup displays a redirect URI error from the server                                          | The authorization server does not allow the backend's callback URL                                          | Allowlist `<backend>/api/assistants/mcp/oauth/callback` at the server, or configure a pre-registered `clientId`   |
| OAuth popup says "started by a different Backstage user, or your Backstage session could not be confirmed"        | The browser did not send the Backstage session cookie to the callback (blocked third-party cookies or host) | Serve the backend on the same site as the frontend, or allow cookies for the backend domain                       |
