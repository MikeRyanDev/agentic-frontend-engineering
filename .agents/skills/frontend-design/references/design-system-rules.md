# Frontend Design Rules

Use this reference when applying visual design decisions for frontend implementation work.

## Evidence Basis

- Material Design 3, Carbon, Fluent 2, Windows, USWDS, and Primer support role-based color systems, neutral surface tokens, and accessible foreground/background pairings.
- This repository uses a local light-theme policy based on white, subtle blue-gray neutrals, and the palette below.
- Nielsen Norman Group guidance supports hierarchy through scale, spacing, contrast, grouping, and grid; it also warns that overly flat UI can hide affordances.
- WCAG 2.2 requires color not to be the only means of conveying information, 4.5:1 contrast for normal text, and 3:1 contrast for meaningful non-text UI.
- MDN and W3C mobile guidance support validating responsive behavior across screen sizes, touch constraints, and input modalities.
- Playwright, Storybook, and browser developer tools support screenshots or visual regression evidence for user-visible UI changes.

## Palette Roles

| Token | Hex | Use |
| --- | --- | --- |
| Sky tint | `#8ecae6` | Quiet tints, subtle panels, chart fills, inactive badges, soft separators. |
| Action blue | `#219ebc` | Focus rings, active marks, selected accents, secondary action emphasis. |
| Ink | `#023047` | Primary text, dark icons, high-contrast strokes, dark CTA backgrounds when needed. |
| Gold | `#ffb703` | Positive emphasis, highlight marks, attention accents, CTA background with dark text. |
| Orange | `#fb8500` | Main CTA background, high-emphasis action color, sparse attention accents with dark text. |

## Surface Rules

1. Use white as the main page surface for this repository's default light UI.
2. Use barely blue-gray surfaces only for app chrome, grouped regions, and inactive backgrounds that need visible separation, such as `#f8fbfc`, `#f2f7f9`, or `#eaf3f7`.
3. Use tinted surfaces only when they communicate grouping, state, or hierarchy that spacing alone cannot solve.
4. Avoid saturated full-width backgrounds unless the product already has that visual language.
5. Avoid putting cards inside cards.
6. Prefer flat layout with strong spacing and alignment before adding shadows, borders, or dividers.
7. Do not make every section a card. In app workspaces, many areas should be plain layout regions with no border, no fill, and no shadow.
8. Use 2px border radius for app UI surfaces, inputs, buttons, badges, and rows. Avoid fully rounded pills unless the project has a specific token or native control pattern requiring them.
9. Use borders sparingly. Prefer borders for inputs, focusable controls, selected navigation, tables, or containment that cannot be communicated through alignment and spacing.
10. Use box shadows only for overlays that float over other content. Do not use text shadows in app UI.
11. Reset native `<dialog>` defaults before styling modal overlays. Browser default width, margins, borders, and backdrop can break the flat app layout even when the interaction is semantically correct.

## Contrast Rules

1. Use `#023047` on `#8ecae6`, `#ffb703`, and `#fb8500`.
2. Avoid white normal text on `#8ecae6`, `#219ebc`, `#ffb703`, or `#fb8500`; these pairings fail normal-text contrast in the local contrast audit.
3. Use white text on `#023047` when a dark CTA or header treatment is necessary.
4. Check `#219ebc` pairings carefully; it works well as an accent mark but is borderline for text backgrounds.
5. Treat borders, focus rings, selected states, and icon-only state marks as meaningful non-text UI that must reach at least 3:1 contrast against adjacent colors.

## Hierarchy Rules

1. Identify the primary task before choosing layout or styling.
2. Make one thing dominant; do not make every section a card with equal visual weight.
3. Use spacing and grouping to show relationships.
4. Use one accent at a time for the current primary action or state.
5. Keep secondary actions quiet, but still visible and accessible.
6. Align repeated controls and content to a consistent grid.
7. Use density appropriate to the task: dashboards and editors should be compact, while onboarding or empty states can breathe more.
8. Keep typography quiet. Use regular or medium weights for most labels, rows, metadata, and buttons; reserve stronger weight for the current section heading or selected item.
9. Avoid decorative type treatments such as text shadows, all-caps labels, excessive letter spacing, or mixed boldness that creates noise.

## Text And Icon Rules

1. Keep UI text short and task-focused.
2. Remove redundant app chrome text. Avoid product-eyebrow labels, marketing-style headings, "connected as" prose, and repeated status text when the current screen, account menu, or status icon already communicates the state.
3. Prefer icon plus short label for primary navigation, tabs, and important actions.
4. Use icon-only buttons only for familiar actions or dense toolbars, and provide accessible names plus tooltips.
5. Keep labels visible on touch-first navigation and ambiguous actions.
6. Do not use explanatory paragraphs inside app UI when concise labels, states, or progressive disclosure would work.
7. Empty, loading, and error states should be brief and actionable. Do not add teaching copy unless the user cannot proceed without it.

## Responsive Screenshot Checklist

Check these before handoff:

1. Mobile viewport shows the primary task without horizontal scrolling.
2. Desktop viewport does not stretch content into unreadable line lengths.
3. Navigation, toolbars, and CTAs remain reachable and understandable.
4. Text wraps intentionally and does not overlap icons, controls, or following content.
5. Touch targets are comfortable on mobile.
6. Empty, loading, error, selected, active, disabled, and hover/focus states preserve hierarchy and contrast.
7. Screenshots are attached to frontend PRs or replaced by visual-test links with a clear note.
