# Challenge 06: Full Frontend Plan

## Objective

Use `grill-me` to create `PLAN.md` for a total frontend replacement.

The current simple todo frontend is disposable practice code. In this challenge, plan the real authenticated, API-backed, collaborative list app from the API and domain contracts.

This builds on Challenge 05 by using the orchestration-ready repository as the starting point for a grounded implementation plan.

## Starting Branch

Start from `challenge-05-orchestration-skill`.

Recovery branch: `challenge-06-full-frontend-plan`

## Expected Outcome

Create `PLAN.md` at the repository root.

The plan should describe the full frontend product:

- Authenticated user flows.
- List creation and navigation.
- Member and collaborator behavior supported by the API.
- Todo creation, assignment, completion, and display rules.
- Realtime update behavior.
- Error, empty, loading, access-loss, and mobile states.
- Out-of-scope behaviors that the API does not support.

## Required Research Before Questions

Before asking product questions, the agent should inspect:

- `apps/api/src`
- `libs/domain/src`
- the current frontend only to understand what will be replaced
- existing repository guidance

The agent should answer code-discoverable questions from the repository and use `grill-me` only for product and workflow decisions that require human judgment.

Do not assume OAuth, passkeys, or third-party auth. Discover the current auth model from the API and plan against the endpoints and session behavior that actually exist.

## Suggested Agent Prompt

Shared prompt for Codex, Claude, and OpenCode:

```text
Use grill-me to create PLAN.md for completely replacing the current frontend with the fully built frontend that connects to auth and the APIs.

Before asking me questions, research apps/api/src and libs/domain/src so the plan is grounded in the real API contracts. Discover the auth model from the code instead of assuming OAuth, passkeys, or third-party auth.

Treat the current simple todo frontend as disposable practice code. Ask one question at a time, provide your recommended answer, and write PLAN.md once the decisions are resolved.
```

Tool invocation notes:

- Codex: use `$grill-me`.
- Claude: invoke `grill-me`.
- OpenCode: invoke `grill-me`.

## Validation

Suggested commands:

```sh
git diff --check
pnpm lint
pnpm --filter @afe/frontend test
pnpm --filter @afe/frontend typecheck
```

## Done When

`PLAN.md` exists, is grounded in the actual API/domain contracts, and is ready to drive the full implementation challenge.
