import type { SilkdownHarness } from "./types.js";

/** Ambient harness API exposed on `window` for Playwright specs. */
declare global {
  interface Window {
    __silkdown: SilkdownHarness;
  }
}

export {};
