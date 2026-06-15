# Challenge 01: Simple Todo App

## Objective

Use a coding agent to build the smallest useful todo app in the browser.

This challenge is intentionally simple. The goal is to practice steering an agent through a small frontend implementation without introducing API integration, persistence, routing, or test infrastructure yet.

This creates the disposable practice app that later challenges will test, refactor, and replace.

## Starting Branch

Start from `main`.

Recovery branch: `challenge-01-simple-todo-app`

## Expected Outcome

The frontend should show:

- One text input for a todo title.
- One add button.
- One rendered list of submitted todo items.
- React component state only.

Do not add:

- API calls.
- localStorage or persistence.
- Routing.
- Completion, editing, deletion, filtering, or assignment.
- New skills.
- Required automated tests.

## Constraints

Keep the API and shared domain code unchanged. Work only in the frontend unless the agent needs to read other files for context.

Keep the implementation deliberately small. This is disposable practice code that later challenges will refactor and eventually replace.

## Suggested Agent Prompt

Use this prompt with Codex, Claude, or OpenCode:

```text
Build a very simple in-memory todo app in the frontend. It should have one input, one add button, and one rendered list of todo items. Use React state only. Do not call any APIs, do not add persistence, do not add routing, and do not add completion/edit/delete/filtering. Keep the implementation small and preserve the API code unchanged.
```

## Validation

Manually run the frontend and verify that adding items works in the browser.

Suggested commands:

```sh
pnpm lint
pnpm --filter @afe/frontend typecheck
pnpm --filter @afe/frontend build
```

## Done When

The app can add items to a single in-memory list, and a participant can recover by checking out `challenge-01-simple-todo-app`.
