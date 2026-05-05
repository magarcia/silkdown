import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import dts from "vite-plugin-dts";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { getVitestReporters } from "../../vite.shared";

const __dirname = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, "src/index.ts"),
      formats: ["es"],
      fileName: () => "index.js",
    },
    sourcemap: true,
    minify: false,
    target: "es2022",
    rollupOptions: {
      external: (id) =>
        id === "react" ||
        id === "react-dom" ||
        id === "react/jsx-runtime" ||
        id.startsWith("react/") ||
        id.startsWith("react-dom/") ||
        id.startsWith("@codemirror/") ||
        id.startsWith("@lezer/") ||
        id.startsWith("@silkdown/"),
    },
  },
  plugins: [
    react(),
    dts({
      entryRoot: "src",
      rollupTypes: true,
      tsconfigPath: "./tsconfig.json",
      include: ["src/**/*.ts", "src/**/*.tsx"],
    }),
  ],
  test: {
    environment: "happy-dom",
    globals: false,
    include: ["test/**/*.test.{ts,tsx}"],
    reporters: [...getVitestReporters()],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/index.ts"],
      reporter: ["text", "json-summary", "json"],
    },
  },
});
