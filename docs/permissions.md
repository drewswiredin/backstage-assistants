---
title: Permissions
description: >-
  Control who can chat with AI assistants in Backstage and who can manage them, using the Backstage permission framework.
---

# Grant assistant.use and assistant.manage

The plugin defines two Backstage permissions in `@drewswiredin/backstage-plugin-assistants-common` (exported as `assistantUsePermission`, `assistantManagePermission`, and the `assistantsPermissions` array):

| Permission                  | `name`             | `action` | Controls                                                                              |
| --------------------------- | ------------------ | -------- | ------------------------------------------------------------------------------------- |
| `assistantUsePermission`    | `assistant.use`    | `read`   | User-facing routes (`GET /status`, `POST /chat`, `/threads`) and the chat UI surfaces |
| `assistantManagePermission` | `assistant.manage` | `update` | Admin routes (`/manage/*`, `/capabilities`) and the in-app assistant editor           |

Both permissions are enforced on the backend (returning `403 Forbidden` when denied) and checked in the frontend with `usePermission`. Because they are registered with `coreServices.permissionsRegistry`, they are automatically published at `GET /api/assistants/.well-known/backstage/permissions/metadata` and discovered by permission management UIs such as the RBAC role editor.

## Permissions vs. per-assistant access policies

These two permissions control whether a user can access the plugin and its admin editor at all. Which specific assistants an `assistant.use` user can see is controlled separately by the access policy stored on each assistant definition.

When an assistant's access policy grants access to a catalog group, it automatically includes both direct members of that group and members of any descendant groups in the catalog hierarchy (`childOf` relations derived from `spec.parent`), matching how the RBAC plugin resolves group roles. The backend reads group ancestry from the catalog and caches it for 1 minute.

## Default behavior

Like other Backstage plugins, permissions default to allow-all in a standard `create-app` setup:

- `create-app` enables `permission.enabled: true` alongside `@backstage/plugin-permission-backend-module-allow-all-policy`, granting every signed-in user both `assistant.use` and `assistant.manage`.
- If `permission.enabled` is unset or `false`, Backstage skips permission evaluation with the same effect.

To restrict access, make sure `permission.enabled: true` is set and configure either a custom `PermissionPolicy` or the RBAC plugin as shown below.

## Option 1: Custom PermissionPolicy

Implement a [`PermissionPolicy`](https://backstage.io/docs/permissions/writing-a-policy) that checks group membership via the caller's `ownershipEntityRefs`:

```ts
// packages/backend/src/permissionPolicy.ts
import { createBackendModule } from '@backstage/backend-plugin-api';
import { policyExtensionPoint } from '@backstage/plugin-permission-node/alpha';
import {
  PermissionPolicy,
  PolicyQuery,
  PolicyQueryUser,
} from '@backstage/plugin-permission-node';
import {
  AuthorizeResult,
  PolicyDecision,
} from '@backstage/plugin-permission-common';

class AssistantsPolicy implements PermissionPolicy {
  async handle(
    req: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    const name = req.permission.name;
    if (name === 'assistant.use' || name === 'assistant.manage') {
      // Group memberships arrive as ownership entity refs on the caller.
      const groups = user?.info.ownershipEntityRefs ?? [];
      const isAdmin = groups.includes('group:default/assistants-admins');
      const isUser = groups.includes('group:default/assistants-users');
      const allowed = name === 'assistant.manage' ? isAdmin : isUser || isAdmin;
      return { result: allowed ? AuthorizeResult.ALLOW : AuthorizeResult.DENY };
    }
    // Defer all other plugin permissions to your main policy.
    return { result: AuthorizeResult.ALLOW };
  }
}

export default createBackendModule({
  pluginId: 'permission',
  moduleId: 'assistants-policy',
  register(reg) {
    reg.registerInit({
      deps: { policy: policyExtensionPoint },
      async init({ policy }) {
        policy.setPolicy(new AssistantsPolicy());
      },
    });
  },
});
```

Register your policy module in `packages/backend/src/index.ts` and remove the allow-all policy module (only one permission policy can be registered at a time):

```ts
// packages/backend/src/index.ts
backend.add(import('@backstage/plugin-permission-backend'));
// backend.add(import('@backstage/plugin-permission-backend-module-allow-all-policy')); // remove
backend.add(import('./permissionPolicy'));
```

Grant `assistant.use` to users who should be able to chat, and `assistant.manage` to admins who should manage assistants in the UI. Because `ownershipEntityRefs` are resolved from the catalog by your auth provider, the groups referenced in your policy must exist in the catalog with the appropriate members.

## Option 2: RBAC plugin

If you use [`@backstage-community/plugin-rbac-backend`](https://github.com/backstage/community-plugins/tree/main/workspaces/rbac) instead of a custom policy, add `assistants` to `pluginsWithPermission` so the RBAC plugin discovers its permissions:

```yaml
# app-config.yaml
permission:
  enabled: true
  rbac:
    pluginsWithPermission: [assistants]
```

Then assign `assistant.use` and `assistant.manage` to roles through the RBAC UI or in your CSV policy file:

```csv
# rbac-policy.csv
p, role:default/assistants-users, assistant.use, read, allow
p, role:default/assistants-admins, assistant.manage, update, allow
g, group:default/assistants-users, role:default/assistants-users
g, group:default/assistants-admins, role:default/assistants-admins
```
