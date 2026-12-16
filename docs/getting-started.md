---
title: Install and configure
description: >-
  Install the AI Assistants plugin for Backstage, connect a model provider, and start chatting. Runs on SQLite, Postgres, or MySQL.
---

# Getting started

## Requirements

- **Backstage 1.56 or later** using the new frontend system (`createApp` from `@backstage/frontend-defaults`) and the new backend system (`@backstage/backend-defaults`). Legacy apps built on `@backstage/app-defaults` are not supported.
- **Node 22.12 or later.**
- **React 18** and **`react-router-dom` ^6.30.2** in your frontend app (peer dependencies).
- **Database:** SQLite, Postgres, or MySQL for the backend plugin. No vector database is needed.
- **Model provider:** An API key for OpenAI, Anthropic, Azure OpenAI / AI Foundry, an OpenAI-compatible endpoint such as [OpenRouter](https://openrouter.ai), or a custom provider registered by a backend module.
- **Signals (recommended):** `@backstage/plugin-signals` in the frontend and `@backstage/plugin-signals-backend` in the backend. When installed, the UI receives live working and unread updates over Signals; otherwise, it falls back to polling.

## Install

From the root of your Backstage repository:

```bash
# Frontend plugin
yarn --cwd packages/app add @drewswiredin/backstage-plugin-assistants

# Backend plugin
yarn --cwd packages/backend add @drewswiredin/backstage-plugin-assistants-backend
```

`@drewswiredin/backstage-plugin-assistants-common` is installed automatically as a transitive dependency.

> **Note on newly published releases:** If you are installing a version published within the last three days, pin the exact version (for example, `yarn add @drewswiredin/backstage-plugin-assistants@<version>`). Yarn's default `npmMinimalAgeGate` otherwise resolves to the previous release.

## Add the frontend plugin

Add the plugin to the `features` array in your app. It automatically registers an **Assistants** sidebar item, so no manual navigation setup is required. (The `/alpha` subpath is Backstage's standard export path for new-frontend-system plugins, not an indication of alpha stability.)

```ts
// packages/app/src/App.tsx
import { createApp } from '@backstage/frontend-defaults';
import assistantsPlugin from '@drewswiredin/backstage-plugin-assistants/alpha';

export default createApp({
  features: [
    assistantsPlugin,
    // ...your other features
  ],
});
```

If your app has `app.packages: all` enabled in configuration, Backstage discovers the plugin automatically without an explicit `features` entry.

The chat page mounts at `/assistants` and reopens the last assistant you used. You can also deep-link to a specific assistant with `/assistants?assistant=<id>` or to a single conversation with `/assistants/threads/<id>`.

To enable real-time working and unread indicators instead of 10-second polling, add Signals to your frontend (along with `@backstage/plugin-signals-backend` in your backend):

```ts
import signalsPlugin from '@backstage/plugin-signals/alpha';

export default createApp({
  features: [assistantsPlugin, signalsPlugin],
});
```

The collapsible side panel and homepage composer are optional modules; see [Chat page, panel, and homepage](frontend.md) to enable them.

## Add the backend plugin

Register the backend plugin in your backend entry point:

```ts
// packages/backend/src/index.ts
backend.add(import('@drewswiredin/backstage-plugin-assistants-backend'));
```

The backend validates its configuration on startup and will fail to start until `assistants.defaultModel` and at least one provider with one model are configured. See [Startup errors](reference.md#startup-errors) for the full list of validation messages.

## Configure

Platform-level settings (model providers, MCP servers, and tool approval rules) live under `assistants` in `app-config.yaml`.

Here is a minimal configuration using OpenRouter and the built-in catalog and TechDocs read tools. Notice that `assistants` must also be listed in `backend.actions.pluginSources` so Backstage's actions service exposes those tools to assistants:

```yaml
assistants:
  defaultModel: openrouter:anthropic/claude-sonnet-5
  builtinActions: true # registers the built-in catalog and TechDocs read tools
  providers:
    openrouter:
      type: openai-compatible
      apiKey: ${OPENROUTER_API_KEY}
      baseUrl: https://openrouter.ai/api/v1
      models:
        - name: anthropic/claude-sonnet-5
          contextWindow: 1000000

backend:
  actions:
    pluginSources:
      - assistants # add catalog, scaffolder, etc. to expose their actions too
```

If `assistants` is omitted from `backend.actions.pluginSources`, assistants will not have access to the built-in tools.

Export the API key in your backend environment rather than committing it to config:

```bash
export OPENROUTER_API_KEY=sk-or-...
```

Database migrations run automatically on startup. When the plugin starts cleanly, you should see an `AI Assistants backend plugin initialized` log entry containing the configured model count, `defaultModel`, `builtinActions` flag, and assistant count.

## First run

On first startup, the backend seeds one default assistant that is available to every signed-in user and configured with the three built-in read tools. Visit `/assistants` to start chatting, or press `Ctrl+/` (`⌘/` on macOS) from any page if you have installed the side panel module.

### Managing assistants in the UI

Individual assistants (their title, description, system prompt, access rules, tools, and allowed models) are stored in the plugin database and managed in the UI rather than in `app-config.yaml`. Users with the `assistant.manage` permission see a gear icon in the chat sidebar that opens the admin editor.

![The assistant editor, with fields for title, starter suggestions, models, access, and system prompt](images/assistant-editor.png)

Exactly one assistant is designated as the **default assistant**. Every signed-in user has access to it, and the side panel opens it by default. Clicking **Make default** in the editor assigns that role and opens the assistant to all signed-in users. The default assistant cannot be deleted or access-restricted until another assistant is designated as the default.

If you upgrade from an older version that did not have a default assistant, the backend automatically promotes the oldest assistant that is already open to all users. If none exists, it logs a `no default assistant` warning until an admin picks one in the editor.

With Backstage's default `create-app` allow-all permission policy, every signed-in user has both `assistant.use` and `assistant.manage`. See [Permissions](permissions.md) to restrict access.

## Next steps

- [Model providers](providers.md): Configure OpenAI, Anthropic, Azure OpenAI, OpenAI-compatible endpoints, and per-model options.
- [Actions and tools](tools.md): Expose Backstage actions to assistants and review a recommended starter setup.
- [MCP servers](mcp.md): Connect external MCP servers with shared credentials, per-user Backstage tokens, or OAuth.
- [Approvals](approvals.md): Require explicit user confirmation before sensitive tools execute.
