# packages/api-snapshot — Agent Guide

The public-API type gate. Not published — `private: true`. `pnpm typecheck`
running here is the CI signal that catches accidental API breakage. Read the
root `AGENTS.md` first.

## How it works

If a public export disappears or changes shape incompatibly, `src/consumer.ts`
fails to typecheck and CI rejects the change. The pinning patterns themselves
(`typeof` for values, annotated `declare const` for types) are visible in the
file — read it directly.

## When to edit consumer.ts

- A public export is **added** — add a corresponding pin.
- A public export is **intentionally removed** — remove the pin and add a
  changeset noting the breaking change.
- A public export's type **intentionally changes shape** — update the pin.
  If you find yourself "fixing" the snapshot to make a typecheck pass without
  thinking, you're masking a breaking change. Stop and reconsider.

## What this package is not

- It is not a runtime test; nothing executes here.
- It is not a linter; oxfmt/oxlint cover style.
- It is not a place to add helpers, utilities, or anything else. The only
  file is `src/consumer.ts`.
