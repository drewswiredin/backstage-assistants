---
title: Model providers
description: >-
  Connect Backstage AI Assistants to OpenAI, Anthropic, Azure OpenAI, or OpenAI-compatible endpoints such as OpenRouter, LiteLLM, Ollama, and vLLM.
---

# Model providers

## Configure a provider

Models are referenced throughout the plugin as `<providerId>:<model>`, where `providerId` is the key you choose under `assistants.providers`. Four provider types are built in, with their corresponding Vercel AI SDK packages bundled with the backend plugin: `openai`, `anthropic`, `azure`, and `openai-compatible`.

You can configure multiple providers at once; all of their models are combined into the available model pool. Each entry under `models` must be an object with a `name` field (plain string lists fail startup validation). `contextWindow`, `reasoning`, and `maxOutputTokens` are optional.

Each example below sits under `assistants.providers` in `app-config.yaml`.

### OpenAI

```yaml
openai:
  type: openai
  apiKey: ${OPENAI_API_KEY}
  models:
    - name: gpt-5.5
      contextWindow: 400000
      reasoning: true
# Model ID: openai:gpt-5.5
```

### Anthropic

```yaml
anthropic:
  type: anthropic
  apiKey: ${ANTHROPIC_API_KEY}
  models:
    - name: claude-opus-5
      contextWindow: 1000000
      reasoning: true
    - name: claude-sonnet-5
      contextWindow: 1000000
      reasoning: true
# Model IDs: anthropic:claude-opus-5, anthropic:claude-sonnet-5
```

### Azure OpenAI / AI Foundry

For Azure, `models[].name` should match your deployment names. Point `baseUrl` at your resource's `/openai` path to use the `v1` API. If you need legacy deployment-based URLs, set `options.useDeploymentBasedUrls: true` and provide a dated `options.apiVersion`.

```yaml
azure:
  type: azure
  apiKey: ${AZURE_API_KEY}
  baseUrl: https://<resource>.openai.azure.com/openai
  models:
    - name: my-gpt-5-5-deployment
      contextWindow: 400000
      reasoning: true
# Model ID: azure:my-gpt-5-5-deployment
```

### OpenAI-compatible endpoints

Use `openai-compatible` with a `baseUrl` for gateways like OpenRouter and LiteLLM, or self-hosted servers that implement the OpenAI API, such as Ollama and vLLM. `apiKey` is required, so use any placeholder value for a server that does not check it:

```yaml
openrouter:
  type: openai-compatible
  apiKey: ${OPENROUTER_API_KEY}
  baseUrl: https://openrouter.ai/api/v1
  models:
    - name: anthropic/claude-sonnet-5
      contextWindow: 1000000
      reasoning: true
    - name: openai/gpt-5.5
      contextWindow: 400000
      reasoning: true
# Model IDs: openrouter:anthropic/claude-sonnet-5, openrouter:openai/gpt-5.5
```

### Per-model options

#### `contextWindow`

Specifies the model's maximum input token limit. The chat UI uses this value to display the context usage gauge. If omitted, the limit is treated as unknown.

#### `reasoning`

Set `reasoning: true` on models that support configurable reasoning effort. When enabled, the chat composer shows a reasoning effort picker next to the model picker.

```yaml
# Under assistants.providers.<id>
models:
  - name: gpt-5.5
    reasoning: true
  - name: my-small-deployment # omitted: no reasoning picker for this model
```

The picker offers a fixed set of tiers (`low`, `medium`, `high`, `max`) plus `Default`. When `Default` is selected, no reasoning parameter is sent so the provider uses its own default (there is no `off` tier). Selections are saved per conversation. At request time, the selected tier is mapped to the provider's parameter:

| Provider type                          | Request option                                                  |
| -------------------------------------- | --------------------------------------------------------------- |
| `openai`, `openai-compatible`, `azure` | `reasoningEffort: <tier>` (`max` is sent as `xhigh`)            |
| `anthropic`                            | `thinking: { type: adaptive }` + `output_config.effort: <tier>` |

Tiers are forwarded directly without hardcoding token budgets. Any reasoning output returned by a model is always displayed in a collapsible **Reasoning** block in the chat, whether or not `reasoning: true` is configured.

> **Anthropic compatibility:** Only enable `reasoning: true` on Anthropic Claude 4.6 or later models. Older Claude models reject the `adaptive` thinking parameter.

#### `maxOutputTokens`

Sets an explicit maximum output token limit per turn. Leave it unset to use the provider's default.

You typically only need this option on an Anthropic-type provider using a custom deployment name (rather than a standard `claude-*` model ID). Because `@ai-sdk/anthropic` falls back to a 4096-token output ceiling for unrecognized model names, a turn may run tool calls and then stop without producing a final reply. Setting `maxOutputTokens` fixes this:

```yaml
# Under assistants.providers.<id>
models:
  - name: my-foundry-deployment # custom deployment name, not a standard claude-* ID
    reasoning: true
    maxOutputTokens: 128000
```

## Add a provider type from a backend module

If you want to integrate a custom cloud SDK or internal AI gateway, you can register a new provider type from a Backstage backend module using `assistantsModelProvidersExtensionPoint`.

Register a factory for your custom `type`. Any `assistants.providers.<id>` block using that `type` is passed to your factory, while its `models` list is parsed as usual:

```ts
import { createBackendModule } from '@backstage/backend-plugin-api';
import { assistantsModelProvidersExtensionPoint } from '@drewswiredin/backstage-plugin-assistants-backend';
import { createGateway } from './gateway';

export default createBackendModule({
  pluginId: 'assistants',
  moduleId: 'gateway-provider',
  register(env) {
    env.registerInit({
      deps: { providers: assistantsModelProvidersExtensionPoint },
      async init({ providers }) {
        providers.addProviderType('gateway', ({ config }) => {
          const gateway = createGateway({ url: config.getString('url') });
          return { languageModel: name => gateway.languageModel(name) };
        });
      },
    });
  },
});
```

```yaml
assistants:
  providers:
    corp:
      type: gateway
      url: https://ai.example.com
      models:
        - name: frontier-large
# Model ID: corp:frontier-large
```

Your factory returns an object with `languageModel`, which returns an AI SDK language model instance. You can also supply an optional `reasoningOptions(name, level)` callback to return `providerOptions` for models with `reasoning: true` (if omitted, no reasoning tier is sent). Built-in provider types cannot be overridden, and configuring an unregistered `type` fails at startup with a list of available types.

### Providers that run their own tool loop

Some agent SDKs or CLI wrappers execute tools inside their own loop instead of returning tool calls for the plugin to run. To support this, set `runsOwnToolLoop: true` on your provider factory.

When enabled, `languageModel(name, turn)` receives `turn.tools`, where each entry includes its JSON Schema and an `execute` function that runs the tool with the plugin's normal behavior (user credentials, approval gates, and argument rules). The provider should emit calls and results as provider-executed tool parts using the names in `turn.tools`.

Interactive tool flows continue to work during a provider-managed loop:

- **Approvals:** Gated calls display the approval card in the chat while the provider waits. Approving runs the tool, denying returns a denial to the model, and **Always allow** covers that tool for the rest of the turn.
- **Client tools:** Browser tools run in the user's browser and return their results to the provider. `render_form` pauses until the user submits, and read-only tools that need no user interaction (`read_current_page`, `describe_portal`, or read-only custom tools) run immediately. Client tools that require an interactive prompt (writes or a **Connect** sign-in) are declined with a message explaining why to the model.
- **MCP elicitation:** Questions from MCP servers render on their tool call card as usual.

Held calls wait up to 10 minutes and can be answered via `POST /held-calls/:id` on any backend replica. Clicking **Stop** cancels the wait.
