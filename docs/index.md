---
title: AI chat plugin with a side panel for every page
description: >-
  Open-source AI chat for Backstage in a side panel on every page. Answers from your catalog and TechDocs, scaffolder forms in chat, and MCP tools. No vector database needed.
---

# AI Assistants for Backstage

AI chat for Backstage that stays beside you as you work. Open the side panel on any page, ask about what you are looking at, and get answers from your software catalog and TechDocs with tables and diagrams. Assistants can also fill in scaffolder forms, run Backstage actions as the signed-in user, and call MCP servers.

[![AI Assistants side panel open beside the Backstage catalog, explaining a system with a component table and an architecture diagram](images/explain-system.png)](https://github.com/user-attachments/assets/5891c498-5181-42d7-81bb-1af57e4d465c)

**No vector database needed.** The plugin runs on SQLite, Postgres, or MySQL and works with OpenAI, Anthropic, Azure OpenAI, or any OpenAI-compatible endpoint. Postgres with pgvector is only for the optional [semantic search module](semantic-search.md).

## See it in action

Click a screenshot to watch its video.

### Fill in a form, approve, and run

The assistant shows a scaffolder template's own form in the conversation, then asks for approval before running it.

[![A scaffolder template form with an owner picker, rendered inside the side panel conversation](images/create-project.png)](https://github.com/user-attachments/assets/b0d3c659-8f9a-481c-b951-83532c3c0e12)

[![An approval card in the side panel showing the exact template input, with Allow, Always allow, and Deny buttons](images/approval.png)](https://github.com/user-attachments/assets/b0d3c659-8f9a-481c-b951-83532c3c0e12)

### Start on the homepage, continue in the panel

A question asked on the homepage opens in the side panel and can move to the full chat page.

[![Homepage chat composers in Backstage, with the conversation continuing in the side panel](images/home-panel.png)](https://github.com/user-attachments/assets/15649e1a-a80c-44c1-810e-fbe44fd18478)

## Key capabilities

- **[Side panel](frontend.md#panel) on every page:** Opens beside the page instead of covering it. Resize it, pin it open while you work, or let it collapse to a strip that shows when a reply is ready. Toggle it with `Ctrl+/` (`⌘/` on macOS).
- **Page awareness:** Ask "what does this error mean?" and the assistant reads the page you are on. It can also list what your portal offers and take you there.
- **Rich answers:** Tables, inline Mermaid diagrams with fullscreen pan and zoom, file downloads, image and file attachments, and copy as rich text for Teams or Outlook.
- **Forms in the conversation:** Scaffolder templates render with their own fields and pickers, so users fill in a form instead of describing values in chat.
- **Chat page and [homepage composer](frontend.md#homepage):** A full page at `/assistants` with conversation history, and a homepage widget in four layouts. Conversations move between them and the panel.
- **Catalog and TechDocs search:** Built-in tools search and read both through your existing Backstage search. The optional [semantic search module](semantic-search.md) adds search by meaning.
- **Actions as the signed-in user:** [Backstage actions](tools.md) run with the caller's own credentials and permissions, and an [approval gate](approvals.md) can require confirmation first.
- **MCP servers:** Connect to [MCP servers](mcp.md) with shared credentials, per-user Backstage tokens, or the server's own OAuth flow.
- **Multiple assistants:** Start with the default assistant, then add others with their own prompts, tools, models, and access from the UI.

## Getting started

- [Getting started](getting-started.md): Install the plugins, configure a model provider, and talk to the seeded assistant.
- [Chat page, panel, and homepage](frontend.md): Enable and customize the three frontend surfaces.
- [FAQ](faq.md): Databases, models, MCP, permissions, and supported versions.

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
