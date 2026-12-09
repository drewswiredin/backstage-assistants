# Marketplace listing

`backstage-directory-entry.yaml` is the plugin entry for the [backstage.io plugin directory](https://backstage.io/plugins). Before submitting, make sure the repository is public and that the README linked under `documentation` includes screenshots (the directory card displays only the icon).

To submit or update the listing from a fork of `backstage/backstage`:

1. Copy `backstage-directory-entry.yaml` to `microsite/data/plugins/assistants.yaml`.
2. Copy `docs/images/icon.png` to `microsite/static/img/assistants-logo.png` (matching `iconUrl`).
3. Set `addedDate` to the date of your pull request.
4. Run `yarn install && node ./scripts/verify-plugin-directory.js`.
5. Commit with `git commit -s` (DCO sign-off is required) and open the pull request.
