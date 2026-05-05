# Changesets

Versioning is managed by [changesets](https://github.com/changesets/changesets).

To record a change for the next release:

```bash
pnpm changeset
```

This walks you through the affected packages, the bump type (patch/minor/major), and a summary. Commit the resulting markdown file under this directory.

`@silkdown/core` and `@silkdown/react` are linked: a bump on either also bumps the other to the same version, so consumers never see version skew.

The example app and the e2e harness are private and ignored by changesets.
