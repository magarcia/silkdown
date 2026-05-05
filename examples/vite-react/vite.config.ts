import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { cmOptimizeDeps } from "../../vite.shared.js";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const COVERAGE = process.env.COVERAGE === "1";

const coverageAliases = COVERAGE
  ? [
      {
        find: "@silkdown/core/theme.css",
        replacement: resolve(__dirname, "../../packages/core/src/theme.css"),
      },
      {
        find: /^@silkdown\/core$/,
        replacement: resolve(__dirname, "../../packages/core/src/index.ts"),
      },
      {
        find: /^@silkdown\/react$/,
        replacement: resolve(__dirname, "../../packages/react/src/index.ts"),
      },
    ]
  : [];

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: coverageAliases,
  },
  optimizeDeps: {
    include: [...cmOptimizeDeps],
    exclude: COVERAGE ? ["@silkdown/core", "@silkdown/react"] : [],
  },
  server: {
    port: 5173,
    strictPort: true,
    sourcemapIgnoreList: () => false,
  },
});
