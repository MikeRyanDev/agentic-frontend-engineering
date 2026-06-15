import type { ProfilerOnRenderCallback } from "react";

export type RenderSample = {
  readonly actualDuration: number;
  readonly baseDuration: number;
  readonly commitTime: number;
  readonly id: string;
  readonly phase: "mount" | "nested-update" | "update";
  readonly startTime: number;
};

export type RenderBudget = {
  readonly maxActualDurationMs?: number;
  readonly maxBaseDurationMs?: number;
  readonly maxCommitCount?: number;
  readonly maxTotalActualDurationMs?: number;
};

export type RenderBudgetSummary = {
  readonly commitCount: number;
  readonly maxActualDurationMs: number;
  readonly maxBaseDurationMs: number;
  readonly totalActualDurationMs: number;
};

/**
 * Creates a React Profiler callback that stores render timing samples for later assertions.
 */
export function createProfilerRecorder(samples: RenderSample[]): ProfilerOnRenderCallback {
  /**
   * Records one React Profiler commit sample.
   */
  function recordRenderSample(id: string, phase: RenderSample["phase"], actualDuration: number, baseDuration: number, startTime: number, commitTime: number): void {
    samples.push({
      actualDuration,
      baseDuration,
      commitTime,
      id,
      phase,
      startTime
    });
  }

  return recordRenderSample;
}

/**
 * Summarizes React Profiler render samples into stable budget dimensions.
 */
export function summarizeRenderSamples(samples: readonly RenderSample[]): RenderBudgetSummary {
  return samples.reduce<RenderBudgetSummary>(addSampleToSummary, {
    commitCount: 0,
    maxActualDurationMs: 0,
    maxBaseDurationMs: 0,
    totalActualDurationMs: 0
  });
}

/**
 * Lists the render-budget failures present in a profiler summary.
 */
export function getRenderBudgetFailures(summary: RenderBudgetSummary, budget: RenderBudget): string[] {
  const failures: string[] = [];

  if (budget.maxCommitCount !== undefined && summary.commitCount > budget.maxCommitCount) {
    failures.push(`commit count ${summary.commitCount} exceeded ${budget.maxCommitCount}`);
  }

  if (
    budget.maxActualDurationMs !== undefined &&
    summary.maxActualDurationMs > budget.maxActualDurationMs
  ) {
    failures.push(
      `max actual duration ${formatMilliseconds(summary.maxActualDurationMs)} exceeded ${formatMilliseconds(
        budget.maxActualDurationMs
      )}`
    );
  }

  if (budget.maxBaseDurationMs !== undefined && summary.maxBaseDurationMs > budget.maxBaseDurationMs) {
    failures.push(
      `max base duration ${formatMilliseconds(summary.maxBaseDurationMs)} exceeded ${formatMilliseconds(
        budget.maxBaseDurationMs
      )}`
    );
  }

  if (
    budget.maxTotalActualDurationMs !== undefined &&
    summary.totalActualDurationMs > budget.maxTotalActualDurationMs
  ) {
    failures.push(
      `total actual duration ${formatMilliseconds(summary.totalActualDurationMs)} exceeded ${formatMilliseconds(
        budget.maxTotalActualDurationMs
      )}`
    );
  }

  return failures;
}

/**
 * Throws when React Profiler samples exceed the supplied render budget.
 */
export function assertRenderBudget(samples: readonly RenderSample[], budget: RenderBudget): void {
  const summary = summarizeRenderSamples(samples);
  const failures = getRenderBudgetFailures(summary, budget);

  if (failures.length > 0) {
    throw new Error(`Render budget exceeded: ${failures.join("; ")}`);
  }
}

/**
 * Formats a millisecond value for human-readable assertion failures.
 */
function formatMilliseconds(value: number): string {
  return `${value.toFixed(2)}ms`;
}

/**
 * Adds one React Profiler sample to a render-budget summary.
 */
function addSampleToSummary(summary: RenderBudgetSummary, sample: RenderSample): RenderBudgetSummary {
  return {
    commitCount: summary.commitCount + 1,
    maxActualDurationMs: Math.max(summary.maxActualDurationMs, sample.actualDuration),
    maxBaseDurationMs: Math.max(summary.maxBaseDurationMs, sample.baseDuration),
    totalActualDurationMs: summary.totalActualDurationMs + sample.actualDuration
  };
}
