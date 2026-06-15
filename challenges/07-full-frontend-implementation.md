# Challenge 07: Full Frontend Implementation

## Objective

It's time to run our software factory!

Use a goal-oriented workflow and `orchestration` to implement `PLAN.md` end to end.

This is the capstone challenge. Replace the simple practice frontend with the complete authenticated, API-backed, collaborative list frontend.

This builds on Challenge 06 by treating `PLAN.md` as the product contract for the final implementation.

## Starting Branch

Start from `challenge-06-full-frontend-plan`.

Recovery branch: `challenge-07-full-frontend-implementation`

## Expected Outcome

The frontend should implement the product described in `PLAN.md`, including:

- Registration, login, logout, and session recovery.
- Protected authenticated routes.
- List overview and list detail flows.
- List creation.
- Member display and supported collaborator management.
- Todo creation.
- Assignment to current members.
- Completion.
- Realtime updates through the API WebSocket streams.
- Access-loss handling.
- Empty, loading, error, mobile, and disconnected states.
- Focused unit, integration, accessibility, performance, and E2E coverage.

## Constraints

Use `PLAN.md` as the product source of truth.

Preserve the API and shared domain code unless implementation reveals a true contract bug that must be fixed.

Use `orchestration` for decomposition, implementation coordination, independent validation, and final test verification.

## Suggested Agent Prompt

Codex prompt:

```text
/goal use $orchestration to implement PLAN.md end to end
```

Claude Code prompt:

```text
/goal use orchestration to implement PLAN.md end to end.
```

OpenCode prompt:

```text
Use orchestration to implement PLAN.md end to end.

Treat the main agent as the coordinator. Break the work into focused research, implementation, validation, and test-execution tasks.

Replace the simple frontend with the full API-backed frontend, and do not call the work complete until the required quality gates pass.
```

OpenCode note: official OpenCode built-in commands do not currently include `/goal`. If your local OpenCode setup has a goal plugin or custom `/goal` command installed, you can use that equivalent local workflow, but it is not required for this challenge.

## Validation

Suggested commands:

```sh
git diff --check
pnpm lint
pnpm --filter @afe/frontend test
pnpm --filter @afe/frontend test:a11y
pnpm --filter @afe/frontend typecheck
pnpm e2e:a11y
pnpm e2e:performance
pnpm typecheck
```

Run at least one real API-backed browser validation unless the API cannot start. Cover a representative happy path: register or log in, create a list, create a todo, assign it to a current member, complete it, and verify the UI still behaves correctly after a realtime update, disconnect, or access-loss scenario from `PLAN.md`.

## Done When

The complete frontend behavior in `PLAN.md` is implemented, independent validation has passed, the quality gates pass, and participants can recover by checking out `challenge-07-full-frontend-implementation`.
