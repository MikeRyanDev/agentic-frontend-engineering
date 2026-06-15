---
name: frontend-design
description: Use when implementing or reviewing frontend UI design for React apps that need light-theme visual hierarchy, restrained palette use, responsive layouts, icon-forward controls, contrast-aware color, browser screenshot validation, and PR screenshot evidence. Don't use for backend-only work, non-UI state changes, copy-only docs, or tasks governed entirely by an existing design system without visual changes.
---

# Frontend Design

## Procedures

**Step 1: Classify The Visual Surface**
1. Identify every changed route, component, layout region, toolbar, navigation item, form, empty state, modal, menu, list, table, chart, icon button, CTA, status message, and responsive breakpoint.
2. Confirm whether the change affects first impression, hierarchy, information density, color usage, spacing, typography, affordance clarity, touch ergonomics, or screenshot-worthy UI.
3. If the task is backend-only, non-UI state changes, copy-only docs, or a design-system implementation with no visual decisions left to make, stop using this skill.
4. Coordinate with `frontend-accessibility` when color contrast, keyboard behavior, labels, focus, target size, forms, or custom controls are part of the change.

**Step 2: Establish The Design Intent**
1. Name the primary user task for the screen or component in one sentence.
2. Rank the next two supporting actions or pieces of information.
3. Remove visual elements that do not support that task ranking, state communication, scanability, or interaction clarity.
4. For app interfaces, prefer the smallest amount of visible copy that lets the user act. Remove product-eyebrow text, marketing headings, redundant user/status prose, and explanatory paragraphs when labels, control state, or progressive disclosure already communicate the same thing.
5. Read `references/design-system-rules.md` before selecting palette roles, adding backgrounds, creating new cards, relying on icons, or changing responsive layouts.

**Step 3: Apply The Light Visual System**
1. For this repository's default light UI, use white and subtle blue-gray neutral surfaces as the foundation unless an existing design system or task explicitly requires another theme.
2. Use `#023047` for primary text on light surfaces, muted blue-gray text for secondary content only after contrast is checked, and pure black only when it is part of the existing token system or intentionally needed.
3. Use the palette `#8ecae6`, `#219ebc`, `#023047`, `#ffb703`, and `#fb8500` sparingly as role colors, not broad page fills.
4. Within this skill palette, use `#fb8500` or `#ffb703` for high-emphasis CTAs only with a passing foreground pair such as `#023047`, and keep CTA semantics aligned with existing app tokens.
5. Avoid white normal text on `#8ecae6`, `#219ebc`, `#ffb703`, and `#fb8500`; allow it only when the actual text size, UI state, and `scripts/check-contrast.py` result pass.
6. Use `#219ebc` for focused, selected, or active accents when the surrounding UI remains calm; avoid making large regions saturated blue.
7. Use `#8ecae6` only for subtle tints, dividers, quiet badges, or background washes paired with dark text.
8. Keep layout flat and minimal. Add cards, bordered boxes, tinted regions, or shadows only when they clarify grouping, hierarchy, containment, or interaction state.
9. Use a 2px border radius for app UI controls, panels, inputs, list rows, menus, badges, and empty states unless an existing design token or native platform shape explicitly overrides it.
10. Avoid shadows in app UI by default. Do not use text shadows, and add box shadows only for overlays that need elevation, such as menus, popovers, and dialogs.
11. When using native `<dialog>`, reset browser default margins, borders, backdrop, and sizing so the modal still matches the repository's flat app UI system.

**Step 4: Build Hierarchy And Controls**
1. Make the primary task visibly dominant through placement, scale, spacing, and one accent color, not through multiple competing backgrounds.
2. Use a small, consistent type scale that fits the component density; avoid hero-scale text inside app panels, cards, dialogs, sidebars, and tool surfaces.
3. Use regular or medium font weights for most app text. Reserve bold weight for the current primary heading, selected item, or genuinely high-priority state.
4. Prefer compact labels and recognizable icons for tools, tabs, menus, toggles, filters, and repeated actions.
5. Keep persistent text labels for navigation, destructive actions, ambiguous icon buttons, and actions that must work on touch devices without hover.
6. Give every icon-only control an accessible name, then use tooltips only as reinforcement; do not make hover text the only explanation of an action.
7. Use spacing, alignment, proximity, and consistent control size before adding extra boxes, backgrounds, borders, or decorative dividers.
8. Preserve clear affordances for clickable controls, inputs, tabs, toggles, and selected states even when the UI is visually flat.

**Step 5: Validate Color And Accessibility**
1. Run `python3 scripts/check-contrast.py --palette-audit` from this skill directory to review the expected safe and unsafe palette pairings.
2. Run `python3 scripts/check-contrast.py --foreground [hex] --background [hex]` for every new text-on-color, icon-on-color, border-on-surface, focus-ring, and CTA pairing not already covered by existing tokens.
3. Require at least 4.5:1 contrast for normal text, 3:1 for large text, and 3:1 for meaningful non-text UI cues such as focus rings, input borders, selected states, icons, and chart marks.
4. Pair color with text, icon shape, underline, position, or structural state whenever color communicates status, selection, validation, priority, or action type.

**Step 6: Validate Responsive Rendering**
1. Implement mobile and desktop layouts together; do not treat desktop as the only finished state.
2. Check at least one narrow mobile viewport, one tablet or medium viewport when the layout has intermediate behavior, and one desktop viewport.
3. Verify that labels fit, icon buttons remain tappable, primary actions remain reachable, content order still matches task priority, and no text or controls overlap.
4. Use stable dimensions, wrapping, grid constraints, and overflow behavior so dynamic labels, loading states, and validation messages cannot break the layout.
5. Run `python3 scripts/check-visual-minimalism.py --css [css-file]` after CSS changes and either fix reported failures or document why an exception is necessary.

**Step 7: Capture Browser Evidence**
1. Open every changed page or component state in a real browser. Use Chrome when it is available or product-relevant; otherwise use the project's Playwright Chromium browser and record the fallback.
2. Capture screenshots for desktop and mobile viewports after implementation.
3. Inspect screenshots before handoff for hierarchy, alignment, contrast, color restraint, text fit, responsive behavior, empty/loading/error states, and accidental visual clutter.
4. As this repository's review practice, include screenshots or visual-test links for user-visible frontend PRs when a runnable state exists before requesting review.
5. If the repository has Storybook, Chromatic, Playwright screenshot assertions, or visual regression tooling, use that tooling for stable repeatable states in addition to manual screenshot inspection.
6. If route behavior changed, ensure screenshot or E2E evidence targets the new visible route state rather than a stale shell or loading fallback.

## Error Handling

* If the requested design conflicts with contrast or affordance requirements, preserve usability and document the smallest visual adjustment that keeps the intent.
* If the palette does not provide a passing pair for a needed semantic state, use a neutral surface with palette-colored accent marks instead of inventing broad new colors.
* If screenshots reveal cramped mobile layout, overlapping content, unclear hierarchy, or excessive boxes, revise the layout before handoff.
* If the UI reads like a marketing page, remove decorative copy, eyebrow labels, oversized headings, shadows, and framed sections until the screen reads as an app workspace.
* If border radius varies across app elements, standardize to 2px before handoff unless the project has an explicit token that says otherwise.
* If every region has a border or background, remove surfaces until only true controls, active states, inputs, and necessary containment remain framed.
* If Chrome cannot be opened locally, use Playwright Chromium screenshots and state that Chrome-specific validation was unavailable.
* If a frontend PR cannot include screenshots because no runnable UI state exists, include the reason, the attempted command, and the remaining visual validation risk in the PR body.
