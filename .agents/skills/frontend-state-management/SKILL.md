---
name: frontend-state-management
description: Use when implementing or reviewing React frontend state and side-effect architecture with router-first state, useState, useReducer, useMemo, useContext, cancellation-aware effects, HTTP calls, WebSocket lifecycles, and rendering isolation. Don't use for backend-only work, non-React UI work, or projects that require a dedicated state management library.
---

# Frontend State Management

## Procedures

**Step 1: Classify The State Surface**
1. Identify every changed route, URL parameter, component, hook, reducer, context provider, derived value, form field, optimistic update, HTTP request, WebSocket subscription, timer, storage boundary, and browser API.
2. Classify each value as URL state, router/network state, server state, canonical app state, local draft state, derived render data, ref-only imperative data, or external subscription state.
3. If the task is backend-only, non-React UI work, or explicitly requires a dedicated state management library, stop using this skill.
4. Run `python3 scripts/check-tooling.py --root ../../..` from this skill directory to verify the repository state-management baseline.

**Step 2: Choose The Canonical Owner**
1. Put serializable, user-visible, shareable, bookmarkable, filter, selected-id, tab, pagination, search, and view-mode state in the router URL before adding React state.
2. Put data loaded from the API in one canonical server-state owner. Do not mirror it into separate component state unless the duplicate has a distinct lifecycle such as an unsaved draft.
3. Use router-owned loader, action, navigation, and fetcher state before adding local copies when a router data API exists.
4. Keep local component state for private, ephemeral, or non-serializable UI memory that does not belong in the URL, server, router, or a parent workflow.
5. Lift state only to the closest common owner that needs to coordinate it.
6. Read `references/state-management-checklist.md` before adding context, reducers, HTTP effects, WebSocket effects, storage persistence, optimistic updates, external subscriptions, or URL-backed state.

**Step 3: Shape State And Transitions**
1. Store the minimum canonical facts; derive filtered lists, counts, labels, completion totals, selected entities, and display projections during render.
2. Derive during render by default. Use `useMemo` only for expensive pure calculations or referential stability required by measured child rendering, dependency stability, or memoized selectors.
3. Use `useState` for simple independent state and `useReducer` when several transitions modify the same state graph or when action names encode domain events more clearly.
4. Keep reducers pure, deterministic, and side-effect free. Move HTTP, WebSocket, storage, clock, random-id, and DOM work outside reducers.
5. Split context by volatility and audience. Avoid one broad provider value that changes for every interaction.

**Step 4: Isolate Side Effects**
1. Keep render pure. Perform user-triggered mutations in event handlers or action functions, and perform render-caused synchronization in effects or custom hooks.
2. Treat each effect as one independent start/stop process. Split network, socket, event-listener, storage, and timer synchronization when they synchronize different external processes.
3. For HTTP calls, create a fresh `AbortController` for each request attempt, pass its `signal`, abort it during cleanup or superseding requests, and ignore abort errors in user-facing error state.
4. Guard every async completion against stale updates, including async work that cannot be directly cancelled. Use abort signals, request ids, cleanup flags, or a reducer transition that proves the response still matches the active request.
5. For WebSocket connections, open the socket in a lifecycle hook, register named handlers, remove listeners when practical, close the socket in cleanup, and model connection state explicitly.
6. For this repository's realtime sockets, hydrate state from the initial snapshot message separately from applying subsequent incremental events.
7. Treat an authoritative snapshot that removes the currently viewed entity as an access or availability signal, not just as a passive list replacement.
8. In protected route gates, evaluate authentication state before data-loading state so logout or expired sessions cannot strand a user on an indefinite loading screen.

**Step 5: Validate Behavior**
1. Add or update the narrowest failing Vitest test first for reducers, pure transforms, URL parsing/serialization, custom hooks, cancellation helpers, and event application.
2. Add Testing Library coverage for component interactions that change URL state, app state, loading state, error state, or connection state.
3. Add Playwright coverage for user-visible creation, editing, completion, filtering, route persistence, refresh/deep-link behavior, and collaboration flows when the change reaches the browser workflow.
4. For REST or WebSocket browser workflows in this repository, start or orchestrate the API with `pnpm dev:api` or provide a tested mock layer because the default Playwright server starts only the frontend.
5. For collaboration, membership, logout, or access-revocation workflows, validate with two browser contexts and the real API when feasible.
6. Use `assets/state-audit-template.md` when the change introduces a new state owner, persistence boundary, WebSocket lifecycle, or optimistic workflow.
7. Run focused tests for the changed state surface, then run the repository typecheck when TypeScript contracts, hooks, reducers, context values, or API adapters changed.

## Error Handling

* If URL state is required but no router is installed, keep URL parsing and serialization pure, test it directly, and defer router wiring to the feature that introduces routing.
* If duplicated state appears necessary, document the separate lifecycle for each copy and add a synchronization test that would fail if the copies drift.
* If an effect cannot be cancelled directly, make stale completions harmless and record why abort or explicit unsubscribe is unavailable.
* If Strict Mode exposes double requests or double subscriptions, fix cleanup and idempotency instead of suppressing React effect dependencies.
* If `scripts/check-tooling.py` reports a state-library dependency, confirm the user explicitly requested that dependency before building around it.
