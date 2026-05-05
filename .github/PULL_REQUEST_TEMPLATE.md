<!--
Thanks for the PR. Keep it focused — one logical change per PR.

If this is a draft / WIP, open it as a draft. CI will run either way.
-->

## Summary

<!-- One or two sentences: what changed, and why. -->

## Linked issues

<!-- Closes #123, refs #456. Skip if there's no tracking issue. -->

## Type of change

- [ ] Bug fix (non-breaking)
- [ ] New feature (non-breaking, additive)
- [ ] Breaking change (public API or behavior change)
- [ ] Refactor / internal cleanup (no behavior change)
- [ ] Documentation
- [ ] Tooling / CI / build

## Public API impact

<!--
The public API is anything re-exported from packages/*/src/index.ts.
If this PR changes that surface, packages/api-snapshot/src/consumer.ts
MUST be updated in the same commit. The api-snapshot typecheck is the
visible signal that an API change happened.
-->

- [ ] This PR does **not** change the public API.
- [ ] This PR changes the public API and `packages/api-snapshot/src/consumer.ts` is updated.
- [ ] A changeset has been added (`pnpm changeset`) with the correct bump.

## Verification

- [ ] `pnpm verify` passes locally (typecheck + lint + format + tests + build + size).
- [ ] `pnpm test:e2e` passes (only required when behavior, interaction, or runtime wiring changes).
- [ ] New behavior has a test at the right level (unit / integration / e2e — see `CONTRIBUTING.md`).

## Decoration / widget changes (only if applicable)

- [ ] Iterates `view.visibleRanges`, not the whole document.
- [ ] Returns `false` from `enter` after handling a node that owns its inline children.
- [ ] Adds ranges to `RangeSetBuilder` in monotonically non-decreasing order.
- [ ] `atomicRanges` wiring is preserved (or the change is intentional and documented).
- [ ] If this touches an item in `docs/gotchas.md`, the PR description names which one.

## Peer-dependency hygiene (only if applicable)

- [ ] No `@codemirror/*` or `@lezer/*` package was added to `dependencies` (they stay in `peerDependencies`).
- [ ] `external` callbacks in `vite.config.ts` are still correct.

## Screenshots / recordings

<!-- For UI or behavior changes, a short screen recording is worth a thousand words. -->

## Notes for reviewers

<!-- Anything non-obvious: tradeoffs, follow-ups, open questions. -->
