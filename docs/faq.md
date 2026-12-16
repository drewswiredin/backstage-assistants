---
title: FAQ
description: >-
  Answers about the AI Assistants plugin for Backstage: databases and pgvector, supported models, MCP servers, permissions, the side panel, and supported versions.
---

# Frequently asked questions

## Do I need a vector database or pgvector?

No. The plugin runs on SQLite, Postgres, or MySQL, and its built-in tools search the catalog and TechDocs through your existing Backstage search. Only the optional [semantic search module](semantic-search.md) uses Postgres with `pgvector` and `pg_trgm`.

## Can I chat without leaving the page I'm on?

Yes. The [side panel](frontend.md#panel) opens beside any Backstage page and pushes the layout over instead of covering it. The assistant can read the page you are viewing, take you to another page, and keep the conversation open while you move around. Press `Ctrl+/` (`⌘/` on macOS) to toggle it.

## Where else can people chat?

There is a full chat page at `/assistants` and an optional [homepage composer](frontend.md#homepage) with four layouts. A question asked on the home page continues in the side panel, and a panel conversation can be opened on the full page.

## What does it look like?

See the [screenshots and demo videos](index.md) on the overview page.

## Which models can I use?

OpenAI, Anthropic, Azure OpenAI, and any endpoint that implements the OpenAI API, such as OpenRouter, LiteLLM, Ollama, or vLLM. A backend module can add other [providers](providers.md).

## Does it work with MCP servers?

Yes. Assistants connect to external [MCP servers](mcp.md) over HTTP, SSE, or stdio, using shared credentials, per-user Backstage tokens, or the server's own OAuth sign-in. They also call Backstage actions directly, without a separate MCP server.

## Whose permissions do Backstage actions use?

The signed-in user's. An assistant can't read or change anything through a Backstage action that the person asking couldn't. You can also require [approval](approvals.md) before chosen tools run.

## Can it run scaffolder templates?

Yes. The assistant shows the template's own form in the conversation, including owner and entity pickers, then runs the template with the submitted values. See [Run a scaffolder template from the conversation](tools.md#run-a-scaffolder-template-from-the-conversation).

## Do I have to create assistants before anyone can use it?

No. The first startup creates a default assistant that every signed-in user can chat with. Admins can edit it or add more in the UI.

## Which Backstage versions are supported?

Backstage 1.56 or later, using the new frontend system and the new backend system. See [Requirements](getting-started.md#requirements).

## Is it free?

Yes. It is open source under the Apache-2.0 license. You supply the model provider and pay for any usage it charges.
