---
name: frontend-accessibility
description: Use when performing frontend implementation, UI review, or browser-facing testing in React apps to enforce accessibility practices, WCAG 2.2 AA guardrails, keyboard behavior, semantic HTML, focus management, labels, and automated a11y validation. Don't use for backend-only, data-model-only, infrastructure-only, or non-UI documentation work.
---

# Frontend Accessibility

## Procedures

**Step 1: Classify The UI Surface**
1. Identify every changed user-facing component, route, interaction, form, dialog, popover, status message, list, table, and media element.
2. Confirm whether the change affects keyboard order, focus movement, accessible names, validation errors, announcements, color contrast, target size, or dynamic content.
3. If the task is backend-only, data-model-only, infrastructure-only, or non-UI documentation work, stop using this skill.

**Step 2: Apply React Accessibility Rules**
1. Prefer native HTML semantics before ARIA. Use buttons for actions, anchors for navigation, labels for form controls, headings for document structure, lists for grouped items, and landmarks for page regions.
2. Add ARIA only when native HTML cannot express the state or relationship. Ensure each ARIA role includes the keyboard behavior, focus behavior, accessible name, and state updates promised by that role.
3. Generate reusable React IDs with `useId` when connecting `htmlFor`, `aria-labelledby`, `aria-describedby`, or error text across component instances.
4. Preserve visible focus indicators. Do not remove outlines unless an equally visible replacement is present.
5. Manage focus after DOM changes. Move focus into dialogs, restore focus to the opener on close, and move focus to a useful target after deletion, route changes, access loss, logout, or validation failures.
6. Announce asynchronous or dynamic results with an appropriate status, alert, or live region only when visual users receive equivalent feedback.
7. Read `references/react-a11y-checklist.md` when adding forms, composite widgets, dialogs, drag-and-drop, custom controls, or real-time collaboration UI.

**Step 3: Add Focused Tests**
1. Add or update Testing Library tests that query by role and accessible name for the changed behavior.
2. Add `user-event` keyboard coverage for creation, editing, deletion, completion, filtering, dialog handling, and menu-like interactions.
3. Add or update Vitest axe coverage for component-level rendered DOM when the component or route can render in jsdom.
4. Add or update Playwright axe coverage for full browser workflows, especially route-level pages, focus transitions, and collaborative note-taking or TODO flows.
5. Keep E2E accessibility specs aligned with the current app surface. If a route now redirects, mock only the expected endpoints or start the required API so the axe run does not pass while hiding proxy or network failures.

**Step 4: Run Automated Guardrails**
1. Run `python3 scripts/check-tooling.py --root ../../..` from this skill directory to verify expected repository tooling is present.
2. Run the repository lint command after JSX changes.
3. Run the focused frontend tests for the changed files.
4. Run the a11y-specific test command when accessibility behavior, forms, focus, routing, or browser workflows changed.
5. Run the full typecheck before handoff when TypeScript, test setup, or shared component contracts changed.
6. Run the browser a11y command when route behavior, auth gates, or app shell markup changed, and confirm the test asserts the current visible route.

## Error Handling

* If semantic HTML conflicts with a visual design, preserve semantic HTML and solve the visual issue with CSS first.
* If a custom widget is unavoidable, match the WAI-ARIA Authoring Practices pattern for role, state, keyboard support, and focus movement.
* If a dialog uses a non-native wrapper with keyboard handlers, consider replacing it with native `<dialog>` or a tested reusable helper before suppressing lint.
* If automated axe checks pass but the interaction uses custom keyboard behavior or focus management, perform manual keyboard verification before handoff.
* If `scripts/check-tooling.py` reports missing commands or dependencies, inspect the root `package.json`, frontend package, test setup, and Playwright configuration before continuing.
