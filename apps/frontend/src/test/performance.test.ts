import { expect, test } from "vitest";

import { getRenderBudgetFailures, summarizeRenderSamples, type RenderSample } from "./performance.js";

/**
 * Creates a profiler render sample for helper tests.
 */
function createRenderSample(actualDuration: number): RenderSample {
  return {
    actualDuration,
    baseDuration: actualDuration + 1,
    commitTime: actualDuration + 2,
    id: "sample",
    phase: "mount",
    startTime: actualDuration - 1
  };
}

test("summarizes profiler render samples", () => {
  const summary = summarizeRenderSamples([createRenderSample(3), createRenderSample(5)]);

  expect(summary).toEqual({
    commitCount: 2,
    maxActualDurationMs: 5,
    maxBaseDurationMs: 6,
    totalActualDurationMs: 8
  });
});

test("reports render-budget failures", () => {
  const failures = getRenderBudgetFailures(
    {
      commitCount: 3,
      maxActualDurationMs: 10,
      maxBaseDurationMs: 12,
      totalActualDurationMs: 22
    },
    {
      maxCommitCount: 2,
      maxTotalActualDurationMs: 20
    }
  );

  expect(failures).toEqual(["commit count 3 exceeded 2", "total actual duration 22.00ms exceeded 20.00ms"]);
});
