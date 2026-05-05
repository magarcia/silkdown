import MCR from "monocart-coverage-reports";
import { COVERAGE_ENABLED, coverageOptions } from "./coverage.config";

export default async function globalTeardown(): Promise<void> {
  if (!COVERAGE_ENABLED) return;
  const mcr = MCR(coverageOptions);
  await mcr.generate();
}
