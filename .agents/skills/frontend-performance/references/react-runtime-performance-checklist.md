# React SPA Runtime Performance Checklist

Use this checklist for captive-audience SPAs where smooth runtime behavior matters more than SSR, SEO, or first-load marketing metrics.

## Measurement

- Start from the exact workflow: typing, creating, editing, filtering, completing, dragging, selecting, scrolling, collaborating, or navigating.
- Capture the budget before optimizing when the task is performance-driven.
- Use React Profiler for render cost, commit count, and whether memoization lowers update cost.
- Use browser-level tests for long tasks, long animation frames, pointer/keyboard latency, scroll, animation, and real workflow behavior.
- Treat Lighthouse and bundle size as secondary signals unless the problem is startup or script evaluation.

## React State And Rendering

- Keep render functions pure so React can interrupt, replay, and compare work safely.
- Keep transient input state close to the field, row, or interaction surface that owns it.
- Split context by update frequency; avoid one provider value that changes for unrelated consumers.
- Derive data during render when it is cheap and deterministic. Memoize only expensive derived data or stable references needed by memoized children.
- Prefer reducers for complex state transitions that would otherwise scatter expensive recalculation across handlers and effects.
- Avoid effects that mirror props or derived state. Extra effect-driven state updates add avoidable render passes.
- Use stable keys that preserve state only where state should survive reordering or filtering.

## Interaction Smoothness

- Keep event handlers focused on the visual update required for the next frame.
- Defer non-critical work such as analytics, persistence, remote sync, spellcheck, heavy filtering, and secondary panels.
- Use transitions or deferred values for expensive non-urgent UI updates that should not block input.
- Break long synchronous work into chunks, schedule it after the next paint, or move it to a Web Worker.
- Keep drag, resize, pointermove, and scroll handlers allocation-light and throttled to frame cadence.

## DOM, Layout, And Animation

- Window or virtualize large lists and tables before rendering hundreds of interactive rows.
- Keep DOM depth and breadth proportional to what the user can inspect or interact with.
- Avoid forced synchronous layout by separating style writes from layout reads.
- Animate transform and opacity where possible.
- Use `content-visibility` for expensive off-screen sections when browser support and accessibility behavior are acceptable.

## Testing Strategy

- Add Vitest React Profiler tests for render budgets near changed components.
- Add Playwright tests for browser workflows that need real layout, events, animation, or Performance APIs.
- Prefer budgets for commit count, max actual render duration, total render duration, long-task count, and long-animation-frame count.
- Avoid brittle thresholds for single local timings unless the budget has a clear margin and the test runs in a controlled environment.
- Feature-detect experimental browser APIs such as Long Animation Frames and preserve the rest of the test when unavailable.

## Source Notes

- React `<Profiler>` programmatically measures render performance and reports actual duration, base duration, and commit timing.
- React `memo`, `useMemo`, and `useCallback` are performance optimizations, not correctness tools.
- React `useDeferredValue` can keep urgent input responsive while slow UI catches up, but it does not eliminate underlying work.
- INP guidance breaks interaction latency into input delay, processing duration, and presentation delay; runtime SPA work mostly maps to these phases.
- Long tasks are main-thread tasks of 50 ms or more and can delay input, event handling, animation, and scrolling.
