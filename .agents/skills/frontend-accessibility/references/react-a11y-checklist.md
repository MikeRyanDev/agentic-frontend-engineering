# React Accessibility Checklist

## Baseline

- Target WCAG 2.2 AA unless a task names a stricter standard.
- Prefer native HTML and browser behavior before custom controls.
- Keep source order, heading order, visual order, and keyboard order coherent.
- Preserve visible focus and ensure focused elements are not hidden behind sticky content.
- Keep pointer targets at least 24 by 24 CSS pixels unless a WCAG 2.2 exception applies.

## Forms

- Connect every form control to a visible label with `htmlFor` or a wrapping label.
- Use `useId` for reusable field IDs.
- Use `aria-describedby` for help text, constraints, and validation text that supplements the label.
- Use `aria-invalid` only when the current value is invalid.
- Move focus to the first invalid field or an error summary after failed submission.
- Keep placeholders as examples or hints, not as the only label.

## Dynamic UI

- Move focus into modal dialogs and restore focus to the opener after close.
- Keep background content inert or otherwise unavailable while a modal dialog is open.
- Support Escape close for dismissible dialogs and keep focus contained with Tab and Shift+Tab until the dialog closes.
- After access loss, logout, route recovery, or destructive removal, move focus to the destination page or status message that explains what happened.
- Announce save states, network errors, collaboration changes, and empty results when visual users receive equivalent status feedback.
- Avoid noisy live regions for high-frequency collaboration updates.
- After deleting an item, move focus to the next logical item or the control that creates a replacement.

## Custom Controls

- Avoid `div` or `span` controls when a native button, input, select, summary/details, or anchor fits.
- If ARIA roles are required, implement the full keyboard model for the role.
- Ensure every interactive control has an accessible name.
- Keep disabled, selected, expanded, checked, pressed, and busy states synchronized visually and programmatically.

## Tests

- Prefer Testing Library role/name queries for interactive UI.
- Cover keyboard-only use with `user-event.keyboard` or `userEvent.tab`.
- Cover modal open, close, Escape, focus wrapping, and focus restoration when adding sheets, dialogs, or confirmation flows.
- Run component axe checks for reusable UI and route shells.
- Run Playwright axe checks for browser-only behavior, route transitions, focus traps, and workflows, and ensure mocked network responses represent the expected route state.
- Treat automated checks as necessary but incomplete; verify keyboard behavior manually for custom interactions.
