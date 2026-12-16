---
title: MCP servers
description: >-
  Connect Backstage AI assistants to external MCP servers with shared credentials, per-user Backstage tokens, or OAuth sign-in.
---

# MCP servers

## Add an MCP server

Assistants can call tools exposed by external MCP (Model Context Protocol) servers such as GitHub, Atlassian, Azure DevOps, or internal tools. Declare servers under `assistants.mcp.servers` in `app-config.yaml`.

Three transports are supported:

- `http` (Streamable HTTP, the default) and `sse`: Remote servers configured with `url` and optional `headers`.
- `stdio`: Local child processes configured with `command`, plus optional `args`, `env`, and `cwd`.

```yaml
assistants:
  mcp:
    servers:
      # Remote Streamable HTTP server with a static auth header
      github:
        transport: http # http | sse | stdio
        url: https://api.githubcopilot.com/mcp/
        headers:
          Authorization: Bearer ${GITHUB_MCP_TOKEN}
        requireApproval: [create_pull_request] # gated as github__create_pull_request
      # Remote SSE server
      jira:
        transport: sse
        url: https://mcp.example.internal/sse
      # Local stdio process
      filesystem:
        transport: stdio
        command: npx
        args: ['-y', '@modelcontextprotocol/server-filesystem', '/data']
        env:
          SOME_TOKEN: ${SOME_TOKEN}
        # cwd: /optional/working/dir
```

### Timeouts and connection lifecycle

Connecting to a server and listing its tools is bounded by `assistants.mcp.connectTimeoutMs` (default `8000` ms) and can be overridden per server with `servers.<id>.connectTimeoutMs`. Slow-starting `stdio` servers often need a higher limit: for example, a Python server launched via `uvx` can take 10 seconds or more to start, and a server that consistently exceeds the timeout will fail every retry cycle.

```yaml
assistants:
  mcp:
    connectTimeoutMs: 15000 # global default
    servers:
      atlassian:
        transport: stdio
        command: mcp-atlassian
        connectTimeoutMs: 20000 # higher ceiling for a slow-starting server
```

Connections are managed in the background rather than during chat requests. A background task runs every 2 minutes to connect newly configured servers, refresh tool inventories, and reconnect dropped sessions, respecting each server's connect timeout. This ensures a slow or unreachable server never blocks plugin startup.

- If a server is unreachable when a turn invokes one of its tools, the model receives a "not connected" tool result for that turn.
- If a background refresh fails, the backend retains the last-known tool list and marks the server as `reachable: false` in the admin editor.
- Individual MCP tool calls time out after 60 seconds (excluding time spent waiting for user input during elicitation) and abort immediately if the user stops the turn.

See the [architecture doc](architecture.md#runtime-services) for details on the connection pool.

### Assigning tools and security defaults

MCP tools are assigned to assistants individually in the admin editor rather than through a server allowlist in config. Each selected tool is stored in `allowedTools` as `<serverId>__<tool>`, and the assistant detail modal lists only the assigned tools. When the editor opens, it displays each server's reachability status and last `error` from a listing cached within the past 5 minutes.

- **Shared vs. per-user credentials:** Configuring `headers` or `env` gives every user the same shared identity on that server. Restrict who can use it via the assistant's access policy, or switch to per-user credentials as described in [Connect an MCP server per user](#connect-an-mcp-server-per-user).
- **Approvals:** List sensitive tools in `mcp.servers.<id>.requireApproval` so users must confirm them before they run (see [Approvals](approvals.md)).
- **Untrusted content markers:** By default, the backend wraps every tool result in untrusted-content markers before sending it to the model (see [Security](security.md)). If an MCP server already wraps its own results, set `untrustedResults: false` on that server to avoid double-wrapping.

## Connect an MCP server per user

To authenticate each user under their own identity instead of a shared credential, configure `userCredentials` on the server. On each turn, the browser retrieves the signed-in user's token from Backstage's auth APIs and sends it in a request header. The remote service then enforces that user's own permissions and attributes writes directly to them. Tokens are never stored in the database, logged, or saved in chat messages.

```yaml
assistants:
  mcp:
    servers:
      github:
        transport: http
        url: https://api.githubcopilot.com/mcp/
        headers:
          X-MCP-Toolsets: repos,pull_requests
        userCredentials:
          provider: github # Backstage auth provider ID
          host: github.com # use SCM auth for this integration host
          # scopes: [repo]          # optional OAuth scopes (uses provider defaults if omitted)
          # header: Authorization   # HTTP/SSE header name (default)
          # scheme: Bearer          # token prefix (default; '' sends the raw token)
        requireApproval:
          [
            create_branch,
            create_or_update_file,
            push_files,
            create_pull_request,
          ]
        approvalPreview:
          create_or_update_file:
            type: file
            fields:
              repo: '{owner}/{repo}'
              branch: branch
              path: path
              content: content
              message: message
            base:
              tool: get_file_contents
              args: { owner: owner, repo: repo, path: path, ref: branch }
          push_files:
            type: files
            fields:
              {
                repo: '{owner}/{repo}',
                branch: branch,
                files: files,
                message: message,
              }
            base:
              tool: get_file_contents
              args: { owner: owner, repo: repo, path: path, ref: branch }
```

### Provider setup

Your Backstage app must have the matching auth provider configured under `auth.providers`. When `host` is set, you also need a corresponding entry in `integrations` (for example, `github.com`, a GitHub Enterprise host, or self-hosted GitLab) so Backstage's SCM auth API can map the host to its provider.

When `host` is omitted, the token is fetched from the provider's standalone auth API. Supported providers are `github`, `gitlab`, `microsoft`, `google`, `atlassian`, `okta`, `onelogin`, `bitbucket`, `bitbucketServer`, `openshift`, and `vmwareCloud`. Make sure the target MCP server accepts that provider's token type (such as a GitHub App user token or an OAuth app token).

You cannot combine `userCredentials` with a static credential in the same header or environment variable; doing so causes a startup error.

### Sign-in and token refresh flow

- Until a user signs in to the provider, the composer displays a **Connect GitHub** (or equivalent provider) chip next to the model picker. That server's tools are withheld until the user connects, and the model is instructed to ask them to sign in.
- Tokens are requested silently on each turn so Backstage's auth API refreshes keep long conversations working. If the server rejects a call for insufficient permissions, its error message is passed back to the model so it can explain why.
- Some providers revoke tokens before their nominal expiry. For example, GitHub revokes a GitHub App's previous user token whenever a session refreshes, and Backstage refreshes on every page load, so opening a second portal tab revokes the token held by the first tab. When an MCP server responds with `401`, the backend asks the browser for a fresh token via the provider's refresh endpoint and retries the call once automatically. The refreshed token is then reused for the rest of that tab's turns. If no new token is available or the retry also fails, the tool returns an expired sign-in error and shows a **Reconnect** button (which signs out of the provider and reopens the sign-in popup). Refreshing in one tab can revoke tokens held by other open tabs, which recover the same way on their next call.

### Connection pooling and tool discovery

The backend maintains a separate MCP connection per user, reusing it while their token remains unchanged and closing it after 10 minutes of inactivity (up to 200 concurrent connections per backend replica).

Because a server's tool list is shared across users, the first successful listing is cached in the database for the admin editor and synced across replicas within 2 minutes. In the editor, that cached list is marked as unverified with a **Connect** button to refresh it live. Before anyone has connected (or after the server's `url`, `command`, or `args` change), the editor shows no tools until an admin connects to discover them.

Per-user `stdio` servers are supported by passing the token in the environment variable named by `userCredentials.env`, which spawns one child process per connected user. Prefer an `http` server that accepts the token in a header whenever possible.

### Per-call approvals (`allowStandingApproval`)

Gated tools on a per-user server offer **Always allow** by default. Set `allowStandingApproval: false` on the server to hide **Always allow** and require users to approve every individual call.

### Argument rules

Because per-user servers already enforce the user's permissions and `requireApproval` surfaces writes for confirmation, most deployments do not need extra rules. When you want to enforce a strict server-side policy regardless of what the model requests, use `argumentRules`.

Each rule validates a tool argument using either `pattern` (a regular expression matched against a string) or `equals` (an exact string, number, or boolean match). Missing arguments fail validation. Rules are checked before the approval prompt appears and again before execution, so users are never asked to approve a call that violates policy. Rejected calls immediately return the denial reason to both the model and the UI card.

`argumentRules` work on both shared and per-user servers. For example, to ensure pull requests created from Backstage are always opened as drafts:

```yaml
argumentRules:
  create_pull_request:
    draft: { equals: true }
```

### Write previews (`approvalPreview`)

Configuring `approvalPreview` turns a raw JSON approval card into a readable change summary showing the target (`owner/repo · branch · path`), commit message, and a file diff.

Field mappings use either a bare argument name (to read that argument directly) or an interpolation template such as `{owner}/{repo}`:

- `type: file` requires `path` and `content`.
- `type: files` requires `files` (an array of `{ path, content }` entries) and renders one collapsible diff per file.

If you also configure `base`, the approval card calls `POST /api/assistants/preview` to fetch the existing file contents using the specified read tool under the same user's credentials (for `files`, arguments are resolved per file). If the read tool reports that the file does not exist, it is rendered as a new file. Users can still click **Show raw input** to inspect the underlying JSON arguments.

### Audit logging

Every gated tool call and every argument-rule rejection writes an `assistants.tool.audit` log entry containing the user, assistant ID, conversation ID, server ID, tool name, outcome (`approved`, `denied`, `executed`, `failed`, or `rejected-by-rule`), and identifying target fields (`owner`, `repo`, `branch`, `path`, issue/PR numbers, and similar scalars). File contents, messages, and tokens are never logged.

## Connect a server that runs its own OAuth

Many hosted MCP servers implement the MCP authorization specification directly, running their own OAuth flow instead of accepting a Backstage sign-in token. Setting `provider: oauth` configures the backend to handle the full MCP OAuth flow (authorization server discovery, client registration, PKCE, `resource` indicator, token exchange, and refresh via `@ai-sdk/mcp`'s `auth()`). User tokens are stored encrypted in the plugin database and never sent to the browser.

```yaml
assistants:
  mcp:
    oauth:
      encryptionKey: ${ASSISTANTS_MCP_OAUTH_KEY} # generate with: openssl rand -base64 32
    servers:
      atlassian:
        transport: http
        url: https://mcp.atlassian.com/v1/mcp/authv2
        userCredentials:
          provider: oauth
          title: Atlassian
          scopes:
            [
              read:me,
              offline_access,
              read:jira-work,
              search:confluence,
              read:page:confluence,
            ]
        requireApproval: [createJiraIssue, editJiraIssue, addCommentToJiraIssue]
```

### User flow

Users see a **Connect Atlassian** chip next to the model picker. Clicking it opens the server's OAuth consent screen in a popup. After approval, the chip changes to **✓ Atlassian** with a disconnect (`×`) button that revokes the grant (when supported by the server) and deletes the stored tokens.

Tokens are used only during the owning user's active turns, never in background tasks. Before a turn runs, tokens expiring within 5 minutes are refreshed automatically; if a server still responds with `401`, the backend refreshes once and retries. If a refresh is permanently rejected, the backend deletes the stored tokens, updates the chip to **Reconnect Atlassian**, and tells the model to prompt the user to reconnect.

### OAuth configuration details

- **Scopes:** List the specific scopes your assistants need, including `offline_access` if the server requires it to issue refresh tokens. If `scopes` is omitted, the sign-in requests every scope advertised by the server.
- **Client identity:** By default, the backend uses dynamic client registration once per server and stores the registered client in the database. If an administrator pre-registers a client, configure `clientId` (and `clientSecret` for confidential clients). If the authorization server supports client metadata documents and can reach your Backstage backend, set `clientMetadataDocument: true` to use `<backend>/api/assistants/mcp/oauth/client-metadata/<server id>` as the client ID without registering or storing a client.
- **Redirect URL:** The OAuth callback URL is `<backend>/api/assistants/mcp/oauth/callback` (also logged at startup). Allowlist this URL if the authorization server restricts redirect URIs. Because the callback comes directly from the authorization server without a Backstage bearer token, it verifies both a single-use, 10-minute `state` bound to the user and a Backstage session cookie issued right before the popup opens.
- **Encryption key:** `assistants.mcp.oauth.encryptionKey` is required whenever at least one server uses `provider: oauth`, and the backend will not start without it. To rotate keys without disconnecting users, move the old key to `previousEncryptionKeys` and set a new `encryptionKey`; stored tokens are re-encrypted lazily as users make requests. If a key is lost, users simply need to reconnect.

## Let a server ask the user for input

Some MCP servers pause mid-call to ask the user a clarifying question (MCP elicitation), such as choosing a target project when the model omitted it. The question renders as an inline form on the tool call card under the server's name. When the user submits or declines, the answer goes directly back to that MCP server; the model never sees the question or the user's input, only the final tool result.

```yaml
assistants:
  mcp:
    elicitationTimeoutMs: 300000 # how long to wait for a response (default: 5 minutes)
    servers:
      ado:
        # Enabled by default for per-user servers; disabled by default for shared servers.
        elicitation: true
```

### Routing and limits

- **Call matching:** Over Streamable HTTP, questions sent on a tool call's own response stream appear directly on that call. Questions sent outside a specific call stream (such as on a standalone stream or over `stdio`) are routed to the active call on that connection; if the same user has multiple calls running concurrently, the question attaches to one of them without naming a specific tool. Multiple concurrent calls can each display a question at the same time, while sequential questions on the same call wait in order. Because a shared server handles multiple users over one connection, out-of-band questions cannot be safely matched to a single user when concurrent users are active, which is why elicitation is disabled by default for shared servers.
- **Validation and warnings:** The form's **Submit** button activates once the input satisfies the server's schema, and the backend validates the submitted answer again (a second invalid submission cancels the question). If a field appears to ask for a password, token, or secret, the UI shows a warning because MCP servers should not request credentials via elicitation.
- **Timeouts, cancellations, and refusals:** Questions are cancelled if they time out or if the user stops the conversation. If a question cannot be displayed (for example, there is no matching call, the client does not support forms, the call has exceeded 3 questions, the server requested URL mode, or the schema uses unsupported field types outside MCP's restricted set of text, number, boolean, single-select, and multi-select), the backend returns a JSON-RPC error instead of a user cancellation. How a server handles a decline or cancellation depends on the server; the tool row displays the final status when a question is declined, cancelled, or expired.
- **Audit logging:** Every elicitation writes an `assistants.tool.audit` entry with `decision: elicitation`, the user's action, and the field names answered (never the field values).
