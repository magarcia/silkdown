/** Shared Vite snippets for apps consuming `@silkdown/*`; library packages use their own library-mode configs. */

/** Pre-bundle list for `optimizeDeps.include` so the dev server doesn't re-optimize on the first editor render. */
export const cmOptimizeDeps: readonly string[] = [
  "@codemirror/state",
  "@codemirror/view",
  "@codemirror/language",
  "@codemirror/lang-markdown",
  "@codemirror/commands",
  "@codemirror/language-data",
  "@lezer/common",
  "@lezer/highlight",
  "@lezer/markdown",
  "codemirror",
];

/**
 * True when tests are being driven by an automated agent or CI. Used by
 * vitest/playwright configs to switch to a minimal reporter so passing tests
 * don't burn tokens. Detection covers Claude Code (`CLAUDECODE=1`,
 * `AI_AGENT=*`), Codex CLI (`AGENT=codex`), and any CI that sets `CI=true`.
 */
export function isAgentEnvironment(): boolean {
  const env = process.env;
  if (env.CI === "true") return true;
  if (env.CLAUDECODE === "1") return true;
  if (env.AGENT === "codex") return true;
  if (env.AI_AGENT) return true;
  return false;
}

/** Vitest reporter list — `dot` for agents/CI, `default` for humans. */
export function getVitestReporters(): readonly string[] {
  return isAgentEnvironment() ? ["dot"] : ["default"];
}

/** Playwright reporter — `github` in CI, `dot` for other agents, `list` for humans. */
export function getPlaywrightReporter(): "github" | "dot" | "list" {
  if (process.env.CI === "true") return "github";
  if (isAgentEnvironment()) return "dot";
  return "list";
}
