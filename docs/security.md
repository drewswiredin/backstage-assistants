---
title: Security
description: >-
  What data the AI Assistants plugin for Backstage sends to model providers and stores, and how it limits prompt injection.
---

# Security

## Secret handling and visibility

- Assistant system prompts and access policies are never sent to the chat UI; they are only returned by `assistant.manage` endpoints.
- `providers.*.apiKey`, `mcp.servers.*.env`, `mcp.servers.*.headers`, and `mcp.oauth.encryptionKey` are marked as secrets in the config schema so Backstage redacts them from logs, API responses, and the DevTools config viewer.
- The browser only receives a sanitized summary from `GET /status`: assistant titles and descriptions, available models and defaults, resolved tool names and descriptions, approval-gated tool names, and UI options.

## Data sent to external services

On each chat turn, the backend sends the following data to your configured model provider:

- Platform instructions and the assistant's system prompt
- The conversation history (including base64-encoded attachments and previous tool results)
- Outputs from tools invoked during the turn (catalog entities, TechDocs pages, MCP results, and client tool outputs)

When a conversation receives its first reply, the backend also makes one additional model call to generate a thread title. The signed-in user's Backstage identity (entity ref, groups, and credentials) is never sent to the model provider unless a tool explicitly returns it (such as `who-am-i`).

External MCP servers receive only the tool arguments produced by the model and, when elicitation is used, the user's answers to that server's questions. Calls are authenticated with either the server's static credential or the calling user's own token. For servers that run their own OAuth (`provider: oauth`), the backend also communicates with their authorization server for sign-in, token exchange, and refresh requests.

## Data stored in the plugin database

The plugin stores operational data in its own database tables:

- **`assistants` and `assistants_meta`:** Assistant definitions (including prompts and access policies) and the initial seed marker.
- **`threads` and `messages`:** Conversation metadata and full message history (user messages, attachments, assistant replies, and tool results truncated to `toolResultMaxChars`, default `30000`). Deleting a conversation performs a hard delete of its thread and messages. Deleting an assistant hides its threads from the UI without deleting historical rows from `threads` and `messages`.
- **`stream_chunks`:** Temporary streaming buffer for active turns, deleted 60 seconds after each turn completes.
- **`mcp_tool_cache`:** Cached tool listings for per-user MCP servers.
- **`mcp_oauth_tokens`, `mcp_oauth_clients`, and `mcp_oauth_state`:** Used only for MCP servers configured with `provider: oauth`. Access and refresh tokens, registered client secrets, and in-progress PKCE verifiers are encrypted with AES-256-GCM using `mcp.oauth.encryptionKey`. OAuth state rows are deleted on callback or after 10 minutes; user tokens are removed when a user disconnects or when a refresh is permanently rejected.
- **`mcp_elicitations`:** Tracks open MCP elicitation prompts. User responses are cleared as soon as the replica handling the tool call reads them, leaving only the final action status until expiration.

Per-user tokens sourced from Backstage sign-in providers (non-OAuth `userCredentials`) are never written to the database. They are passed in the `x-assistants-credentials` request header and held in memory only for that user's pooled connection. Provider API keys and static MCP credentials live only in Backstage config.

## Untrusted content and prompt injection

Everything returned by a tool (TechDocs pages, catalog fields, MCP responses, and client tool outputs) is treated as untrusted input that could contain prompt injection attempts.

### Untrusted-content markers

Before sending tool results to the model, the backend wraps each result in markers identifying the tool and instructing the model to treat the block as data rather than instructions. Each call's markers include a unique nonce so malicious text inside a tool result cannot prematurely close the wrapper. Markers are applied only in the prompt sent to the model; stored and displayed tool outputs remain unchanged.

User submissions from `render_form` are not wrapped, and you can set `mcp.servers.<id>.untrustedResults: false` if an MCP server already wraps its own outputs.

### Enforced execution controls

Prompt markers reduce the risk of prompt injection, but they are not a hard security boundary. Actual enforcement relies on three mechanisms:

1. **Tool approval gate:** Any tool listed in `assistants.requireApproval` or `mcp.servers.<id>.requireApproval` will not run until the user clicks **Allow** in the chat, regardless of model instructions. Because `requireApproval` defaults to empty, make sure you list every write-capable action (`register-entity`, `unregister-entity`, `execute-template`, and any mutating MCP tool).
2. **Per-user permissions and argument rules:** Approved Backstage actions always execute as the calling user, so Backstage's own permission checks still apply. Shared MCP servers run with a static credential (and are not scoped by Backstage user permissions), whereas per-user MCP servers run with the user's own token so the remote system enforces their access. For strict invariants, `argumentRules` validate arguments on the backend before approval and before execution.
3. **Client tool sandboxing and allowlisting:** Contributed client tools execute in the browser using the user's own credentials, so they can only perform actions the user is authorized to take, and non-read-only or destructive client tools always prompt for confirmation. Although the browser declares available client tools on each `/chat` request, the backend only exposes built-in client tools and contributed tools explicitly assigned to the assistant in the admin editor. A tampered browser request cannot invoke tools an admin has not allowed, and could only trigger code running in that user's own browser under their own session.
