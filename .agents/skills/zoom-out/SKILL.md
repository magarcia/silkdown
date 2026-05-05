---
name: zoom-out
description: Step up one layer of abstraction and produce a map of relevant modules, callers, and data flow using silkdown's vocabulary (decorate/, widgets/, util/, plugin.ts, the Live Preview algorithm, the public API at packages/*/src/index.ts). Auto-trigger when the agent or user is unfamiliar with a section — first time touching a file, large surface change, cross-package refactor, "where does X live", "how does Y work end-to-end", or before drafting a plan that crosses 3+ files. Also fires on: "zoom out", "give me the big picture", "map the modules", "trace the flow".
---

I don't know this area of code well. Go up a layer of abstraction. Give me a map of all the relevant modules and callers, using silkdown's vocabulary (the Live Preview algorithm in docs/architecture.md, the decorate/widgets/util layout in packages/core/src, the React adapter pattern in packages/react/src). Use docs/architecture.md, docs/gotchas.md, and CLAUDE.md as the source of domain truth. Identify which package boundaries are crossed and whether the public API at packages/api-snapshot/src/consumer.ts is affected.
