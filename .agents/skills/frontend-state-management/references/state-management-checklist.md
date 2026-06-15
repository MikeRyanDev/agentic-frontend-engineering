# State Management Checklist

## Source Of Truth

- Prefer URL state for serializable, user-visible, shareable route inputs: selected workspace, selected list, selected todo, search text, filter, sort, page, tab, modal route, and view mode.
- Prefer router-owned loader, action, navigation, and fetcher state for route/network state when a router data API is available.
- Prefer server state for persisted workspace data returned by REST routes or WebSocket snapshots.
- Prefer local app state for unsaved drafts, transient form input, optimistic pending markers, local disclosure state, non-serializable values, and component-only interaction memory.
- Prefer refs for mutable values that do not affect rendering, such as latest request ids, socket instances, retry timers, and previous snapshots used for cleanup.
- Reject duplicated state unless each copy has a separate lifecycle, such as a canonical server snapshot and an editable draft.

## React State Shape

- Store facts, not projections. Derive counts, visible TODOs, selected records, labels, and booleans from canonical state during render.
- Group state that always changes together and split state that changes independently.
- Encode impossible states out of the type system with discriminated unions such as `idle`, `loading`, `ready`, `empty`, `error`, and `reconnecting`.
- Keep reducers pure. Reducers may validate actions and return the next state, but they must not fetch, subscribe, write storage, read clocks, allocate random ids, mutate inputs, or touch the DOM.
- Keep context scoped. Separate state context from dispatch context when it reduces re-renders, and split providers by workflow rather than creating a single global app bag.
- Use `useSyncExternalStore` only when React state, props, and context are not the source of truth, such as an existing external mutable store or browser API with events. Keep `subscribe` stable, return cleanup, and make `getSnapshot` return the same immutable value while the store has not changed.

## URL State

- Parse URL params through typed helper functions with defaults and validation.
- Serialize URL params through one helper so updates do not drop unrelated params.
- Keep URL params as strings at the router boundary and convert them into domain-specific types before use.
- Do not initialize React state from a URL param and then maintain both copies. Read from the URL as the source of truth or write through a single adapter that updates the URL.
- Do not force private ephemeral state, large objects, functions, sockets, controllers, or other non-serializable values into the URL.
- Test back/forward navigation, refresh, copy/paste deep links, and invalid param recovery for URL-owned state.

## HTTP Effects

- Prefer framework or router data APIs when available for route-owned server data.
- When using `fetch` directly, create one `AbortController` per request attempt and pass `controller.signal`.
- Abort the request when the component unmounts, the query changes, or a newer request supersedes the old one.
- Treat `AbortError` as cancellation, not as a user-visible failure.
- Prevent stale completions from mutating current state by checking the signal, request id, or active query before dispatching success.
- Model loading, success, empty, error, and cancelled/superseded behavior in a reducer or typed request state.

## WebSocket Effects

- Keep socket creation, event listener registration, reconnection timers, and socket closing inside a custom hook or adapter, not directly in rendering components.
- Model connection state explicitly: connecting, open, closed, reconnecting, and failed.
- Hydrate state from the initial snapshot message before applying incremental mutation events.
- Treat snapshots as authoritative replacement data. If a snapshot omits the currently viewed list, item, workspace, or other selected entity, surface access loss or unavailable state and route recovery deliberately.
- Apply WebSocket messages through typed event handlers or reducer actions. Validate untrusted message payloads before changing app state.
- Close sockets and clear reconnect timers in cleanup.
- Avoid unbounded client buffers. If message volume can exceed render processing, batch events, drop stale projections, or move heavy processing off the main render path.

## Auth And Route Gates

- Evaluate unauthenticated, expired, or logged-out states before checking protected data-load states.
- Clear protected server state on logout or session loss so private data cannot remain visible.
- Test logout, session recovery, and protected-route redirects with both component tests and a real or deliberately mocked browser workflow when route behavior changed.

## Rendering Isolation

- Keep components deterministic for the same props, state, and context.
- Put event-specific side effects in event handlers and render-caused synchronization in effects.
- Use custom hooks to expose declarative APIs such as `useWorkspaceSnapshot`, `useWorkspaceSocket`, or `useUrlListFilter`.
- Keep adapters thin: parse transport payloads, call pure domain logic, and return typed results.
- Add tests at the pure boundary first, then component or browser workflow tests for integration.
