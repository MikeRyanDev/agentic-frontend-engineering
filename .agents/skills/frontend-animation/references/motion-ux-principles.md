# React Motion UX Principles

Use this reference when choosing whether to animate, which implementation to use, and how to tune the result.

## Source-Backed Principles

- Nielsen Norman Group frames useful animation as restrained communication, especially subtle feedback for microinteractions rather than entertainment.
- Nielsen Norman Group also recommends judging animation by goal, frequency, and mechanics because motion strongly attracts attention.
- Material motion guidance emphasizes natural easing and duration so transitions do not feel stiff or mechanical.
- Web.dev recommends animating `transform` and `opacity` where possible and avoiding properties that trigger layout or paint.
- W3C WCAG technique C39 describes using `prefers-reduced-motion` so users can prevent motion that can distract or cause nausea.
- Motion for React supports React 18.2 and newer, works with Vite without special configuration, installs as the `motion` package, and imports React APIs from `"motion/react"`.
- Motion for React provides `AnimatePresence` for exit animation, `layout` for layout changes, `MotionConfig reducedMotion="user"` and `useReducedMotion` for accessibility, and `LazyMotion` with `m` for reducing bundle size.

## Animation Taste

- Motion must make the interface easier to understand, not merely more animated.
- Use animation to answer "what changed?", "where did it go?", "can this be interacted with?", or "did my action work?"
- Keep animation close to the changed element. Local cause-and-effect feels more useful than page-wide choreography.
- Favor calm opacity, small translation, small scale, and layout continuity over spins, bounces, elastic overshoot, shake, parallax, and loops.
- Keep content immediately scannable. Avoid staggered entrances for lists, tables, notes, TODO rows, and dashboard data unless the stagger is nearly imperceptible and does not delay reading.
- Avoid animating text while the user is reading or typing. If text must change, use an instant update or a brief opacity crossfade.
- Avoid hover-only motion for essential affordance. Hover animation should reinforce a control that is already recognizable.
- Avoid celebratory animation in productivity flows unless the product context explicitly benefits from reward feedback.

## Timing And Easing Defaults

- Microinteraction feedback: 90-140 ms.
- Focus, hover, selection, and active state transitions: 120-180 ms.
- Small element entrance or exit: 140-220 ms.
- Modals, drawers, popovers, and route-level continuity: 180-280 ms.
- Reorder and layout continuity: use Motion layout with a restrained spring or 160-260 ms duration.
- Exit motion should usually be equal to or faster than entrance motion.
- Use ease-out for entrances, ease-in for exits, ease-in-out for symmetric state changes, and springs for direct manipulation or layout continuity.
- Use zero delay by default. Add delay only to clarify sequence, and keep cumulative delays below the point where users wait for content.

## CSS Transition Defaults

```css
.todo-row {
  transition:
    background-color 140ms ease,
    border-color 140ms ease,
    opacity 160ms ease,
    transform 160ms ease;
}

@media (prefers-reduced-motion: reduce) {
  .todo-row {
    transition-duration: 1ms;
    transform: none;
  }
}
```

## Motion For React Patterns

Use a simple mount animation only when appearing content needs orientation:

```tsx
import { motion } from "motion/react";

export function TodoPanel() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
    />
  );
}
```

Use reduced motion for large transforms:

```tsx
import { motion, useReducedMotion } from "motion/react";

export function Sidebar({ isOpen }: { isOpen: boolean }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.aside
      animate={shouldReduceMotion ? { opacity: isOpen ? 1 : 0 } : { x: isOpen ? 0 : "-100%" }}
      transition={{ duration: 0.2, ease: "easeOut" }}
    />
  );
}
```

Use `AnimatePresence` at the conditional boundary:

```tsx
import { AnimatePresence, motion } from "motion/react";

export function CompletionToast({ message }: { message: string | null }) {
  return (
    <AnimatePresence>
      {message ? (
        <motion.output
          key={message}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
        >
          {message}
        </motion.output>
      ) : null}
    </AnimatePresence>
  );
}
```

Use `layout` for list and panel continuity:

```tsx
import { motion } from "motion/react";

export function TodoRow({ title }: { title: string }) {
  return (
    <motion.li layout transition={{ duration: 0.18, ease: "easeOut" }}>
      {title}
    </motion.li>
  );
}
```

## Validation Checklist

- The animation has a named UX job.
- The animation is brief enough that the user never waits on it.
- The animated property is `transform`, `opacity`, Motion `layout`, or otherwise justified by measurement.
- Reduced-motion behavior is implemented for Motion and CSS paths.
- Keyboard focus does not move unexpectedly during entrance, exit, or layout animation.
- The animation does not hide content, overlap controls, block clicks, or move target locations after the pointer is already committed.
- Browser validation covers at least one mobile and one desktop viewport.

## Research Sources

- Motion installation: https://motion.dev/docs/react-installation
- Motion bundle-size guidance: https://motion.dev/docs/react-reduce-bundle-size
- Motion accessibility: https://motion.dev/docs/react-accessibility
- Motion layout animation: https://motion.dev/docs/react-layout-animations
- Motion AnimatePresence: https://motion.dev/docs/react-animate-presence
- Motion transitions: https://motion.dev/docs/react-transitions
- Web.dev animation performance: https://web.dev/articles/animations-guide
- Nielsen Norman Group animation purpose: https://www.nngroup.com/articles/animation-purpose-ux/
- Nielsen Norman Group animation duration: https://www.nngroup.com/articles/animation-duration/
- Material Design easing and duration: https://m3.material.io/styles/motion/easing-and-duration
- W3C WCAG C39 reduced motion: https://www.w3.org/WAI/WCAG22/Techniques/css/C39
