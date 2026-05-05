# packages/e2e-harness — Agent Guide

Vite app served on **port 4174** that mounts silkdown for Playwright tests in
`/e2e`. Not published — `private: true`. Read the root `AGENTS.md` first.

## Contract with /e2e

- The DOM structure that specs in `/e2e/*.spec.ts` query against is part of
  this harness's contract. Changing a selector here without updating the
  matching spec breaks CI.
- The dev server **must** start on port 4174 with `--strictPort`. Playwright
  config (`playwright.config.ts` at the root) hardcodes that URL. Don't
  change the port.
- The harness is intentionally minimal — single page, single editor, no
  auth, no routing. Don't add layers that aren't testable at the editor
  level.

## When to touch this package

- Adding a new e2e scenario that needs an additional editor variant
  (different config, different seed content).
- Reproducing a CM6 bug found in the wild before writing the regression
  test in `/e2e`.

That's roughly the whole list. Editor logic itself lives in
`packages/core`; this package only wires it to a page.
