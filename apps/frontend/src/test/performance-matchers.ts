import { expect } from "vitest";

import {
  getRenderBudgetFailures,
  summarizeRenderSamples,
  type RenderBudget,
  type RenderSample
} from "./performance.js";

declare module "vitest" {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  interface Matchers<T = any> {
    toStayWithinRenderBudget(budget: RenderBudget): T;
  }
}

/**
 * Formats a render-budget matcher message for Vitest output.
 */
function formatRenderBudgetMessage(
  samples: readonly RenderSample[],
  budget: RenderBudget,
  failures: readonly string[]
): string {
  const summary = summarizeRenderSamples(samples);
  const details = [
    `commits=${summary.commitCount}`,
    `maxActual=${summary.maxActualDurationMs.toFixed(2)}ms`,
    `maxBase=${summary.maxBaseDurationMs.toFixed(2)}ms`,
    `totalActual=${summary.totalActualDurationMs.toFixed(2)}ms`
  ].join(", ");

  if (failures.length === 0) {
    return `Expected render samples not to stay within budget ${JSON.stringify(budget)}; observed ${details}`;
  }

  return `Expected render samples to stay within budget ${JSON.stringify(budget)}; observed ${details}; failures: ${failures.join(
    "; "
  )}`;
}

/**
 * Creates the lazy Vitest failure message for a render-budget assertion.
 */
function createRenderBudgetMessage(
  samples: readonly RenderSample[],
  budget: RenderBudget,
  failures: readonly string[]
): () => string {
  /**
   * Formats the render-budget assertion message when Vitest requests it.
   */
  function renderBudgetMessage(): string {
    return formatRenderBudgetMessage(samples, budget, failures);
  }

  return renderBudgetMessage;
}

expect.extend({
  /**
   * Checks whether React Profiler samples satisfy a render budget.
   */
  toStayWithinRenderBudget(samples: readonly RenderSample[], budget: RenderBudget) {
    const summary = summarizeRenderSamples(samples);
    const failures = getRenderBudgetFailures(summary, budget);

    return {
      actual: summary,
      expected: budget,
      message: createRenderBudgetMessage(samples, budget, failures),
      pass: failures.length === 0
    };
  }
});
