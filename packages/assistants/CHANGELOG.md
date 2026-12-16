# Changelog

All notable changes to `@drewswiredin/backstage-plugin-assistants`. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Unreleased

### Changed

- The README leads with the side panel and shows screenshots of the panel, inline forms, approvals, and homepage composer. The package description, keywords, and homepage link match.

## 0.29.1 - 2026-12-09

### Fixed

- The assistant picker dropdown in the panel and homepage composer now expands to fit assistant names (up to 360 px) with compact icon spacing, truncates very long titles cleanly with an ellipsis, and leaves space before the active checkmark so it never overlaps text.

## 0.29.0 - 2026-11-24

### Changed

- The editor's read-only platform instructions show the text of common 0.22.0 (untrusted tool results, approvals).

## 0.28.0 - 2026-11-17

### Fixed

- Per-user tokens from the Backstage sign-in (`userCredentials`) that the provider revoked early (e.g. GitHub App tokens rotated by a refresh in another tab) are replaced and the call retried, instead of failing with 401. The tab answers the backend's request with a token from the sign-in's refresh endpoint and sends that token on its later turns. The approval card's diff is read again with a new token the same way.

### Added

- **Reconnect <provider>** on a tool call whose server still refuses the sign-in: signs out of the provider and opens its sign-in.
- `AssistantsApi.claimCredentialRequest(id)` and `answerCredentialRequest(id, headers)`.

## 0.27.0 - 2026-11-15

### Added

- Admins set the order assistants are listed in: up and down arrows on a row in the editor move it, saved at once. Users see the assistants they can use in that order on the page, in the panel, and in the composer pickers; the default assistant is always first.
- `AssistantsApi.reorderAssistants(ids)`.

### Changed

- The Assistants page opens on the assistant last used there instead of the first listed, landing on its most recent conversation. `?assistant=<id>` still wins.
- The editor lists assistants in list order instead of by title; a new assistant goes to the end.

### Fixed

- The panel's edge and its working and unread glow now take the colour of an assistant created or recoloured after the app loaded. The panel loaded the assistant list once per app load, so it fell back to the default colour until a full reload; it now reloads the list after each change in the editor, and when the picked assistant isn't in it.

## 0.26.0 - 2026-11-13

### Changed

- `portal__navigate` is now a built-in like `read_current_page` and `describe_portal`: every assistant has it while the app has the panel, the platform instructions say when to use it, and it no longer appears in the editor's picker. An entry saved in an assistant's tools does nothing and is flagged in the editor ("built in — every assistant already has it") so it can be removed.
- The editor's Tools section shows browser tools in one group per namespace (`kube-admin`, `mongo`, ...) instead of a single "Browser tools" group, with the contributing plugin named when a plugin contributes its own tools. The assistant details dialog groups them the same way.

### Added

- The assistant details dialog (the info icon on an assistant) marks each tool that asks for the user's approval before it runs with the gavel the editor uses: tools named in `requireApproval`, and browser tools that write or are destructive.
- `ClientToolsApi.pluginOf(name)`: the frontend plugin that contributed a client tool.

## 0.25.1 - 2026-11-13

### Fixed

- After `portal__navigate` opens a page, the browser gets a `popstate` event with the new URL in place. A page that reads its URL only on that event, rather than through the router, now follows a second link while it is already open instead of ignoring it.

## 0.25.0 - 2026-11-13

### Added

- `portal__navigate`, a browser tool that opens a page in the portal for the user. The conversation carries on in the panel beside the page, including one started on the full Assistants page: the page hands the conversation to the panel, which rejoins the running turn. The tool takes a path in this portal, keeps its query and hash, and refuses other sites, `/api` routes, and script URLs; a path inside the Assistants page opens the conversation there. It is offered when the app has the panel module and an assistant enables it under Browser tools, and shows "Opened <path>" in the conversation.

## 0.24.2 - 2026-11-13

### Changed

- The README is now a short description, requirements, and install; the rest of the manual moved to the [docs site](https://drewswiredin.github.io/backstage-assistants/). The package description is reworded.

## 0.24.1 - 2026-10-27

### Fixed

- `read_current_page` now reads a catalog entity page's main column. The entity layout wraps it in a `display: contents` element, which has no box of its own, so the reader took it for hidden and returned only the About card; the API definition, Consumers, Providers, and Relations cards were missing, and `find` matched nothing in them.
- `read_current_page` now reads TechDocs content, which renders inside a shadow root the reader never entered.
- `read_current_page` now reads the labels of a graphic, such as the nodes and edges of the catalog's relations graph, as `[graphic: …]`; icons carry none and still read as nothing.

## 0.24.0 - 2026-10-26

### Added

- The collapsed panel's strip has a left edge in the assistant's color, so it stays distinct beside a drawer of the same shade. It glows onto the page in a slow pulse while the assistant is working and holds the glow while a reply is unread, matching the dot on its icon; hovering thickens the edge.

- Turns on a provider that runs its own tool loop: an approval asked on a held call is answered through `/held-calls/:id`, and a client tool's call runs in the browser while the turn is live. `render_form` waits for the form; a tool that would ask first (a write, or Connect) is declined with a message the model sees.

### Fixed

- Backstage dialogs and drawers, such as a Kubernetes pod or deployment, now open beside the panel and the collapsed strip instead of covering them. A right-hand drawer now slides in from the panel's edge and takes its width from the page beside the panel. The 0.23.0 rules never matched, because the panel's theme renames MUI's class names.
- `read_current_page` now reads an open MUI drawer, such as a Kubernetes pod's details; the same class renaming hid it.
- The model and effort pickers in every composer get the compact pill styling they were meant to have; the same class renaming kept it from applying.
- With replicated backends, a conversation you send from no longer stays without its working dot (and then its unread dot) when the turn runs on a replica other than the one this browser receives signals from. The tab re-checks status as soon as its message is accepted, which starts the re-check that catches the reply.

## 0.23.2 - 2026-10-26

### Fixed

- The README's demo stills open a video that plays; they linked to a GitHub page that can't show the video.
- The README's setting for turning off `read_current_page` or `describe_portal` names the extension `assistant-client-tool:assistants/<name>`; the documented `client-tool:` key matched nothing. The editor's group is named "Browser tools", and a client tool's `timeoutMs` is capped at 120 s.

## 0.23.1 - 2026-10-26

### Fixed

- A reply read in the open panel no longer shows the unread dot on the button after you close the panel. Every view in a tab (the page, the panel, its button, the nav item) now shares one copy of conversation status, so a late status response can no longer bring back a dot you already cleared, and the tab makes one status request where it made one per view.

## 0.23.0 - 2026-10-26

### Added

- A pin in the panel header keeps the panel open while you work on the page; unpinned, a click on the page or `Esc` collapses it as before. The pin is remembered in this browser. The header's separate hide chevron is gone: unpinned, clicking the page does the same, and `Ctrl+/` still toggles.

- Double-clicking the panel's left edge (or `Home` while it has focus) resets the panel to its default width; the edge's tooltip says so.

### Fixed

- Backstage dialogs and drawers, such as the entity inspector or a Kubernetes pod, open beside the panel instead of covering it or the collapsed strip, and the floating button stays above them.
- Clicking or typing in the panel no longer closes an open Backstage dialog or drawer, and the panel no longer collapses on clicks inside a Backstage UI dialog.
- The panel no longer shows an error page when you change the model after its remembered conversation was deleted elsewhere: it starts blank without the old conversation, and a model or effort choice that can't be saved no longer surfaces as an unhandled error on any surface.
- A conversation started from the homepage composer opens in the panel (or on the Assistants page) with its reply streaming, instead of an empty chat. The composer hands it over once the server reports the turn running, so a backend replica that starts the turn late no longer loses the race.
- At its narrowest, the panel header keeps all its buttons in view: the assistant name shortens with an ellipsis instead, and hovering it shows the full name.
- In a narrow composer, such as the panel near its minimum width, the model and effort pickers show as icons (sparkles and a speedometer) with their values in a tooltip, instead of text cut to a letter or two.

## 0.22.2 - 2026-10-23

### Fixed

- The nav icon's unread dot clears as soon as you open the conversation, also on a backend with several replicas, where the server's read signal may not reach this browser.

## 0.22.1 - 2026-10-23

### Fixed

- A server's question that can't be tied to one tool call reads "<server> needs input" without naming a tool.

## 0.22.0 - 2026-10-23

### Added

- Connecting to an MCP server that runs its own OAuth (backend `provider: oauth`): the Connect chip opens the server's sign-in in a popup through the backend, which keeps the tokens; once connected the chip reads "✓ <name>" and its × disconnects. An expired sign-in shows "Reconnect <name>". The editor's Connect does the same. New `AssistantsApi` methods: `getMcpOAuthStatus`, `startMcpOAuth`, `disconnectMcpOAuth`.
- MCP elicitation: a server's question mid-call appears on the tool call as a form (text, number, yes/no, single and multiple choice) with Submit and Decline, and a warning when a field looks like a secret; Submit is enabled once the answer fits. After an answer the card shows the outcome, and a call whose question was declined, cancelled, or expired is marked on its row, also after a reload. Chat requests say the browser renders these (`elicitation: true`). New `AssistantsApi.respondElicitation`.

### Fixed

- The editor's tool picker lists a per-user MCP server whose tools nobody has listed yet, with its Connect button and a note in place of tools; it used to leave the server out, so it couldn't be connected from the editor.

## 0.21.1 - 2026-10-23

### Changed

- The editor's tool groups say where tools come from and whose identity they run under. Each header gives the source's name, then its kind (Backstage, Browser, MCP server), then "Runs as you" with the specifics (your Backstage permissions, your own sign-ins in the browser, or your sign-in for a per-user MCP server) under a person icon, or "Shared credential" under a key, in amber, for an MCP server with one configured identity. A rule separates the groups in the list and the picker, and in the picker each group's header stays at the top until the next pushes it off. The detail dialog tags groups the same way.

### Fixed

- Adding a tool, model, or access entry no longer scrolls the picker back to the top or clears the search, so a run of adds keeps its place.
- A denied tool call shows as one row with a block icon and "Denied, not run" (with the rule's reason when a rule denied it), instead of a separate note followed by a green check on the same line.
- A new call is no longer denied without asking because an earlier call of the same tool in the message was denied: only calls waiting together follow one approval.

## 0.21.0 - 2026-10-22

### Added

- "Connect GitHub" chips beside the model picker for each per-user MCP server the user hasn't signed in to; the chat sends the user's tokens (from Backstage's SCM auth or the provider's auth API) in the credentials header with every request.
- The approval card shows a configured write as its repository, branch, path, commit message, and a diff against the current content (`react-diff-viewer-continued`, loaded on first use), one collapsible diff per file for a multi-file commit, with "Show raw input" for the JSON. A call denied by an argument rule shows the reason.
- The editor lists a per-user server's tools as the admin and offers Connect when it has none cached; its tools show a "runs as you" icon.

### Changed

- Gated tools of a per-user server have no Always allow unless the server allows it.

## 0.20.2 - 2026-10-22

### Changed

- The Assistants nav entry shows the working and unread dot without a custom sidebar: `AssistantsNavIcon` is the page's icon, so a turn left running on the Assistants page shows in the nav on every page. A custom sidebar that `take()`s `page:assistants` gets it too.
- The panel's assistant picker shows each assistant's working or unread dot, and its history menu each conversation's, so a conversation started elsewhere can be found and opened from the panel.

## 0.20.1 - 2026-10-22

### Fixed

- An assistant picked in the panel switches the homepage composer at once, and a pick in the composer switches the panel; before, the other surface caught up only after a page change.

## 0.20.0 - 2026-10-22

### Added

- `describe_portal`, a built-in client tool: what this Backstage instance offers (its plugins, its pages with their paths, the tabs on a catalog entity's page, and the client tools the browser can run), read from the app tree every new-frontend-system app builds, with or without the visualizer plugin. "What's in Backstage" and "where do I find X" get an answer with links. Disable it app-wide with `assistant-client-tool:assistants/describe-portal: false`. Requires common 0.15.1.

### Changed

- README: the homepage composer section says to add `@backstage/plugin-home-react` to the app (an optional peer dependency, which no package manager installs on its own), and the whole README is brought up to date with the panel, page context, and the homepage composer.

## 0.19.0 - 2026-10-22

### Added

- The homepage composer: `assistantsHomeModule` from the `./home` entry point adds `home-page-widget:assistants/AssistantComposer` to a `@backstage/plugin-home` home page, the panel's surface with the conversation hidden. `variant` sets its look: `bar` (one row, like a search bar), `padded` (default; the assistant picker and the full composer inside the card's padding), `full` (edge to edge), or `titled` (under a card header, `title` sets the text), and `width` sets the composer's width as a percentage of the card (100 for `bar`, 80 otherwise, by default). The first send creates the conversation and hands it to the panel, which continues it; without the panel it opens on the page. The `AssistantComposer` component is exported for an app's own card or page. `@backstage/plugin-home-react` is an optional peer dependency used only by that entry point.
- `usePanelControl`: a page component opens the panel, on a conversation or with a first message, through the context the panel wrapper provides.
- The panel's history button lists the assistant's earlier conversations; picking one continues it in the panel.

### Changed

- The composer's hint, when an assistant sets no placeholder of its own, is "Ask about your services, docs, or anything in Backstage…" instead of "Write a message...", on the page, the panel, and the homepage composer.
- The model and reasoning effort pickers moved from the page's thread header into the composer, and the panel's composer has them too. `ConversationSurface` gained a `composerControls` slot.

## 0.18.0 - 2026-10-22

### Added

- `read_current_page`, a built-in client tool: the rendered page as an outline (open dialogs first, then the content; headings, text, buttons, links, tabs, form fields, tables, alerts, and the first lines of long logs, with `find` for the lines around a term), so the assistant can answer "what does this mean" on any page. Disable it app-wide with `assistant-client-tool:assistants/read-current-page: false`.
- The panel sends the page it sits beside with every turn (path, title, catalog entity ref), so the assistant knows where the user is before it reads anything. Requires backend 0.20.0 for the note; an older backend ignores the field.

### Fixed

- A reply that lands while the panel is hidden or collapsed now shows the unread dot on the button or the strip. The hidden surface kept marking its conversation read; only an open panel focuses it now.

## 0.17.0 - 2026-10-22

### Added

- The panel: a floating button in the lower right of every page opens a side panel with one quick conversation, using the assistant's own suggestions and defaults; the page content makes room for it. "Open in Assistants" moves the conversation to the full page. It is `assistantsPanelModule`, a module for the `app` plugin that the app adds to its features. It opens the default assistant; a user with access to more than one picks another from the menu on the assistant's name, and the pick is remembered per browser. Hide (the chevron, `Esc`, or a click on the page) collapses it to a strip at the right edge; Close (the x) brings the button back; either way the conversation is kept. `Ctrl+/` toggles it, the left edge resizes it, and the last conversation is remembered per browser. Contributed client tools, approvals, forms, and attachments work in the panel as on the page.
- `threadRouteRef`: `/assistants/threads/:threadId` opens one conversation on the page. A conversation the caller cannot see lands on the normal page with a notice.
- `clientToolsApiRef`: the registry of contributed client tools, read by every surface that runs a conversation.
- The editor's "Make default" designates the default assistant, shown with a Default chip. The default assistant's "Any signed-in user" access is locked on, and it cannot be deleted until another is made the default. Requires backend 0.19.0.

### Changed

- `AssistantClientToolBlueprint` extensions attach to `api:assistants/client-tools` instead of the page, so the page and the panel share one registration. Contributors are unaffected; a tool is still one `make` call.

## 0.16.1 - 2026-10-21

### Changed

- The editor and the details dialog group contributed tools as "Backstage client tools" next to "Backstage actions": both run as the user, unlike the MCP server groups that follow.
- Backstage dependency ranges track the 1.56 release line. `@backstage/plugin-signals-react` is `^0.0.27`, so a 1.56 app installs one copy.

## 0.16.0 - 2026-10-20

### Added

- `AssistantClientToolBlueprint`: a plugin or module registers a tool that runs in the browser as the signed-in user. A tool declares `attributes` (`readOnly`, `destructive`, `idempotent`), and may declare `auth` (`oauth` through a Backstage OAuth API ref, or a `custom` acquirer), `render`, `isAvailable`, and `timeoutMs`. A tool that is not read-only, is destructive, or is named in the global `requireApproval` asks for approval before every call; a tool that needs a credential shows a Connect control first. Credentials never leave the browser. Only tools in the assistant's allowlist are offered.
- The assistant editor lists registered client tools under "Browser tools" and marks those that ask for approval; the details dialog groups them under "Browser".

### Changed

- `render_form` and `download_file` are client tools registered through the blueprint, with their descriptions and schemas in this package. Requires backend 0.18.0.

## 0.15.4 - 2026-10-15

### Fixed

- Working indicators clear when a turn finishes on another replica, even if its signal never arrives: while any turn runs, status is re-checked every 5 seconds.

## 0.15.3 - 2026-10-14

### Added

- The assistant editor shows the platform instructions read-only under the system prompt.

## 0.15.2 - 2026-10-14

### Changed

- The README documents the chat panel (pin, rename, details, copy, regenerate, context gauge), `?assistant=` links, Always allow, and Signals wiring.

## 0.15.1 - 2026-10-08

### Fixed

- An inline form mounts once its tool-call arguments finish streaming. A
  scaffolder picker reads `ui:options` once, on mount, so an `EntityPicker`
  mounted mid-stream listed every entity instead of its `catalogFilter`
  until the page was reloaded.

## 0.15.0 - 2026-10-08

### Changed

- Backstage dependency ranges track the 1.54 release line.
- `@backstage/plugin-signals` is optional: status updates use signals when the
  app has them and poll otherwise.
- `engines.node` is `>=22.12`.
- Peer ranges are React 18 (`react`, `react-dom` `^18`) and `react-router-dom`
  `^6.30.2`.
- `mermaid` `^11.16.1`; `@remixicon/react` `~4.8.0`.
- `THIRD_PARTY_NOTICES.md` ships in the package.
- `@drewswiredin/backstage-plugin-assistants-common` `^0.11.0`.

### Removed

- `@backstage/ui` dependency.

## 0.14.2 - 2026-09-03

### Fixed

- The `@assistant-ui/*` family, `assistant-cloud`, and the AI SDK (`ai`,
  `@ai-sdk/react`) are declared as caret ranges matching upstream, so a
  consumer resolves one copy of each and can bundle the plugin. The
  `@assistant-ui/core` patch is gone.

## 0.14.1 - 2026-09-03

### Fixed

- `@assistant-ui/core` is declared as a plain version range rather than a
  `patch:` spec, so the package installs outside this repo.

## 0.14.0 - 2026-09-03

### Changed

- Requires backend 0.16.0, which registers `assistant.use` and
  `assistant.manage` with the permissions registry.
