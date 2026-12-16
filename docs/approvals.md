---
title: Tool approvals
description: >-
  Require a user to allow or deny selected Backstage actions and MCP tools in the chat before an AI assistant runs them.
---

# Require approval before a tool runs

Tool approvals are configured globally in `app-config.yaml` rather than per assistant. List Backstage action IDs or client tool names under `assistants.requireApproval`, and MCP server tool names under `assistants.mcp.servers.<id>.requireApproval`. Whenever an assistant invokes a listed tool, the turn pauses and displays an **Allow / Deny** prompt in the conversation before the tool executes.

```yaml
assistants:
  requireApproval:
    - register-entity
    - unregister-entity
    - execute-template
```

## How the approval list is applied

`requireApproval` acts as a global floor across all assistants. Because it lives in deploy-time configuration and has no per-assistant override, admins editing assistants in the UI cannot weaken approval requirements.

- For each turn, the plugin intersects the configured approval list with the assistant's `allowedTools`. Listing a tool that an assistant does not have simply has no effect for that assistant.
- Entries can match Backstage action IDs, namespaced MCP tools (`<server>__<tool>`), or client tool names.
- Built-in client tools are available to every assistant, so listing one here (such as `read_current_page`) requires approval across all assistants.
- If a gated tool is assigned to an assistant but unavailable during a turn (for example, the user lacks permission to see the action or the MCP server is disconnected), the backend logs a warning.

## User experience

When the model calls a gated tool, the response pauses and renders an approval card:

![An approval card in the side panel showing the exact template input, with Allow, Always allow, and Deny buttons](images/approval.png)

- **Allow** executes the tool normally (using the user's credentials for Backstage actions, or the server's configured or per-user token for MCP tools).
- **Always allow** approves the call and automatically approves that same tool for the rest of the conversation. (This option is hidden for per-user MCP servers that set `allowStandingApproval: false`, and is never offered for client tools.)
- **Deny** skips execution and returns an `execution-denied` result to the model so it can respond accordingly.

If the model makes multiple calls to the same gated tool in a single step, they are grouped into one approval card. The platform instructions also encourage models to batch independent tool calls together so users are prompted less frequently.

The approval pause is enforced by the backend before executing the tool, rather than relying on the model to ask for confirmation in text. Pending approvals are persisted in the conversation, so a paused turn survives navigation and page reloads.

Approval is strictly a confirmation step and does not grant extra access: Backstage's per-user authorization checks still run whenever an approved Backstage action executes.
