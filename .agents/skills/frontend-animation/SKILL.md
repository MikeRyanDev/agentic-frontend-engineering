---
name: frontend-animation
description: Use when implementing or reviewing purposeful animation in React apps, including Motion for React, CSS transitions, reduced-motion behavior, layout and presence animations, interaction feedback, and animation performance validation. Don't use for backend-only work, static copy changes, decorative motion with no product UX purpose, or projects governed by a complete motion design system.
---

# Frontend Animation

## Procedures

**Step 1: Classify The Motion Purpose**
1. Identify every changed transition, entrance, exit, layout change, hover, press, drag, reorder, loading state, validation state, route transition, toast, modal, menu, and list update.
2. Name the product UX job for each animation: feedback, continuity, orientation, state-change comprehension, spatial relationship, or temporary attention.
3. Remove animation that exists only for delight, decoration, brand flair, or visual busyness unless the user explicitly requested that product tone.
4. Coordinate with `frontend-design` when motion affects hierarchy, rhythm, perceived density, visual polish, or screenshot-worthy UI.
5. Coordinate with `frontend-accessibility` when motion affects focus, keyboard behavior, vestibular comfort, screen-reader timing, reduced-motion behavior, or controls that pause moving content.
6. Coordinate with `frontend-performance` when motion affects scroll, drag, typing, list scale, long tasks, layout work, or animation frame smoothness.
7. Read `references/motion-ux-principles.md` before selecting patterns, timing, easing, or a Motion for React API.

**Step 2: Choose The Smallest Suitable Implementation**
1. Use CSS transitions for small local state changes such as color, opacity, focus ring, border color, background tint, icon rotation, and tiny hover or press feedback.
2. Use Motion for React when React state controls mount/unmount presence, list insertion/removal, reordering, layout transitions, shared element continuity, gestures, or coordinated variants.
3. Verify `motion` is installed in the owning package before using it; in this pnpm workspace, install it with `pnpm --filter @afe/frontend add motion` when absent.
4. Import current Motion React APIs from `"motion/react"` and use `"motion/react-m"` only when adding `LazyMotion` for bundle-size control.
5. Keep animation ownership with the route, component, hook, or adapter that owns the state change. Do not move animation helpers into shared code until at least two consumers need the same contract.
6. Keep `apps/frontend/src/App.tsx` thin. Add app-level `MotionConfig` there only when the whole app needs a shared reduced-motion or transition policy.

**Step 3: Apply Tasteful Motion Rules**
1. Prefer brief, quiet transitions that clarify what changed; most app UI state changes should finish in roughly 120-240 ms.
2. Use slightly longer durations only for larger surfaces such as drawers, modals, route-level continuity, or complex layout changes, and keep them short enough that the user never waits on motion.
3. Prefer easing or spring motion over linear movement for visible translation, scale, and layout changes.
4. Keep movement distances small. Use 2-8 px offsets for microinteractions and avoid large sweeps unless the element is literally entering from or exiting to a nearby spatial origin.
5. Animate `transform` and `opacity` by default. Avoid animating `width`, `height`, `top`, `left`, margins, padding, box-shadow, filter, or layout-heavy properties unless measured and justified.
6. Avoid page-wide entrance animations, repeated pulsing, parallax, auto-playing background motion, infinite loops near reading tasks, and staggered delays that make users wait for content.
7. Pair animation with real state. Do not animate fake progress, fake collaboration activity, or arbitrary loading delays.
8. Make exits faster and quieter than entrances unless the exit communicates destructive or consequential state.
9. Preserve direct manipulation. Hover, press, drag, and reorder feedback should track user input immediately rather than waiting for choreographed delays.

**Step 4: Implement Motion For React Carefully**
1. Use `motion.*` components for declarative state-driven animation near the component that owns the rendered element.
2. Use `AnimatePresence` for exit animations, and ensure its direct children have stable, meaningful keys.
3. Use `layout` for state-driven layout changes instead of manually measuring DOM boxes when Motion can preserve continuity.
4. Use `LayoutGroup` or `layoutId` only when multiple elements must coordinate shared layout or selection indicators.
5. Use variants when several child elements share the same state machine; avoid variants for one-off animations that stay clearer inline.
6. Use `useAnimate` for imperative sequences that are tightly scoped to one component and cannot be expressed cleanly through render state.
7. Use `LazyMotion`, `m`, `domAnimation`, or `domMax` when Motion usage becomes broad enough that initial bundle size matters. Use `domAnimation` unless layout animation, pan, or drag requires `domMax`.
8. Keep Motion props deterministic and derived from canonical React state. Avoid timers or effects that mirror animated state unless the animation truly needs an external clock.

**Step 5: Respect Reduced Motion**
1. Add or preserve a reduced-motion path for every meaningful animation.
2. Use `MotionConfig reducedMotion="user"` at an appropriate provider boundary when Motion is broadly used.
3. Use `useReducedMotion` when a component needs a bespoke fallback, such as replacing x/y movement with opacity or disabling parallax-like behavior.
4. Use CSS `@media (prefers-reduced-motion: reduce)` for CSS transitions, keyframes, scroll behavior, and non-Motion animated assets.
5. Disable auto-playing decorative motion, parallax, and infinite animation for reduced-motion users unless the animation is essential to the task.
6. Preserve useful state communication in the fallback. Reduced motion should replace or simplify movement, not remove essential feedback.

**Step 6: Validate The Implementation**
1. Add or update focused Vitest tests for pure timing tokens, animation-state selectors, reduced-motion branches, or component behavior that can be asserted without real layout.
2. Add or update Playwright coverage when the animation affects visible workflows such as creation, editing, completion, filtering, collaboration, modals, drawers, menus, reordering, or route changes.
3. Run `python3 scripts/audit-motion-css.py --css [css-file]` from this skill directory after CSS transition or keyframe changes.
4. Run the focused unit, integration, or Playwright command for the changed workflow.
5. Run `pnpm --filter @afe/frontend typecheck` when TypeScript, imports, component contracts, or Motion APIs changed.
6. Inspect the changed UI in a browser at mobile and desktop widths. Verify no motion blocks input, hides content, causes overlap, jitters, flashes, shifts focus unexpectedly, or keeps moving near reading tasks.
7. Test the reduced-motion path in the browser or with Playwright media emulation before handoff.

## Error Handling

* If the animation has no named UX job, remove it or replace it with static state styling.
* If a CSS transition uses `transition: all`, replace it with explicit properties.
* If a transition animates layout or paint-heavy properties, prefer `transform`, `opacity`, Motion `layout`, or a static state change.
* If Motion exit animations fail, verify that `AnimatePresence` wraps the conditional child at the removal boundary and that the direct child key changes only when the rendered identity changes.
* If layout animation looks distorted, move padding or shadows to an inner child, constrain the animated axis, or simplify to opacity.
* If reduced-motion behavior removes essential comprehension, replace movement with opacity, instant state, text, icon, or structural feedback.
* If browser screenshots show the animation drawing attention away from the primary task, shorten it, reduce distance, remove looping, or eliminate the animation.
