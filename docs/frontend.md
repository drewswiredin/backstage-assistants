---
title: Side panel, chat page, and homepage composer
description: >-
  Add an AI side panel to every Backstage page, a full chat page, and a homepage composer. The assistant can read the current page and navigate the portal.
---

# Chat page, panel, and homepage

The plugin provides three frontend surfaces: a full-page chat experience at `/assistants`, an optional side panel that works alongside any Backstage page, and an optional composer widget for the Backstage home page.

## Chat page

The main page at `/assistants` includes:

- **Conversation management:** Each assistant has its own conversation list. Use a conversation's menu to rename, pin, or delete it. Pinned conversations stay at the top.
- **Assistant details:** The info button displays the assistant's description, available models, and assigned tools grouped by source.
- **Starter prompts:** New conversations open with the assistant's description and starter suggestions. Clicking a suggestion sends it right away.
- **Message actions and inspection:** Assistant replies include **Copy**, **Copy as rich text** (for pasting formatted output into Teams, Outlook, or email), and **Regenerate** (with branch navigation when you regenerate a reply). Model reasoning appears in a collapsible block, and standard tool calls can be expanded to inspect their inputs and outputs.
- **Composer and attachments:** The composer provides model and reasoning-effort pickers, accepts images (selected or pasted) and text or code files up to 7 MB each, displays a context-window usage gauge when `contextWindow` is configured, and lets you stop an in-progress reply. Stopped replies end with "Request interrupted", and dropped connections show "Connection lost".
- **Media preview:** Attached images and SVG files open in a fullscreen pan-and-zoom viewer.

## Panel

The side panel adds a floating button in the bottom-right corner of every page (except on `/assistants` itself, and hidden for users without `assistant.use`). Opening it displays a single conversation alongside the current page, pushing the page layout over rather than covering it. Clicking **Open in Assistants** moves that same conversation to the full `/assistants` page.

![AI Assistants side panel open beside the Backstage catalog, with a user asking to explain the podcast system and the assistant answering with its tool calls, a component table, and an architecture diagram](images/explain-system.png)

Because the panel wraps the Backstage app layout, it ships as a module for the `app` plugin. Add `assistantsPanelModule` to your app's `features` array to enable it:

```ts
import assistantsPlugin, {
  assistantsPanelModule,
} from '@drewswiredin/backstage-plugin-assistants/alpha';

export default createApp({
  features: [assistantsPlugin, assistantsPanelModule],
});
```

### Switching assistants and conversations

The panel opens with the default assistant (configured via **Make default** in the admin editor). If a user has access to additional assistants, they can switch from the assistant name menu in the panel header. That selection is saved in the browser and starts a new conversation; if the selected assistant is later removed or restricted, the panel falls back to the default assistant.

The history button in the panel header lists past conversations for the active assistant so you can resume any of them. The model and reasoning-effort pickers, tool cards, approvals, forms, and attachments all work the same way as on the full chat page.

### Layout, shortcuts, and behavior

- **Toggle shortcut:** Press `Ctrl+/` (`⌘/` on macOS) to open or collapse the panel.
- **Collapse and pin:** Clicking outside the panel or pressing `Esc` collapses it into a narrow strip on the right edge while keeping the active conversation open. Click the pin icon in the header to keep the panel open while you interact with the page (for example, while following instructions). Pin state is remembered per browser.
- **Status strip:** The collapsed strip's left edge uses the assistant's accent color. It pulses while the assistant is generating a response and stays lit when a reply is unread, matching the dot on the sidebar icon. Clicking the close (`×`) button hides the strip and restores the floating button.
- **Dialogs and drawers:** Backstage dialogs and drawers (such as the entity inspector or Kubernetes pod viewer) open beside the panel instead of overlapping it, and interacting with the panel does not dismiss them.
- **Resizing and persistence:** Drag the left edge of the panel to resize it, or double-click the edge to reset to the default width. Below tablet widths, the panel expands to fill the screen. The panel remembers your last quick conversation in the browser; only **+** and **Open in Assistants** start a new one.

### Page awareness and navigation tools

When you chat from the panel, it sends basic page context with each turn (the current path, page title, and catalog entity reference if you are viewing an entity). In addition, three built-in client tools let assistants understand and navigate your Backstage instance without custom per-plugin code:

- **`read_current_page`:** Extracts an outline of the page the user is viewing, including headings, text, buttons, links, tabs, form fields, tables, alerts, chart or graph labels, TechDocs content, open dialogs, and matching lines from log viewers. This lets users ask questions like "what does this error mean?" or "which button should I click?" on any page. When used, it appears as a chip in the conversation.
- **`describe_portal`:** Reads the new-frontend-system app tree to inspect installed plugins, top-level pages with their paths, and catalog entity tabs (such as Kubernetes, CI, or API docs). This lets assistants answer questions like "what's available in Backstage?" or "where can I find API docs?" with links, without requiring the visualizer plugin.
- **`portal__navigate`:** Navigates the user to another path in Backstage (preserving query strings and hashes) while keeping the active conversation open in the side panel, even if the conversation started on `/assistants`. It only allows internal portal paths (rejecting external URLs, `/api` paths, and script URLs). It does not bypass route permissions, so navigating to a restricted page displays Backstage's normal access-denied view. Navigating to a path under `/assistants` opens the conversation on the full page instead. This tool is only enabled when `assistantsPanelModule` is installed.

To disable any of these tools globally across your app, turn off their extensions in `app-config.yaml`:

```yaml
app:
  extensions:
    - assistant-client-tool:assistants/read-current-page: false
    - assistant-client-tool:assistants/describe-portal: false
    - assistant-client-tool:assistants/portal-navigate: false
```

## Homepage

If your app uses `@backstage/plugin-home`, you can add a chat composer widget to the home page. It uses the same composer as the chat page and side panel. Submitting a prompt creates a new conversation, hands it off to the side panel (or opens `/assistants` if the panel module is not installed), and resets the widget for the next question.

The homepage module is exported from the `/home` entry point and has an optional peer dependency on `@backstage/plugin-home-react` (so apps without a home page do not pull it in). Install `@backstage/plugin-home-react` alongside `@backstage/plugin-home`:

```bash
yarn --cwd packages/app add @backstage/plugin-home-react
```

Register `assistantsHomeModule` in your app's `features`:

```ts
import { assistantsHomeModule } from '@drewswiredin/backstage-plugin-assistants/home';

export default createApp({
  features: [assistantsPlugin, assistantsPanelModule, assistantsHomeModule],
});
```

The module registers a `HomePageWidget` named `AssistantComposer`. You can choose from four visual variants using the `variant` option:

![The four homepage composer variants: bar across the top, padded and full side by side, and titled below](images/home-composer.png)

| `variant`          | Appearance                                                                                                                                                                     | Grid rows |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- |
| `bar`              | A single-row search-style composer with no header, assistant picker, or model picker. Sends to the user's last selected assistant, or the default assistant if none is stored. | 2         |
| `padded` (default) | The assistant picker and full composer (attachments, model, and reasoning effort pickers) inside the standard card padding.                                                    | 3         |
| `full`             | Same controls as `padded`, extending edge to edge inside the home card.                                                                                                        | 3         |
| `titled`           | Same as `padded`, with a standard home card header above it. Customize the heading with `title` (defaults to `"Ask the assistant"`).                                           | 4         |

You can also set `width` to control the composer's width as a percentage of the card (`20` to `100`). It defaults to `100` for `bar` and `80` for the other variants.

Configure the widget and place it on the home page grid in `app-config.yaml`:

```yaml
app:
  extensions:
    - home-page-widget:assistants/AssistantComposer:
        config:
          variant: bar
          width: 100
    - page:home:
        config:
          defaultConfig:
            - component: AssistantComposer
              column: 0
              row: 0
              width: 12
              height: 2 # match the variant's grid rows
```

The input placeholder uses the active assistant's **Composer placeholder** field from the admin editor, falling back to `"Ask about your services, docs, or anything in Backstage…"`. For the `bar` variant, setting a prompt like `"Ask anything about our systems…"` on your default assistant makes it feel like a portal search bar. Note that a user's saved custom home layout takes precedence over `defaultConfig` until they click **Restore defaults**.

To embed the composer outside the home grid (such as inside a custom card or page), import the `AssistantComposer` component directly:

```tsx
import { AssistantComposer } from '@drewswiredin/backstage-plugin-assistants/home';

<AssistantComposer variant="padded" width={90} />;
```

The `full` variant expects the home card's 16 px padding; the other variants work in any container.

## Generative UI

The plugin includes five built-in client tools that require no backend configuration:

- **`render_form`:** Displays an inline form inside the chat and returns the submitted values to the model.
- **`download_file`:** Renders a download chip for generated text files (CSV, JSON, Markdown, source code, or SVG) with a copy button.
- **`read_current_page`:** Reads an outline of the page the user is viewing (see [Panel](#panel)). Can be disabled in app config.
- **`describe_portal`:** Lists installed plugins, pages, and entity tabs (see [Panel](#panel)). Can be disabled in app config.
- **`portal__navigate`:** Navigates to another page in Backstage while keeping the chat open in the side panel (see [Panel](#panel)). Available when the panel module is installed and can be disabled in app config.

Assistant replies support GitHub Flavored Markdown (tables, task lists, strikethrough) and Mermaid diagrams. Mermaid code blocks render inline using Backstage's current light or dark theme and open in a fullscreen pan-and-zoom view.

### Forms and scaffolder pickers

When an assistant calls `render_form`, the form resolves Backstage scaffolder field extensions at runtime (including owner, entity, and repo pickers, as well as any custom fields registered in your app). If `@backstage/plugin-scaffolder` is installed, those pickers populate from the catalog; otherwise, they fall back to plain inputs.

Because scaffolder parameter schemas render with `ui:field` and `ui:options` intact, an assistant can display a scaffolder template's exact form inside the conversation and then run the template with the submitted values. See [Run a scaffolder template from the conversation](tools.md#run-a-scaffolder-template-from-the-conversation) for setup details.

## Customize the sidebar

The plugin registers its navigation item under the id `page:assistants`. Its icon displays a live status dot: amber while any of the user's conversations are running, and red when a reply is unread, regardless of which surface started the conversation.

By default, the sidebar entry is visible to all users; users without `assistant.use` see a "You are not permitted to use assistants" message when they open it. If you want to hide the sidebar item completely for unauthorized users, `take()` the entry in a custom `NavContentBlueprint` and wrap it with `usePermission`:

```tsx
// packages/app/src/modules/nav/Sidebar.tsx
import type { ReactNode } from 'react';
import { Sidebar, SidebarItem } from '@backstage/core-components';
import { NavContentBlueprint } from '@backstage/plugin-app-react';
import { usePermission } from '@backstage/plugin-permission-react';
import { assistantUsePermission } from '@drewswiredin/backstage-plugin-assistants-common';

function IfAssistantsAllowed({ children }: { children: ReactNode }) {
  const { allowed } = usePermission({ permission: assistantUsePermission });
  return allowed ? <>{children}</> : null;
}

export const SidebarContent = NavContentBlueprint.make({
  params: {
    component: ({ navItems }) => {
      const nav = navItems.withComponent(item => (
        <SidebarItem icon={() => item.icon} to={item.href} text={item.title} />
      ));
      const assistants = nav.take('page:assistants');
      return (
        <Sidebar>
          {nav.take('page:catalog')}
          <IfAssistantsAllowed>{assistants}</IfAssistantsAllowed>
          {nav.rest({ sortBy: 'title' })}
        </Sidebar>
      );
    },
  },
});
```

If you build a completely custom sidebar item instead of taking `page:assistants`, import `<AssistantsNavIcon />` from `@drewswiredin/backstage-plugin-assistants` to keep the live status dot.
