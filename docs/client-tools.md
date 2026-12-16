---
title: Client tools
description: >-
  Register custom tools from any Backstage plugin that AI assistants run in the browser with the signed-in user's session.
---

# Client tools

Some internal systems authenticate directly in the browser under the user's session, such as a Kubernetes cluster behind a cloud identity provider, Azure DevOps, GitHub, or any API your frontend plugins already call with per-user OAuth tokens.

A **client tool** lets an assistant interact with those systems using the user's browser credentials without sending tokens to the backend. Any Backstage frontend plugin or app module can register a client tool using `AssistantClientToolBlueprint`:

1. The browser sends the tool's schema with each `/chat` request.
2. The backend exposes the tool to the model if the assistant is allowed to use it.
3. When the model invokes the tool, the browser executes it locally and returns the JSON result to the conversation.

User credentials stay strictly in the browser, and client tools are never exposed over MCP.

## Assigning and controlling client tools

No backend configuration is required. Once a client tool is registered in your frontend app, it appears in the admin editor's **Tools** section grouped by its namespace (`<namespace>__<tool>`). Assign it to an assistant just like a Backstage action or MCP tool.

- **Allowlisting:** Regardless of what the browser sends on `/chat`, the backend only offers the [built-in client tools](tools.md#built-in-client-tools) plus contributed tools explicitly listed in the assistant's `allowedTools`. Built-in client tools cannot be added manually to `allowedTools` (they are omitted from the picker, rejected on save, and flagged with a warning if present from an older definition).
- **Validation and limits:** The backend ignores any client tool declaration that does not match `<namespace>__<tool>`, uses the reserved `portal` namespace, collides with a server-side tool name, exceeds 4,000 description characters, or exceeds 8 KB of JSON Schema. At most 30 client tools (including built-ins) are accepted per request. Tool outputs are capped by `toolResultMaxChars`, matching server tools.
- **Approvals and sign-in:** Any client tool that is not marked `readOnly: true` (or is marked `destructive: true`) prompts the user for approval on every call, with no **Always allow** option. Read-only client tools only prompt for approval if their name is listed in [`assistants.requireApproval`](approvals.md). If a tool needs an OAuth or custom credential the user has not granted yet, the conversation displays a **Connect** button; dismissing it returns a `not_authorized` error so the model can explain what happened instead of retrying.

## Contribute a tool

Register a client tool from any frontend plugin or app module using `AssistantClientToolBlueprint`:

```ts
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { microsoftAuthApiRef } from '@backstage/core-plugin-api';
import { AssistantClientToolBlueprint } from '@drewswiredin/backstage-plugin-assistants';

const recentBuilds = AssistantClientToolBlueprint.make({
  name: 'recent-builds',
  params: defineParams =>
    defineParams<{ project: string; top?: number }, { builds: unknown[] }>({
      name: 'azure-devops__get_recent_builds',
      title: 'Recent builds',
      description: 'The latest Azure DevOps builds of a project.',
      inputSchema: {
        type: 'object',
        properties: {
          project: { type: 'string' },
          top: { type: 'number', description: 'How many; default 10.' },
        },
        required: ['project'],
      },
      attributes: { readOnly: true },
      auth: {
        kind: 'oauth',
        system: 'Azure DevOps',
        apiRef: microsoftAuthApiRef,
        scopes: ['499b84ac-1321-427f-aa17-267ca6975798/user_impersonation'],
      },
      execute: async ({ project, top = 10 }, { credential, signal }) => {
        const res = await fetch(
          `https://dev.azure.com/my-org/${project}/_apis/build/builds?$top=${top}&api-version=7.1`,
          { headers: { Authorization: `Bearer ${credential}` }, signal },
        );
        if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
        const { value } = await res.json();
        return {
          builds: value.map((b: any) => ({
            id: b.id,
            status: b.status,
            result: b.result,
          })),
        };
      },
    }),
});

export const assistantToolsModule = createFrontendModule({
  pluginId: 'assistants',
  extensions: [recentBuilds],
});
```

Add `assistantToolsModule` to your app's `features`, then enable `azure-devops__get_recent_builds` for your assistant in the admin editor. Tools appear under a **Browser tools** group named after their namespace (`azure-devops` in this example); if contributed by another plugin rather than a module of `assistants`, the group header also shows that plugin's name.

### Blueprint contract

- **`name`, `description`, and `inputSchema`:** `name` must use the `<namespace>__<tool>` format to keep tools distinct from Backstage actions and MCP servers (`portal` is reserved for built-in tools). `description` (up to 4,000 characters) and `inputSchema` (a JSON Schema object up to 8 KB) are sent directly to the model.
- **`attributes`:** `readOnly` and `destructive` follow Backstage action conventions. Non-read-only or destructive tools always prompt for confirmation on every call (without **Always allow**). Read-only tools only prompt when listed in `assistants.requireApproval`.
- **`auth` (optional):** Use `kind: 'oauth'` with a Backstage OAuth `apiRef` and `scopes`, or `kind: 'custom'` with an `acquire({ apis, interactive })` callback for plugins that manage their own tokens (such as Kubernetes auth providers). The runtime tries silent acquisition first; if that fails, it renders a **Connect** button and runs interactive acquisition inside the click handler so browsers do not block the popup. Acquired credentials are only passed to `execute`.
- **`execute(input, { apis, credential, signal })`:** Returns a JSON-serializable result. Use `apis` to call any Backstage frontend API (such as `catalogApiRef` or your plugin's own API) rather than calling `fetch` directly. Thrown errors, timeouts (`timeoutMs`, default 30 seconds, max 120 seconds), declined approvals, and dismissed **Connect** prompts are automatically converted into `{ _error: true, code, message }` objects so the model can report the issue cleanly.
- **`render` (optional with `execute`, required without it):** Customizes how the tool call renders in the chat. If omitted on a tool with `execute`, the default collapsible input/output card is used. For interactive UI-only tools without `execute` (like `render_form`), the `render` component provides the result via `addResult`.
- **`isAvailable({ apis })` (optional):** Return `false` to hide the tool when the host app does not have the APIs or configuration it needs.

### Best practices and provider-managed loops

Return small, focused objects containing only the fields the model needs rather than raw API dumps, and never include tokens or secrets in tool output. All client tool results are wrapped in untrusted-content markers before being sent back to the model (see [Security](security.md)).

When using a custom backend provider module that runs its own tool loop (see [Add a provider type from a backend module](providers.md#add-a-provider-type-from-a-backend-module)), the backend holds the call open while the browser executes it: read-only tools with `execute` run immediately and return their results to the active turn, and UI card tools such as `render_form` return via `addResult`. Client tools that require user interaction first (writes or a **Connect** sign-in) are declined on provider-managed loops with a message explaining why to the model, while backend-gated tool approvals continue to work normally.
