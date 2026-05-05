import { test as base } from "@playwright/test";
import MCR from "monocart-coverage-reports";
import { COVERAGE_ENABLED, coverageOptions } from "./coverage.config";

type CoverageFixture = { _coverage: void };

export const test = base.extend<CoverageFixture>({
  _coverage: [
    async ({ page }, use) => {
      if (!COVERAGE_ENABLED) {
        await use();
        return;
      }
      await page.coverage.startJSCoverage({ resetOnNavigation: false });
      await use();
      const jsCoverage = await page.coverage.stopJSCoverage();
      const mcr = MCR(coverageOptions);
      await mcr.add(jsCoverage);
    },
    { auto: true },
  ],
});

export { expect } from "@playwright/test";
export type { Page } from "@playwright/test";
