# AI Assistants for Backstage

[![npm](https://img.shields.io/npm/v/@drewswiredin/backstage-plugin-assistants)](https://www.npmjs.com/package/@drewswiredin/backstage-plugin-assistants)
[![CI](https://img.shields.io/github/actions/workflow/status/drewswiredin/backstage-assistants/ci.yml?branch=main&label=CI)](https://github.com/drewswiredin/backstage-assistants/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)

AI chat for Backstage that stays beside you as you work. Open the side panel on any page, ask about what you are looking at, and get answers from your software catalog and TechDocs with tables and diagrams. Assistants can also fill in scaffolder forms, run Backstage actions as the signed-in user, and call MCP servers.

![AI Assistants side panel open beside the Backstage catalog, explaining a system with a component table and an architecture diagram](https://raw.githubusercontent.com/drewswiredin/backstage-assistants/main/docs/images/explain-system.png)

**Documentation:** [drewswiredin.github.io/backstage-assistants](https://drewswiredin.github.io/backstage-assistants/)

**No vector database needed.** The plugin runs on SQLite, Postgres, or MySQL and works with OpenAI, Anthropic, Azure OpenAI, or any OpenAI-compatible endpoint. Postgres with pgvector is only for the optional [semantic search module](docs/semantic-search.md).

> **Compatibility:** Requires Backstage 1.56 or later using the new frontend system (`createApp` from `@backstage/frontend-defaults`) and Node 22.12 or later. Legacy apps built on `@backstage/app-defaults` are not supported.

## See it in action

### Ask from any page

The assistant searches the catalog and TechDocs, reads the relevant pages, and answers in the side panel with tables and an architecture diagram.

https://github.com/user-attachments/assets/5891c498-5181-42d7-81bb-1af57e4d465c

### Fill in a form, approve, and run

The assistant shows a scaffolder template's own form in the conversation, then asks for approval before running it.

![A scaffolder template form with an owner picker, rendered inside the side panel conversation](https://raw.githubusercontent.com/drewswiredin/backstage-assistants/main/docs/images/create-project.png)

![An approval card in the side panel showing the exact template input, with Allow, Always allow, and Deny buttons](https://raw.githubusercontent.com/drewswiredin/backstage-assistants/main/docs/images/approval.png)

https://github.com/user-attachments/assets/b0d3c659-8f9a-481c-b951-83532c3c0e12

### Start on the homepage, continue in the panel

A question asked on the homepage opens in the side panel and can move to the full chat page.

![Homepage chat composers in Backstage, with the conversation continuing in the side panel](https://raw.githubusercontent.com/drewswiredin/backstage-assistants/main/docs/images/home-panel.png)

https://github.com/user-attachments/assets/15649e1a-a80c-44c1-810e-fbe44fd18478

## Features

- **[Side panel](docs/frontend.md#panel) on every page:** Opens beside the page instead of covering it. Resize it, pin it open while you work, or let it collapse to a strip that shows when a reply is ready. Toggle it with `Ctrl+/` (`⌘/` on macOS).
- **Page awareness:** Ask "what does this error mean?" and the assistant reads the page you are on. It can also list what your portal offers and take you there.
- **Rich answers:** Tables, inline Mermaid diagrams with fullscreen pan and zoom, file downloads, image and file attachments, and copy as rich text for Teams or Outlook.
- **Forms in the conversation:** Scaffolder templates render with their own fields and pickers, so users fill in a form instead of describing values in chat.
- **Chat page and [homepage composer](docs/frontend.md#homepage):** A full page at `/assistants` with conversation history, and a homepage widget in four layouts. Conversations move between them and the panel.
- **Catalog and TechDocs search:** Built-in tools search and read both through your existing Backstage search. The optional [semantic search module](docs/semantic-search.md) adds search by meaning.
- **Actions as the signed-in user:** [Backstage actions](docs/tools.md) run with the caller's own credentials and permissions, and an [approval gate](docs/approvals.md) can require confirmation first.
- **MCP servers:** Connect to [MCP servers](docs/mcp.md) over HTTP, SSE, or stdio with shared credentials, per-user Backstage tokens, or the server's own OAuth flow.
- **Any provider:** OpenAI, Anthropic, Azure OpenAI, OpenAI-compatible [endpoints](docs/providers.md) such as OpenRouter, LiteLLM, or Ollama, and custom provider modules.
- **Extensible:** Other Backstage plugins can register [client tools](docs/client-tools.md) that run in the browser with the user's session.
- **Multiple assistants:** Start with the default assistant, then add others with their own prompts, tools, models, and access from the UI.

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
import assistantsPlugin, {
  assistantsPanelModule, // the side panel on every page
} from '@drewswiredin/backstage-plugin-assistants/alpha';

export default createApp({
  features: [assistantsPlugin, assistantsPanelModule],
});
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

Start Backstage and navigate to `/assistants` to try the default seeded assistant. Press `Ctrl+/` (`⌘/` on macOS) on any page to open the side panel. To add the homepage composer, see [Chat page, panel, and homepage](docs/frontend.md). For a full setup walkthrough, see [Getting started](docs/getting-started.md), and for common questions, the [FAQ](docs/faq.md).

## Packages

| Package                                                                                                                          | Description                           |
| -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| [`@drewswiredin/backstage-plugin-assistants`](packages/assistants)                                                               | Frontend plugin (new frontend system) |
| [`@drewswiredin/backstage-plugin-assistants-backend`](packages/assistants-backend)                                               | Backend plugin                        |
| [`@drewswiredin/backstage-plugin-assistants-common`](packages/assistants-common)                                                 | Shared types and permissions          |
| [`@drewswiredin/backstage-plugin-assistants-backend-module-semantic-search`](packages/assistants-backend-module-semantic-search) | Optional semantic search (pgvector)   |

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) for local development instructions and [SECURITY.md](SECURITY.md) for reporting vulnerabilities.

## License

Apache-2.0. Includes MIT-licensed components from `assistant-ui`; see [packages/assistants/THIRD_PARTY_NOTICES.md](packages/assistants/THIRD_PARTY_NOTICES.md).
