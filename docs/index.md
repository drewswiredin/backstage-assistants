# AI Assistants for Backstage

An AI chat plugin for Backstage. Assistants can search your software catalog and TechDocs, run Backstage actions and MCP tools with the signed-in user's permissions, and be managed directly inside the portal.

## Demos

Click any screenshot to watch the full video.

**Explaining a system:** Searching the catalog and TechDocs, reading the relevant pages, and answering with tables and a Mermaid diagram.

[![Explaining a system in the side panel (watch video)](images/explain-system.png)](https://github.com/user-attachments/assets/5891c498-5181-42d7-81bb-1af57e4d465c)

**Running a scaffolder template:** Rendering a template's input form with an owner picker inline in the chat, then waiting for approval before executing.

[![Running a scaffolder template with an owner picker in the side panel (watch video)](images/create-project.png)](https://github.com/user-attachments/assets/b0d3c659-8f9a-481c-b951-83532c3c0e12)

**UI tour:** Walkthrough of the homepage composer, collapsible side panel, full chat page, and in-app assistant editor.

[![UI tour of the homepage composer, side panel, chat page, and admin editor (watch video)](images/ui-tour.png)](https://github.com/user-attachments/assets/15649e1a-a80c-44c1-810e-fbe44fd18478)

## Key capabilities

- **Catalog and documentation search:** Assistants search the software catalog and TechDocs and read full pages to answer questions. Adding the [semantic search module](semantic-search.md) enables hybrid semantic, fuzzy, and keyword search across every source indexed by Backstage search.
- **Per-user Backstage actions:** Assistants invoke Backstage actions (such as looking up entities, querying docs, or running scaffolder templates) using the credentials and permissions of the person asking.
- **External MCP servers:** Connect assistants to external MCP servers using shared credentials, per-user Backstage auth tokens, or the server's own OAuth sign-in flow.
- **Tool approval controls:** Any action or MCP tool you list in configuration pauses for explicit user approval in the chat before executing.
- **Chat page, side panel, and homepage composer:** Offer assistants through a full-page chat view, a collapsible side panel that can inspect the current page and navigate the portal, and a composer widget on the Backstage home page.
- **In-app assistant management:** Admins configure each assistant's system prompt, models, tools, and user or group access through an in-app editor, with changes taking effect immediately on save.

## Getting started

- [Getting started](getting-started.md): Install the plugins, configure a model provider, and talk to the seeded assistant.
- [Chat page, panel, and homepage](frontend.md): Enable and customize the three frontend surfaces.

## Configuration

- [Model providers](providers.md)
- [Actions and tools](tools.md)
- [MCP servers](mcp.md)
- [Approvals](approvals.md)
- [Permissions](permissions.md)
- [Semantic search](semantic-search.md)

## Operations and reference

- [Run in production](production.md): Multi-replica deployments, database upgrades, logging, and troubleshooting.
- [Security](security.md): Data sent to external services, database storage, and prompt injection mitigations.
- [Reference](reference.md): Configuration keys, startup errors, HTTP routes, and frontend exports.

## Extending the plugin

- [Client tools](client-tools.md): Register custom tools that run in the browser with the user's credentials.
- [Custom model providers](providers.md#add-a-provider-type-from-a-backend-module): Add a new provider type from a backend module.

## Packages

| Package                                                                    | Role                                  |
| -------------------------------------------------------------------------- | ------------------------------------- |
| `@drewswiredin/backstage-plugin-assistants`                                | Frontend plugin (new frontend system) |
| `@drewswiredin/backstage-plugin-assistants-backend`                        | Backend plugin                        |
| `@drewswiredin/backstage-plugin-assistants-common`                         | Shared types and permissions          |
| `@drewswiredin/backstage-plugin-assistants-backend-module-semantic-search` | Semantic search module                |

Source repository: [github.com/drewswiredin/backstage-assistants](https://github.com/drewswiredin/backstage-assistants)
