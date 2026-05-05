import { defineConfig } from "vitest/config";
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
      external: (id) => id.startsWith("@codemirror/") || id.startsWith("@lezer/"),
      output: {
        assetFileNames: (asset) => {
          if (asset.name === "style.css" || asset.name === "index.css") return "theme.css";
          return asset.name ?? "[name][extname]";
        },
      },
    },
    cssCodeSplit: false,
  },
  plugins: [
    dts({
      entryRoot: "src",
      rollupTypes: true,
      tsconfigPath: "./tsconfig.json",
      include: ["src/**/*.ts"],
    }),
  ],
  test: {
    environment: "happy-dom",
    globals: false,
    include: ["test/**/*.test.ts"],
    reporters: [...getVitestReporters()],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/index.ts", "src/types.ts", "src/css.d.ts", "src/theme.ts"],
      reporter: ["text", "json-summary", "json"],
    },
  },
});
