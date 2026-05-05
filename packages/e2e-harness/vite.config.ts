import { defineConfig } from "vite";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { cmOptimizeDeps } from "../../vite.shared.js";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const COVERAGE = process.env.COVERAGE === "1";

// Coverage runs read source directly so V8 attributes lines back to
// packages/*/src/* without needing the dist source maps. Production-style
// runs keep the published artifact under test.
const coverageAliases = COVERAGE
  ? [
      {
        find: "@silkdown/core/theme.css",
        replacement: resolve(__dirname, "../core/src/theme.css"),
      },
      {
        find: /^@silkdown\/core$/,
        replacement: resolve(__dirname, "../core/src/index.ts"),
      },
    ]
  : [];

export default defineConfig({
  resolve: {
    alias: coverageAliases,
  },
  optimizeDeps: {
    include: [...cmOptimizeDeps],
    exclude: COVERAGE ? ["@silkdown/core"] : [],
  },
  server: {
    port: 4174,
    strictPort: true,
    sourcemapIgnoreList: () => false,
  },
});
