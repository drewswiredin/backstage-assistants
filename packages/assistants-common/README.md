# @drewswiredin/backstage-plugin-assistants-common

Shared, browser-safe TypeScript types, constants, and permissions for [AI Assistants for Backstage](https://github.com/drewswiredin/backstage-assistants). It defines the shared contract between [`@drewswiredin/backstage-plugin-assistants`](https://www.npmjs.com/package/@drewswiredin/backstage-plugin-assistants) and [`@drewswiredin/backstage-plugin-assistants-backend`](https://www.npmjs.com/package/@drewswiredin/backstage-plugin-assistants-backend), with a single runtime dependency on `@backstage/plugin-permission-common`.

Both plugins install this package transitively. Add it as a direct dependency when writing a custom Backstage permission policy or a custom sidebar that imports the plugin's permissions:

```bash
# For a backend permission policy
yarn --cwd packages/backend add @drewswiredin/backstage-plugin-assistants-common

# For a custom frontend sidebar
yarn --cwd packages/app add @drewswiredin/backstage-plugin-assistants-common
```

## Exports

### Permissions

| Export                      | `name`             | `action` | Controls                                                  |
| --------------------------- | ------------------ | -------- | --------------------------------------------------------- |
| `assistantUsePermission`    | `assistant.use`    | `read`   | Chat surfaces and user-facing API routes                  |
| `assistantManagePermission` | `assistant.manage` | `update` | Admin editor, `/manage/*`, and `/capabilities` API routes |
| `assistantsPermissions`     |                    |          | Array containing both permissions                         |

### Core types

- **`AssistantDefinition`, `AssistantAccess`, `UiOptions`:** The full assistant definition stored in the `assistants` table and used by the `/manage` API and admin editor.
- **`AssistantSummary`, `StatusResponse`, `ToolSummary`, `ModelOption`:** The sanitized `/status` payload returned to browsers (omits prompts and access policies). Includes `StatusResponse.requireApproval` (global approval floor for client tools), `StatusResponse.defaultAssistant`, and `isDefault`.
- **`CapabilitiesResponse`, `CapabilityAction`, `McpServerCapability`:** Live assignable inventory for the admin editor.
- **`AssistantId`, `ModelId`, `ReasoningLevel`, `REASONING_LEVELS`:** Common identifier and reasoning-effort types (`low`, `medium`, `high`, `max`).
- **`PageContext`:** Current page metadata (`path`, `title`, `entityRef`) sent by the side panel and homepage composer.

### Client tools

Shared browser-to-backend contract for client tools (`AssistantClientToolBlueprint` itself is exported by the frontend package):

- **`ClientToolAttributes`, `ClientToolDeclaration`:** Per-request tool schema and metadata (`readOnly`, `destructive`, `idempotent`).
- **`ClientToolError`, `ClientToolErrorCode`:** Structured error payload (`declined`, `not_authorized`, `timeout`, `aborted`, `failed`) returned to the model when a client tool fails or is declined.
- **`CLIENT_TOOL_NAME_PATTERN`, `BUILTIN_CLIENT_TOOLS`, `CLIENT_TOOL_LIMITS`, `isClientToolName`:** Naming rules (`<namespace>__<tool>`), built-in tool list, and validation limits (30 tools per request, 4,000-character description, 8,192-byte schema).

### Per-user MCP and approvals

- **`UserCredentialSpec`, `USER_CREDENTIALS_HEADER`:** Sign-in metadata on `AssistantSummary.userCredentials` and the `x-assistants-credentials` header name.
- **`McpOAuthConnection`, `McpOAuthStatusResponse`, `McpOAuthStartResponse`, `MCP_OAUTH_MESSAGE_TYPE`:** Types and message constants for MCP servers that run their own OAuth flow.
- **`StatusResponse.approveEachCall`:** Servers whose gated tools disable **Always allow**.
- **`ApprovalPreview`, `ApprovalPreviewRequest`, `ApprovalPreviewResponse`, `StatusResponse.approvalPreviews`, `resolvePreviewField`:** Types and helpers for rendering file diffs inside approval cards.

### MCP elicitation

- **`ElicitationPrompt`, `ElicitationStatus`, `ElicitationField`, `ElicitationOption`, `ElicitationResponseRequest`:** Contract types for mid-call MCP user prompts.
- **`parseElicitationSchema`, `validateElicitationContent`, `isSensitiveElicitationField`:** Shared form schema parsing, validation, and sensitive-field detection.

### Platform instructions

- **`PLATFORM_INSTRUCTIONS`:** The fixed instruction block prepended by the backend before every assistant's system prompt and displayed read-only in the admin editor.

## License

Apache-2.0
