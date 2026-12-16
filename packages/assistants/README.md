# @drewswiredin/backstage-plugin-assistants

Frontend plugin for [AI Assistants for Backstage](https://github.com/drewswiredin/backstage-assistants).

AI chat for Backstage that stays beside you as you work. Open the side panel on any page, ask about what you are looking at, and get answers from your software catalog and TechDocs with tables and diagrams. Assistants can also fill in scaffolder forms, run Backstage actions as the signed-in user, and call MCP servers.

[![AI Assistants side panel open beside the Backstage catalog, explaining a system with a component table and an architecture diagram](https://raw.githubusercontent.com/drewswiredin/backstage-assistants/main/docs/images/explain-system.png)](https://github.com/user-attachments/assets/5891c498-5181-42d7-81bb-1af57e4d465c)

**No vector database needed.** The plugin runs on SQLite, Postgres, or MySQL and works with OpenAI, Anthropic, Azure OpenAI, or any OpenAI-compatible endpoint. Those are configured in the required backend plugin, [`@drewswiredin/backstage-plugin-assistants-backend`](https://www.npmjs.com/package/@drewswiredin/backstage-plugin-assistants-backend).

**Documentation:** [drewswiredin.github.io/backstage-assistants](https://drewswiredin.github.io/backstage-assistants/)

## What users get

- **Side panel on every page:** Opens beside the page instead of covering it. Resize it, pin it open while you work, or let it collapse to a strip that shows when a reply is ready. Toggle it with `Ctrl+/` (`⌘/` on macOS).
- **Page awareness:** Ask "what does this error mean?" and the assistant reads the page you are on. It can also list what your portal offers and take you there.
- **Rich answers:** Tables, inline Mermaid diagrams with fullscreen pan and zoom, file downloads, image and file attachments, and copy as rich text for Teams or Outlook.
- **Forms in the conversation:** Scaffolder templates render with their own fields and pickers, so users fill in a form instead of describing values in chat.
- **Chat page and homepage composer:** A full page at `/assistants` with conversation history, and a homepage widget in four layouts. Conversations move between them and the panel.

[![A scaffolder template form with an owner picker, rendered inside the side panel conversation](https://raw.githubusercontent.com/drewswiredin/backstage-assistants/main/docs/images/create-project.png)](https://github.com/user-attachments/assets/b0d3c659-8f9a-481c-b951-83532c3c0e12)

[![An approval card in the side panel showing the exact template input, with Allow, Always allow, and Deny buttons](https://raw.githubusercontent.com/drewswiredin/backstage-assistants/main/docs/images/approval.png)](https://github.com/user-attachments/assets/b0d3c659-8f9a-481c-b951-83532c3c0e12)

[![Homepage chat composers in Backstage, with the conversation continuing in the side panel](https://raw.githubusercontent.com/drewswiredin/backstage-assistants/main/docs/images/home-panel.png)](https://github.com/user-attachments/assets/15649e1a-a80c-44c1-810e-fbe44fd18478)

Click a screenshot to watch its video.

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
