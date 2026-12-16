# @drewswiredin/backstage-plugin-assistants-backend

Backend plugin for [AI Assistants for Backstage](https://github.com/drewswiredin/backstage-assistants).

Streams chat responses, invokes Backstage actions with the calling user's permissions, and connects to external MCP servers using shared credentials, per-user Backstage tokens, or OAuth. Assistant definitions are stored in the plugin database and edited in the UI, while `app-config.yaml` holds model providers, MCP servers, approval rules, and runtime limits.

Pairs with [`@drewswiredin/backstage-plugin-assistants`](https://www.npmjs.com/package/@drewswiredin/backstage-plugin-assistants).

**Documentation:** [drewswiredin.github.io/backstage-assistants](https://drewswiredin.github.io/backstage-assistants/)

## Requirements

- Backstage 1.56 or later using the new backend system (`@backstage/backend-defaults`).
- Node 22.12 or later.
- SQLite, Postgres, or MySQL for the plugin database. No vector database or Postgres extensions are needed.
- A model from OpenAI, Anthropic, Azure OpenAI, or any OpenAI-compatible endpoint.
- Recommended: `@backstage/plugin-signals-backend` for real-time working and unread status updates instead of polling.

## Install

```bash
yarn --cwd packages/backend add @drewswiredin/backstage-plugin-assistants-backend
```

```ts
// packages/backend/src/index.ts
backend.add(import('@drewswiredin/backstage-plugin-assistants-backend'));
```

## Minimal configuration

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

The backend requires `assistants.defaultModel` and at least one configured provider and model to start. On first startup, it seeds one default assistant accessible to every signed-in user at `/assistants`.

## Documentation

- [Getting started](https://drewswiredin.github.io/backstage-assistants/getting-started/)
- [Model providers](https://drewswiredin.github.io/backstage-assistants/providers/): OpenAI, Anthropic, Azure OpenAI, OpenAI-compatible endpoints, and custom provider modules.
- [Actions and tools](https://drewswiredin.github.io/backstage-assistants/tools/): Backstage actions, built-in tools, and a recommended starter setup.
- [MCP servers](https://drewswiredin.github.io/backstage-assistants/mcp/): Shared credentials, per-user auth, OAuth, and elicitation.
- [Approvals](https://drewswiredin.github.io/backstage-assistants/approvals/) and [Permissions](https://drewswiredin.github.io/backstage-assistants/permissions/)
- [Run in production](https://drewswiredin.github.io/backstage-assistants/production/): Multi-replica deployments, upgrades, logs, and troubleshooting.
- [Security](https://drewswiredin.github.io/backstage-assistants/security/)
- [Reference](https://drewswiredin.github.io/backstage-assistants/reference/): Configuration keys, startup errors, and HTTP routes.

Example system prompts are included in `examples/prompts/`.

## License

Apache-2.0
