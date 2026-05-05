import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL(".", import.meta.url)), "..");

export const COVERAGE_ENABLED = process.env.COVERAGE === "1";

// Files we want to count toward e2e coverage, keyed by basename. Vite dev
// source maps strip path info, so monocart sees these as bare names. The
// list is a whitelist; barrels (index.ts), pure type files (types.ts),
// and non-library files (App.tsx, main.ts, main.tsx, seed.*) are out.
//
// `SilkdownEditor.tsx` is intentionally excluded: its imperative handle
// (getValue/setValue) is an API consumers call from JS, not something the
// example app exercises. React unit tests cover the full surface; e2e
// covers it indirectly via mount + prop-driven typing in
// `examples/vite-react`.
const KEEP_BASENAMES = new Set<string>([
  // packages/core/src
  "plugin.ts",
  "shortcuts.ts",
  "url.ts",
  // packages/core/src/decorate
  "block.ts",
  "blockquote.ts",
  "fence.ts",
  "heading.ts",
  "inline.ts",
  "link.ts",
  "list.ts",
  "shared.ts",
  // packages/core/src/util
  "selection.ts",
  "tree.ts",
  // packages/core/src/widgets
  "image.ts",
  "task.ts",
]);

export const coverageOptions = {
  outputDir: resolve(ROOT, "coverage", "e2e"),
  reports: ["v8", "json-summary", "console-summary"],
  cleanCache: false,
  entryFilter: (entry: { url: string }) => {
    if (!/^http:\/\/localhost:(4174|5173)\//.test(entry.url)) return false;
    if (entry.url.includes("/node_modules/")) return false;
    if (entry.url.includes("/@vite/")) return false;
    if (entry.url.includes("/@react-refresh")) return false;
    if (entry.url.includes("/.local/share/pnpm/")) return false;
    // Strip the bare document URL (page.goto("/")) and any non-script asset.
    const path = new URL(entry.url).pathname;
    if (path === "/" || path === "") return false;
    if (/\.(css|html|md|png|jpe?g|svg|woff2?)(\?|$)/.test(entry.url)) return false;
    return true;
  },
  sourceFilter: (sourcePath: string) => KEEP_BASENAMES.has(sourcePath),
};
