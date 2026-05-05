# Silkdown documentation

Reference material for using and extending Silkdown.

## Start here

If you're new to the library, read these in order:

1. [Project README](../README.md) — what Silkdown is, the quickstart for React and vanilla CodeMirror, and a feature summary.
2. [`@silkdown/core` README](../packages/core/README.md) — the keymap, theme variables, and option reference for the core extension.
3. [`@silkdown/react` README](../packages/react/README.md) — the React component API, props, and the imperative ref.

## Reference

- [Architecture](architecture.md) — the model behind Live Preview: how decorations, the syntax tree, and `atomicRanges` cooperate to hide and reveal Markdown markers as the cursor moves.
- [Gotchas](gotchas.md) — failure modes and edge cases that have a known answer: peer-dependency identity, decoration ordering, IME composition, block widgets, mobile, large documents, SSR, and the extension points for frontmatter and wikilinks.
- [UX guide](ux-guide.md) — the desired editing experience as concrete DO / DON'T rules: layout stability, cursor sacredness, marker reveal, block widgets, lists, copy-paste, mobile, IME, performance, undo, and the recurring anti-patterns that lose users.

## Working in the repo

Agent-facing rules and verification expectations live in [`AGENTS.md`](../AGENTS.md) at the repository root, and a per-package `AGENTS.md` in each `packages/*` folder. Those files are the source of truth for tooling, conventions, and the public API contract.
