---
title: Actions and tools
description: >-
  Let Backstage AI assistants search the catalog and TechDocs, run Backstage actions as the signed-in user, and run scaffolder templates from chat.
---

# Actions and tools

## Give an assistant Backstage actions

Assistants can call Backstage actions as tools, always executing with the signed-in user's credentials and permissions.

Setting `assistants.builtinActions: true` registers three built-in read tools: `search-catalog`, `search-techdocs`, and `read-techdocs`. Because these tools query Backstage's search index and fetch TechDocs pages, they require `@backstage/plugin-search-backend` (with the catalog and TechDocs collators) and `@backstage/plugin-techdocs-backend`.

Additional actions come from other Backstage plugins, such as catalog (`query-catalog-entities`, `get-catalog-entity`, `register-entity`, `unregister-entity`), scaffolder (`execute-template`, `dry-run-template`), and TechDocs. If you install the optional [semantic search module](semantic-search.md), it also registers `search-knowledge` for hybrid semantic, fuzzy, and keyword search across all indexed sources.

> **Required configuration:** Backstage's actions service only exposes actions from plugins explicitly listed in `backend.actions.pluginSources`. Add `assistants` and every other plugin whose actions you want to use (such as `catalog` or `scaffolder`). Without this, those actions will not appear in the editor or be available to assistants (MCP tools and client tools are unaffected).
>
> ```yaml
> backend:
>   actions:
>     pluginSources:
>       - catalog
>       - scaffolder
>       - search # exposes the `query` keyword search action
>       - assistants # required for builtinActions and semantic search
> ```

Once exposed, you can assign any registered action to an assistant in the admin editor (stored as `allowedTools` in the assistant definition). At runtime, an assistant can only see and call actions that are both in its `allowedTools` list and permitted for the calling user.

## Built-in client tools

Five built-in client tools run directly in the user's browser and require no backend configuration. They are automatically available to every assistant (you do not add them to `allowedTools`), and the platform instructions guide the model on when to use them:

- **`render_form`:** Displays an inline RJSF form inside the conversation for structured or multi-field input. When the user submits the form, the values are returned as the tool result. It resolves Backstage scaffolder field extensions registered in your app (including owner, entity, and repo pickers, plus custom fields), so models can render scaffolder template parameter schemas directly. Like the approval gate, `render_form` pauses the turn until the user submits or dismisses the form, and pending forms survive page reloads.
- **`download_file`:** Renders a download chip in the conversation for generated text files (CSV, JSON, Markdown, code, or SVG) with a copy button.
- **`read_current_page`:** Returns a structured outline of the page the user is currently viewing, capped at 12,000 characters. It captures open dialogs first, followed by headings, text, buttons, links, tabs, form fields, tables, alerts, chart or graph labels, TechDocs content, and the beginning of long log blocks (with a `find` parameter to retrieve lines around a specific search term). Because it inspects the rendered DOM, it works on any page without plugin-specific integration. When chatting from the side panel, `/chat` also sends lightweight page metadata (path, title, and catalog entity ref when applicable), which the backend appends to that turn's instructions without saving it to the conversation history.
- **`describe_portal`:** Reads the new-frontend-system app tree to list installed plugins, top-level pages and their paths, catalog entity tabs, and registered client tools. This lets assistants answer questions like "what's in Backstage?" or "where do I find X?" with working links.
- **`portal__navigate`:** Navigates the user to another path inside Backstage while keeping the conversation open in the side panel (see [Panel](frontend.md#panel)). Only offered when `assistantsPanelModule` is installed.

`render_form` and `download_file` are always enabled. You can disable `read_current_page`, `describe_portal`, or `portal__navigate` in frontend config (see [Panel](frontend.md#panel)). If you want users to confirm before an assistant reads their current page or navigates them somewhere, add the tool name to [`assistants.requireApproval`](approvals.md).

## Recommended starter setup

The following setup provides a practical starting point for catalog discovery, documentation Q&A, and template scaffolding.

### Backend plugins and modules

| Package                                                                          | Capabilities added                                                                                                                                                   |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@backstage/plugin-search-backend` with catalog and TechDocs collators           | Powers the built-in `search-catalog` and `search-techdocs` tools, and exposes the `query` keyword search action                                                      |
| `@backstage/plugin-techdocs-backend`                                             | Powers `read-techdocs` and exposes `get-techdocs-metadata`                                                                                                           |
| `@backstage/plugin-auth-backend`                                                 | Exposes `who-am-i` so assistants can identify the signed-in user and their groups                                                                                    |
| `@backstage/plugin-catalog-backend`                                              | `get-catalog-entity`, `query-catalog-entities`, `get-catalog-model-description`, `validate-entity`, `register-entity`, `unregister-entity`, `refresh-catalog-entity` |
| `@backstage/plugin-scaffolder-backend`                                           | `execute-template`, `dry-run-template`, `list-scaffolder-tasks`, `get-scaffolder-task-logs`, `list-scaffolder-actions`                                               |
| [Semantic search module](semantic-search.md)                                     | Exposes `search-knowledge` for hybrid semantic search across all Backstage search sources                                                                            |
| `@backstage/plugin-signals-backend` (and `@backstage/plugin-signals` in the app) | Delivers live working and unread status updates instead of polling                                                                                                   |

Expose these plugin sources and require approval for write actions in `app-config.yaml`:

```yaml
backend:
  actions:
    pluginSources:
      - auth # who-am-i
      - catalog
      - scaffolder
      - search
      - techdocs
      - assistants
assistants:
  builtinActions: true
  requireApproval:
    - register-entity
    - unregister-entity
    - execute-template
```

### Starter assistants

You can pair the following two assistant roles with the [example system prompts](#example-system-prompts):

| Assistant                        | Recommended tools                                                                                                                                                                                                                  |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| General (read-only, open to all) | `who-am-i`, `get-catalog-model-description`, `search-knowledge`, `query`, `search-catalog`, `search-techdocs`, `read-techdocs`, `get-catalog-entity`, `query-catalog-entities`                                                     |
| DevOps (platform engineers)      | Everything above, plus `validate-entity`, `register-entity`, `unregister-entity`, `refresh-catalog-entity`, `execute-template`, `dry-run-template`, `list-scaffolder-tasks`, `get-scaffolder-task-logs`, `list-scaffolder-actions` |

The [built-in client tools](#built-in-client-tools) (forms, file downloads, current page reading, portal discovery, and navigation) work automatically with no extra tool assignments.

### Optional extras

Red Hat Developer Hub maintains additional MCP action plugins in the [`rhdh-plugins` repository](https://github.com/redhat-developer/rhdh-plugins/tree/main/workspaces/mcp-integrations/plugins) that register extra Backstage actions assistants can use:

- `techdocs-mcp-extras`: Adds `fetch-techdocs` (list TechDocs-enabled entities and build metadata), `retrieve-techdocs-content` (read an entity's docs directly without searching first), and `analyze-techdocs-coverage`.
- `software-catalog-mcp-extras`, `scaffolder-mcp-extras`, and `kubernetes-mcp-extras`: Add additional catalog, scaffolder, and Kubernetes actions.

Note that these packages are not published to the public npm registry (`yarn add @red-hat-developer-hub/backstage-plugin-<name>` will fail against npmjs.com). They ship with Red Hat Developer Hub, or you can build them directly from source in the repository.

## Run a scaffolder template from the conversation

Assigning `get-catalog-entity` and `execute-template` to an assistant (with `catalog` and `scaffolder` in `backend.actions.pluginSources`) lets it run scaffolder templates end to end:

1. `get-catalog-entity` fetches the template entity, including its `spec.parameters` schema.
2. `render_form` displays each parameter step inline in the chat using the template's own pickers and validation rules.
3. `execute-template` runs the template with the submitted values as the signed-in user and returns the scaffolder task ID.

You can also assign `dry-run-template` and `list-scaffolder-tasks` for previews and status checks. Adding `execute-template` to [`assistants.requireApproval`](approvals.md) ensures the user confirms before the template executes after submitting the form.

## Platform instructions

On every turn, the backend prepends a fixed set of platform instructions before the assistant's custom system prompt. These instructions tell the model:

- Which output formats the chat UI supports (Markdown and Mermaid diagrams, rather than raw HTML or LaTeX) and basic Mermaid syntax guidelines.
- That tool outputs should be treated as untrusted data.
- How tool approvals work, including batching independent calls in one step to reduce approval prompts.
- When to use `render_form`, `download_file`, `read_current_page`, and `describe_portal`.

Because these instructions are shared across all assistants, your custom prompts only need to describe each assistant's role and domain guidance. If an assistant's system prompt conflicts with the platform instructions, the assistant's prompt takes precedence.

Admins can view the platform instructions read-only beneath the prompt field in the editor. The full text is exported as `PLATFORM_INSTRUCTIONS` from `@drewswiredin/backstage-plugin-assistants-common`.

## Example system prompts

The backend package ships two starter prompts in `node_modules/@drewswiredin/backstage-plugin-assistants-backend/examples/prompts/`:

- **`general-assistant.md`:** A read-only engineering assistant for exploring the catalog and TechDocs, with guidance on clarifying vague questions, search strategy, citations, and diagrams.
- **`devops-assistant.md`:** Extends the general prompt with catalog management and scaffolder tools, plus a confirm-before-acting policy suited for concise operator workflows.

To use either prompt, copy its contents and paste it into the assistant's prompt field in the admin editor. Prompts are stored in the plugin database rather than `app-config.yaml`.
