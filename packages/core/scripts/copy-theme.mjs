import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(here, "../src/theme.css");
const dst = resolve(here, "../dist/theme.css");

mkdirSync(dirname(dst), { recursive: true });
copyFileSync(src, dst);
console.log(`theme.css → ${dst}`);
