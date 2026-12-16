---
title: Optional semantic search
description: >-
  An optional module that adds semantic, fuzzy, and keyword search over everything Backstage search indexes, using Postgres and pgvector.
---

# Semantic search

**This module is an optional add-on.** AI Assistants searches the catalog and TechDocs without it, on SQLite, Postgres, or MySQL. The Postgres, pgvector, and embedding model requirements below apply only to this module.

The semantic search module (`@drewswiredin/backstage-plugin-assistants-backend-module-semantic-search`) builds a hybrid knowledge index for AI Assistants for Backstage. It mirrors every document collected by Backstage search (including TechDocs, the software catalog, and any other search collator such as Confluence or Jira), embeds it into the assistants plugin's Postgres database, and exposes a `search-knowledge` tool that searches by meaning, approximate spelling, and exact keywords:

- `"how do I fix errored-out messages"` matches _Dead-letter handling › Replaying dead-lettered messages_.
- `"Pilon deployment"` matches _Pylon Gateway › Deployment runbook_.
- `"dlq-replay"` matches the page that mentions the job name.

Because the module taps into your existing Backstage search runs instead of polling external sources directly, it stays in sync with your collator schedules and avoids making extra API calls to rate-limited systems like Confluence.

Catalog and TechDocs results are filtered to entities the calling user is allowed to read in the catalog. Results from other sources are visible to all assistant users, matching Backstage search behavior.

## Requirements

- The assistants backend plugin backed by **Postgres 13 or later**.
- **`@backstage/plugin-search-backend`** running in the same backend with the collators you want to index (any search engine backend works).
- The **`vector`** ([pgvector](https://github.com/pgvector/pgvector)) and **`pg_trgm`** Postgres extensions enabled in the assistants plugin's database.
- An **embedding model** configured under an `openai`, `azure`, or `openai-compatible` provider in `assistants.providers` (for example, OpenAI `text-embedding-3-small`, an Azure embedding deployment, or Ollama `nomic-embed-text`).

## Install

Add the package to your backend:

```bash
yarn --cwd packages/backend add @drewswiredin/backstage-plugin-assistants-backend-module-semantic-search
```

Register it alongside the assistants and search backend plugins:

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

That single `backend.add` registers two modules together: the knowledge index and `search-knowledge` action for the `assistants` plugin, and a document decorator for the `search` plugin that captures each collator run. If you prefer to register them individually, import `assistantsModuleSemanticSearch` and `searchModuleAssistantsKnowledge` by name. If `@backstage/plugin-search-backend` is not installed, the module logs a startup warning and the index stays empty.

## Enable the extensions

At startup, the module attempts to enable both Postgres extensions automatically if its database user has permission. `pg_trgm` is a trusted extension and can usually be enabled by the database owner, whereas `vector` typically requires a database administrator. Have an admin run the following SQL in the assistants plugin's database (`backstage_plugin_assistants` by default):

```sql
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

| Postgres host                          | Admin steps                                                                                  |
| -------------------------------------- | -------------------------------------------------------------------------------------------- |
| AWS RDS / Aurora                       | Run the SQL as the master user.                                                              |
| Google Cloud SQL / AlloyDB             | Run the SQL as a `cloudsqlsuperuser` user.                                                   |
| Azure Database for PostgreSQL Flexible | Add `VECTOR` and `PG_TRGM` to the `azure.extensions` server parameter, then run the SQL.     |
| Self-hosted                            | Install the pgvector package (for example, `postgresql-16-pgvector`), then run as superuser. |

If either extension is missing on startup, the module logs an error containing the exact `CREATE EXTENSION` statements and disables itself without affecting your assistants' other tools. Restart the backend once the extensions are enabled.

## Configure

Set `assistants.semanticSearch.embeddingModel` to a model from one of your configured providers:

```yaml
assistants:
  providers:
    openai:
      type: openai
      apiKey: ${OPENAI_API_KEY}
      models:
        - name: gpt-5.5
  semanticSearch:
    embeddingModel: openai:text-embedding-3-small
```

For Azure OpenAI, deploy an embedding model and reference its deployment name (`embeddingModel: azure:<embedding-deployment>`).

### Rank by source

Because all search sources share one index, high-volume sources (such as thousands of support tickets mentioning the same service) can crowd out a single runbook page. Use `types` to adjust ranking weights, caps, and opt-in behavior per Backstage search document type:

```yaml
assistants:
  semanticSearch:
    embeddingModel: openai:text-embedding-3-small
    maxResults: 8
    types:
      software-catalog: { weight: 1.5 }
      techdocs: { weight: 1.2 }
      confluence: { weight: 1.0 }
      jira:
        weight: 0.5
        maxResults: 2
        description: ticket history, decisions and status
```

Keys match the document type names used by Backstage search (`software-catalog`, `techdocs`, or custom collator types):

- Any document type not listed under `types` is still indexed with a default weight of `1`.
- Set `default: false` to make a source opt-in. The model will only search it when explicitly passing `types: ['jira']`, and the `search-knowledge` tool description informs the model of that option.
- Set `enabled: false` to stop indexing a source and delete its existing chunks on the next search run.

### Indexing schedule and manual triggers

Each document type populates automatically the next time its search collator runs. The initial run embeds all documents; subsequent runs only embed new or modified chunks and delete removed ones. Changing `embeddingModel` clears the index so each source re-embeds on its next collator run.

Adding a new entry to `types` applies its name, weight, and metadata on the next run while keeping existing embeddings intact (0.2.0 indexes upgrade the same way).

To trigger a collator immediately instead of waiting for its schedule, call the Backstage search scheduler endpoint with a user or service token:

```bash
curl -X POST -H "Authorization: Bearer $TOKEN" \
  https://backstage.example.com/api/search/.backstage/scheduler/v1/tasks/search_index_jira/trigger
```

The task ID format is `search_index_<type>` in lowercase, with the first hyphen in the type replaced by an underscore (for example, `search_index_software_catalog`). When indexing finishes, the backend logs `Knowledge index refreshed` with the document type and chunk counts.

## Give an assistant the tool

Assign `search-knowledge` to an assistant in the admin editor. It works well alongside `read-techdocs` (enabled via `builtinActions: true`), which lets the assistant read the full page for a TechDocs hit; non-TechDocs results include their source link.

Before the first collator run completes, `search-knowledge` returns an error instructing the model to fall back to keyword search (`query` if assigned, or `search-techdocs` and `search-catalog`).

The `search-knowledge` tool description includes guidance on search strategy so even MCP clients that drop system instructions follow it: start with `search-knowledge`, fall back to keyword search for exact identifiers or unclear results, and do not report information as missing until both return empty. The built-in `search-catalog` and `search-techdocs` descriptions carry matching guidance.

Because `search-knowledge` is registered under the `assistants` plugin, `assistants` must be listed in `backend.actions.pluginSources`:

```yaml
backend:
  actions:
    pluginSources:
      - assistants
```

## How it works

### Indexing

The module attaches a document decorator to Backstage search pipelines. It passes every document through to your search engine unmodified while buffering the run's documents; once the collator finishes successfully, those documents are written to the knowledge index on the backend instance that ran the collator. Failed or empty runs leave the existing index unchanged, and runs are processed one at a time.

Each document is split into chunks of up to roughly 1,600 characters, titled with its heading path (for example, `Site › Page › Section` for TechDocs) and embedded together with that title. Structured metadata attached by collators (such as entity ref, type, owner, and lifecycle) is included in the chunk text so catalog entities without descriptions remain searchable. Documents protected by a catalog entity (`authorization.resourceRef`) retain that entity ref for permission filtering; documents protected by non-catalog resource types are skipped because the index only checks catalog entity read permissions.

Because Backstage search does not tell a generic decorator which document type it is decorating, the module registers a pass-through decorator for each type configured under `types` to tag runs accurately. Unlisted types are matched to the existing stored collection that shares most of their document locations. Removed chunks are deleted after each run, and collections not refreshed for 30 days are automatically pruned.

Each indexed row stores the embedding vector, a generated full-text search vector (`tsvector`), a trigram index (`pg_trgm`), the document type, and short metadata fields from the collator. The tables act as a rebuildable cache rather than primary application state.

### Retrieval

`search-knowledge` accepts the user's question, up to three alternative phrasings (extra phrasings beyond three unique ones are ignored), and an optional `types` filter (defaulting to all default-enabled types plus unnamed sources). For each query, it builds four candidate lists, keeping the top 30 chunks per document type in each list so no single large source dominates:

| List      | What it matches                                    | Postgres mechanism                                          |
| --------- | -------------------------------------------------- | ----------------------------------------------------------- |
| Semantic  | Conceptual similarity, once per query phrasing     | pgvector cosine distance (HNSW index up to 2000 dimensions) |
| Keyword   | Any query term, ranked by match density            | `tsvector` / `websearch_to_tsquery`                         |
| Rare word | Query terms appearing in three chunks or fewer     | `tsvector` / `websearch_to_tsquery`                         |
| Fuzzy     | Approximate spellings for words missing from index | `pg_trgm` word similarity                                   |

Adjacent query words are also combined into single tokens so queries like `"tally up"` match `"TallyUp"`. Reciprocal rank fusion combines the lists with one vote per retrieval method (all semantic phrasings share one vote so extra phrasings improve recall without overpowering exact matches), and each fused score is multiplied by its source type's configured weight. The rare-word list ensures specific names or acronyms mentioned only once are not buried under loosely related conceptual matches.

Next, the module checks catalog read permissions for the top candidates as the calling user, removing unauthorized entities and deduplicating identical text. The ranker then selects the final results, honoring any per-type `maxResults` cap while allowing other sources to fill remaining slots.

Each returned result includes `title`, `location`, `type`, `excerpt`, the catalog entity ref (for catalog and TechDocs hits), and `metadata` (up to 16 short collator fields such as strings or comma-joined string arrays up to 200 characters, numbers, and booleans, like a ticket's status or last-updated timestamp).

## Custom ranking

You can replace the default ranker from a backend module using `knowledgeRankingExtensionPoint`, for example to boost recently updated tickets:

```ts
import { createBackendModule } from '@backstage/backend-plugin-api';
import { knowledgeRankingExtensionPoint } from '@drewswiredin/backstage-plugin-assistants-backend-module-semantic-search/alpha';

export default createBackendModule({
  pluginId: 'assistants',
  moduleId: 'knowledge-recency',
  register(env) {
    env.registerInit({
      deps: { ranking: knowledgeRankingExtensionPoint },
      async init({ ranking }) {
        ranking.setRanker(({ candidates, maxResults }) =>
          candidates
            .map(candidate => {
              const updated = Date.parse(String(candidate.metadata?.updated));
              const ageDays = (Date.now() - updated) / 86_400_000;
              const boost = ageDays < 90 ? 1.2 : 1;
              return { candidate, score: candidate.score * boost };
            })
            .sort((a, b) => b.score - a.score)
            .slice(0, maxResults)
            .map(({ candidate }) => candidate),
        );
      },
    });
  },
});
```

Your ranker receives the query, alternative phrasings, searched types, and up to 60 permission-checked candidates (each with its weighted fused score, rank in every retrieval list, type, entity ref, and metadata). Because ranking runs after permission filtering, a custom ranker cannot expose restricted entities, and any returned item not present in the original candidate list is dropped.

## Reference

| Key                                                  | Default    | Description                                                                                                  |
| ---------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------ |
| `assistants.semanticSearch.embeddingModel`           | (required) | Model ID (`<providerId>:<model>`) from `assistants.providers`.                                               |
| `assistants.semanticSearch.maxResults`               | `8`        | Default result count per search unless the model requests another count (up to 20, or this value if higher). |
| `assistants.semanticSearch.types.<type>.weight`      | `1`        | Multiplier applied to the type's fused score. Set to `0` to prevent results from being returned.             |
| `assistants.semanticSearch.types.<type>.default`     | `true`     | Included when the model does not pass `types`. Set to `false` to make the source opt-in.                     |
| `assistants.semanticSearch.types.<type>.maxResults`  |            | Maximum results returned for this type while other types can fill remaining slots.                           |
| `assistants.semanticSearch.types.<type>.enabled`     | `true`     | Set to `false` to stop indexing this type and delete its chunks on the next search run.                      |
| `assistants.semanticSearch.types.<type>.description` |            | Short summary of what the source contains, surfaced to the model in the tool description.                    |

Refresh timing is controlled by each Backstage search collator's own schedule configuration.
