import { expect, test } from "vitest";

import {
  assertRenderBudget,
  getRenderBudgetFailures,
  summarizeRenderSamples,
  type RenderSample
} from "./performance.js";

const fastRenderSamples: RenderSample[] = [
  {
    actualDuration: 4,
    baseDuration: 10,
    commitTime: 14,
    id: "TodoList",
    phase: "mount",
    startTime: 10
  },
  {
    actualDuration: 2,
    baseDuration: 10,
    commitTime: 24,
    id: "TodoList",
    phase: "update",
    startTime: 22
  }
];

/**
 * Verifies that render samples are summarized across the budget dimensions agents use.
 */
function summarizesRenderSamples(): void {
  expect(summarizeRenderSamples(fastRenderSamples)).toEqual({
    commitCount: 2,
    maxActualDurationMs: 4,
    maxBaseDurationMs: 10,
    totalActualDurationMs: 6
  });
}

/**
 * Verifies that render-budget failures are reported with actionable text.
 */
function reportsRenderBudgetFailures(): void {
  expect(
    getRenderBudgetFailures(summarizeRenderSamples(fastRenderSamples), {
      maxActualDurationMs: 3,
      maxCommitCount: 1,
      maxTotalActualDurationMs: 5
    })
  ).toEqual([
    "commit count 2 exceeded 1",
    "max actual duration 4.00ms exceeded 3.00ms",
    "total actual duration 6.00ms exceeded 5.00ms"
  ]);
}

/**
 * Runs the render budget assertion against samples inside the supplied budget.
 */
function assertFastRenderSamplesStayWithinBudget(): void {
  assertRenderBudget(fastRenderSamples, {
    maxActualDurationMs: 5,
    maxCommitCount: 2,
    maxTotalActualDurationMs: 8
  });
}

/**
 * Verifies that the assertion helper accepts samples inside the supplied render budget.
 */
function acceptsSamplesWithinBudget(): void {
  expect(assertFastRenderSamplesStayWithinBudget).not.toThrow();
}

/**
 * Verifies that the Vitest matcher accepts samples inside the supplied render budget.
 */
function matchesSamplesWithinBudget(): void {
  expect(fastRenderSamples).toStayWithinRenderBudget({
    maxActualDurationMs: 5,
    maxCommitCount: 2,
    maxTotalActualDurationMs: 8
  });
}

test("summarizes render samples", summarizesRenderSamples);

test("reports render-budget failures", reportsRenderBudgetFailures);

test("accepts samples within budget", acceptsSamplesWithinBudget);

test("matches samples within budget", matchesSamplesWithinBudget);
