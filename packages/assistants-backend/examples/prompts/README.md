# Example system prompts

Starter system prompts you can copy into an assistant and customize for your organization:

- **`general-assistant.md`:** A read-only engineering assistant for exploring the software catalog and TechDocs, covering clarifying questions, search strategy, citations, and diagrams.
- **`devops-assistant.md`:** Adds catalog management and scaffolder tools with a confirm-before-acting policy suited for concise operator workflows.

## How to use

System prompts are stored with each assistant definition in the plugin database rather than in `app-config.yaml`. After installing the backend package, these files are available at `node_modules/@drewswiredin/backstage-plugin-assistants-backend/examples/prompts/`.

To apply one:

1. Sign in as a user with the `assistant.manage` permission.
2. Open the admin editor from the gear icon in the chat sidebar.
3. Paste the file contents into the assistant's **System prompt** field and tailor it to your team.

These prompts do not need to cover Markdown/Mermaid formatting rules or built-in UI tools (`render_form`, `download_file`), because the backend automatically prepends shared platform instructions before every assistant's prompt.
