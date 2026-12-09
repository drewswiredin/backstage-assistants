# AI Assistants for Backstage

[![npm](https://img.shields.io/npm/v/@drewswiredin/backstage-plugin-assistants)](https://www.npmjs.com/package/@drewswiredin/backstage-plugin-assistants)
[![CI](https://img.shields.io/github/actions/workflow/status/drewswiredin/backstage-assistants/ci.yml?branch=main&label=CI)](https://github.com/drewswiredin/backstage-assistants/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)

An AI chat plugin for Backstage. Assistants can search your software catalog and TechDocs, call Backstage actions and MCP servers using the signed-in user's permissions, and be configured directly in the UI.

**Documentation:** [drewswiredin.github.io/backstage-assistants](https://drewswiredin.github.io/backstage-assistants/)

> **Compatibility:** Requires Backstage 1.56 or later using the new frontend system (`createApp` from `@backstage/frontend-defaults`) and Node 22.12 or later. Legacy apps built on `@backstage/app-defaults` are not supported.

## Demos

**Explaining a system:** The assistant searches the catalog and TechDocs, reads the relevant pages, and responds with summary tables and a Mermaid architecture diagram.

https://github.com/user-attachments/assets/5891c498-5181-42d7-81bb-1af57e4d465c

**Running a scaffolder template:** The assistant renders the template's own input form inside the chat thread and asks for user approval before executing it.

https://github.com/user-attachments/assets/b0d3c659-8f9a-481c-b951-83532c3c0e12

**UI tour:** A walkthrough of the homepage composer, side panel, full chat page, and admin editor.

https://github.com/user-attachments/assets/15649e1a-a80c-44c1-810e-fbe44fd18478

## Features

- **Catalog and TechDocs search:** Built-in tools for searching and reading the software catalog and TechDocs, plus an optional [semantic search module](docs/semantic-search.md) that indexes everything Backstage search collects.
- **Per-user Backstage actions:** [Backstage actions](docs/tools.md) run with the calling user's credentials and permissions, including rendering and running scaffolder templates inline.
- **External MCP servers:** Connect to [MCP servers](docs/mcp.md) over HTTP, SSE, or stdio using shared credentials, per-user Backstage auth tokens, or the server's own OAuth flow.
- **Tool approval controls:** Configure an [approval gate](docs/approvals.md) so selected actions and MCP tools require explicit user confirmation before running.
- **Multiple UI surfaces:** Includes a dedicated chat page at `/assistants`, an optional [side panel](docs/frontend.md#panel) that can read the current page and navigate within the portal, and an optional [homepage composer](docs/frontend.md#homepage).
- **In-app administration:** Admins can create and edit assistants (prompts, allowed models, tools, and group access) directly from the UI without redeploying.
- **Flexible providers and storage:** Works with OpenAI, Anthropic, Azure OpenAI, any OpenAI-compatible [provider](docs/providers.md), or custom backend provider modules, backed by SQLite, Postgres, or MySQL.
- **Browser-side client tools:** Other Backstage plugins can register custom [client tools](docs/client-tools.md) that execute directly in the browser with the user's session credentials.

## Quick start

Install the frontend and backend packages:

```bash
yarn --cwd packages/app add @drewswiredin/backstage-plugin-assistants
yarn --cwd packages/backend add @drewswiredin/backstage-plugin-assistants-backend
```

Register the frontend plugin in your app:

```ts
// packages/app/src/App.tsx
import { createApp } from '@backstage/frontend-defaults';
import assistantsPlugin from '@drewswiredin/backstage-plugin-assistants/alpha';

export default createApp({ features: [assistantsPlugin] });
```

Add the backend plugin:

```ts
// packages/backend/src/index.ts
backend.add(import('@drewswiredin/backstage-plugin-assistants-backend'));
```

Configure a model provider and enable the plugin's actions in `app-config.yaml`:

```yaml
# app-config.yaml
assistants:
  defaultModel: openrouter:anthropic/claude-sonnet-5
  builtinActions: true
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
      - assistants
```

Start Backstage and navigate to `/assistants` to try the default seeded assistant. For a full setup walkthrough, see [Getting started](docs/getting-started.md).

## Packages

| Package                                                                                                                          | Description                           |
| -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| [`@drewswiredin/backstage-plugin-assistants`](packages/assistants)                                                               | Frontend plugin (new frontend system) |
| [`@drewswiredin/backstage-plugin-assistants-backend`](packages/assistants-backend)                                               | Backend plugin                        |
| [`@drewswiredin/backstage-plugin-assistants-common`](packages/assistants-common)                                                 | Shared types and permissions          |
| [`@drewswiredin/backstage-plugin-assistants-backend-module-semantic-search`](packages/assistants-backend-module-semantic-search) | Semantic search (Postgres + pgvector) |

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) for local development instructions and [SECURITY.md](SECURITY.md) for reporting vulnerabilities.

## License

Apache-2.0. Includes MIT-licensed components from `assistant-ui`; see [packages/assistants/THIRD_PARTY_NOTICES.md](packages/assistants/THIRD_PARTY_NOTICES.md).
