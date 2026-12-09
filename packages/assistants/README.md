# @drewswiredin/backstage-plugin-assistants

Frontend plugin for [AI Assistants for Backstage](https://github.com/drewswiredin/backstage-assistants).

Provides the `/assistants` chat page, an optional collapsible side panel that works alongside any Backstage page, an optional homepage composer widget, and the in-app admin editor for creating and managing assistants. Requires the companion backend plugin, [`@drewswiredin/backstage-plugin-assistants-backend`](https://www.npmjs.com/package/@drewswiredin/backstage-plugin-assistants-backend).

**Documentation:** [drewswiredin.github.io/backstage-assistants](https://drewswiredin.github.io/backstage-assistants/)

[![Explaining a system in the side panel (watch video)](https://raw.githubusercontent.com/drewswiredin/backstage-assistants/main/docs/images/explain-system.png)](https://github.com/user-attachments/assets/5891c498-5181-42d7-81bb-1af57e4d465c)

## Requirements

- Backstage 1.56 or later using the new frontend system (`createApp` from `@backstage/frontend-defaults`). Legacy apps built on `@backstage/app-defaults` are not supported.
- Node 22.12 or later.
- React 18 and `react-router-dom` ^6.30.2 (peer dependencies).

## Install

```bash
yarn --cwd packages/app add @drewswiredin/backstage-plugin-assistants
yarn --cwd packages/backend add @drewswiredin/backstage-plugin-assistants-backend
```

```ts
// packages/app/src/App.tsx
import { createApp } from '@backstage/frontend-defaults';
import assistantsPlugin, {
  assistantsPanelModule, // optional: side panel available on every page
} from '@drewswiredin/backstage-plugin-assistants/alpha';

export default createApp({
  features: [assistantsPlugin, assistantsPanelModule],
});
```

Next, register the backend plugin and add an `assistants` section to `app-config.yaml`. See [Getting started](https://drewswiredin.github.io/backstage-assistants/getting-started/) for the complete walkthrough.

## Documentation

- [Getting started](https://drewswiredin.github.io/backstage-assistants/getting-started/)
- [Chat page, panel, and homepage](https://drewswiredin.github.io/backstage-assistants/frontend/): Enable the side panel and homepage composer, or customize the sidebar item.
- [Client tools](https://drewswiredin.github.io/backstage-assistants/client-tools/): Register custom tools that execute in the browser using the user's credentials.
- [Frontend exports](https://drewswiredin.github.io/backstage-assistants/reference/#frontend-exports)

## License

Apache-2.0. Includes MIT-licensed components from `assistant-ui`, listed in `THIRD_PARTY_NOTICES.md`.
