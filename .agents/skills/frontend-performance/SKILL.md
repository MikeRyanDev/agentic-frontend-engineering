---
name: frontend-performance
description: Use when implementing, reviewing, or testing React SPA frontend work where runtime responsiveness, smooth interactions, render cost, animation smoothness, list scale, or browser main-thread health matters. Guides agents through measurement-first optimization, React Profiler and Playwright performance validation, and pragmatic budgets. Don't use for backend-only work, SSR-only optimization, static documentation-only changes, or network/SEO performance tasks with no runtime UI impact.
---

# Frontend Performance

## Procedures

**Step 1: Classify The Runtime Surface**
1. Identify every changed route, component, hook, state boundary, list, animation, drag operation, text input, filter, collaboration update, storage boundary, timer, network callback, and browser API.
2. Confirm whether the change can affect keystroke latency, click response, scroll smoothness, animation frames, React render count, commit duration, DOM size, layout work, hydration-free SPA startup, or main-thread blocking.
3. If the task is backend-only, SSR-only, static documentation-only, or has no runtime UI impact, stop using this skill.

**Step 2: Establish A Baseline**
1. Reproduce the user-visible workflow before optimizing it.
2. Add or update a focused failing test or measurement that captures the performance risk before changing implementation when the change is meant to improve performance.
3. Prefer React Profiler tests for component render cost and commit count.
4. Prefer Playwright browser tests for input responsiveness, animation smoothness, long tasks, long animation frames, and workflow-level regressions.
5. Read `references/react-runtime-performance-checklist.md` before optimizing state, memoization, lists, effects, layout, animation, or browser-work scheduling.

**Step 3: Optimize The Bottleneck**
1. Keep render logic pure and deterministic; move side effects to event handlers, effects, storage adapters, network adapters, or framework lifecycle boundaries.
2. Localize state to the smallest component tree that needs it, split high-frequency state from low-frequency state, and avoid broad context values that change on every interaction.
3. Stabilize expensive derived data with `useMemo` only after identifying repeated work or downstream memoized children that benefit from stable references.
4. Stabilize callbacks with `useCallback` only when referential stability prevents meaningful child re-renders, effect churn, or subscription churn.
5. Use `memo` for granular, frequently updated surfaces after verifying that unchanged props should skip re-rendering; do not use memoization to hide incorrect state or effect logic.
6. Use `useDeferredValue` or `startTransition` when expensive non-urgent updates should not block keystrokes, pointer input, selection, drag, or immediate visual feedback.
7. Virtualize or window large lists and tables before attempting micro-optimizations on every row.
8. Avoid layout thrashing by separating DOM writes from layout reads, and prefer CSS transforms and opacity for animation.
9. Split long synchronous work into smaller tasks or move it to a worker when it is not required for the next frame.

**Step 4: Add Performance Validation**
1. For React render budgets, add a Vitest test shaped like `assets/component-profiler-test.example.tsx`.
2. For browser interaction budgets, add a Playwright test shaped like `assets/playwright-interaction-budget.example.ts`.
3. Use budgets that are strict enough to catch regressions but loose enough for CI variability. Prefer commit counts, relative sample summaries, and long-task absence over tiny millisecond thresholds.
4. Keep performance tests tied to user-visible workflows. Avoid asserting private implementation details unless the helper is explicitly testing render-budget infrastructure.
5. Update existing Playwright performance specs when route behavior changes so they wait for the current visible surface, not a stale shell or obsolete selector.
6. Add comments or test names that identify the workflow and budget rationale.

**Step 5: Run Guardrails**
1. Run `python3 scripts/check-tooling.py --root ../../..` from this skill directory to verify expected performance-test tooling is present.
2. Run the focused performance test command when render budgets or performance helpers changed.
3. Run the relevant unit, integration, or Playwright tests for the changed workflow, and treat passing tests with unexpected network errors or stale selectors as weak evidence.
4. Run the repository lint and typecheck commands before handoff when TypeScript, hooks, shared test utilities, or component contracts changed.
5. Record any intentionally skipped performance validation with the reason and the remaining risk.

## Error Handling

* If profiling data is noisy, repeat the measurement, assert broader budgets, or assert structural signals such as commit count, long-task count, and DOM scale.
* If a performance optimization worsens readability or correctness, keep the straightforward implementation and document the measured tradeoff.
* If a browser metric is unsupported in the active browser, feature-detect it and skip only that assertion while preserving the rest of the workflow test.
* If `scripts/check-tooling.py` reports missing commands or dependencies, inspect the root `package.json`, frontend package, Vitest setup, and Playwright configuration before continuing.
