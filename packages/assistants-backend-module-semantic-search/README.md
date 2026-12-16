# @drewswiredin/backstage-plugin-assistants-backend-module-semantic-search

Optional semantic search module for [AI Assistants for Backstage](https://github.com/drewswiredin/backstage-assistants).

**This module is an optional add-on.** AI Assistants searches the catalog and TechDocs without it, on SQLite, Postgres, or MySQL. The Postgres, pgvector, and embedding model requirements below apply only to this module.

Mirrors documents collected by Backstage search (TechDocs, the software catalog, and any other collator such as Confluence or Jira), embeds them in the assistants plugin's Postgres database, and exposes a `search-knowledge` action for hybrid semantic, fuzzy, and keyword search:

- `"how do I fix errored-out messages"` matches _Dead-letter handling › Replaying dead-lettered messages_.
- `"Pilon deployment"` matches _Pylon Gateway › Deployment runbook_.
- `"dlq-replay"` matches the page naming the job.

The module captures documents directly from your existing Backstage search runs instead of polling external sources separately, keeping indexing in sync with your search schedule and avoiding redundant API calls. Catalog and TechDocs results respect each user's catalog read permissions; other sources are visible to all assistant users, matching Backstage search.

Extends [`@drewswiredin/backstage-plugin-assistants-backend`](https://www.npmjs.com/package/@drewswiredin/backstage-plugin-assistants-backend).

## Requirements

- `@drewswiredin/backstage-plugin-assistants-backend` backed by **Postgres 13 or later**.
- `@backstage/plugin-search-backend` in the same backend with the collators you want to index (any search engine works).
- The `vector` ([pgvector](https://github.com/pgvector/pgvector)) and `pg_trgm` extensions enabled in the assistants plugin's database.
- An embedding model from an `openai`, `azure`, or `openai-compatible` provider in `assistants.providers` (such as OpenAI `text-embedding-3-small`, an Azure deployment, or Ollama `nomic-embed-text`).

## Install

```bash
yarn --cwd packages/backend add @drewswiredin/backstage-plugin-assistants-backend-module-semantic-search
```

```ts
// packages/backend/src/index.ts
backend.add(import('@drewswiredin/backstage-plugin-assistants-backend'));
backend.add(import('@backstage/plugin-search-backend'));
backend.add(
  import(
    '@drewswiredin/backstage-plugin-assistants-backend-module-semantic-search'
  ),
);
```

This default export registers both the `assistants` module (the index and `search-knowledge` action) and the `search` document decorator. To register them separately, import `assistantsModuleSemanticSearch` and `searchModuleAssistantsKnowledge` by name. Without `@backstage/plugin-search-backend`, the module logs a startup warning and the index stays empty.

## Documentation

See the [Semantic search guide](https://drewswiredin.github.io/backstage-assistants/semantic-search/) for Postgres extension setup, configuration, per-source ranking weights, custom rankers, and the full config reference.

## License

Apache-2.0
