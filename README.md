# Agentic Engineering for Frontend Developers

Welcome to Agentic Engineering for Frontend Developers! In this workshop, you will learn how to build a _Software Factory_ that produces high-quality frontend code.

## Setup

Prerequisites:

- Node.js
- pnpm `10.9.0` or newer
- Codex, Claude Code, OpenCode, or an equivalent agentic coding harness

Install dependencies:

```sh
pnpm install
```

Useful verification commands:

```sh
pnpm lint
pnpm test
pnpm typecheck
pnpm build
```

## Run The Servers

Start the API server:

```sh
pnpm dev:api
```

The API listens on `http://127.0.0.1:3000`.

In another terminal, start the frontend:

```sh
pnpm dev:frontend
```

The frontend listens on `http://127.0.0.1:5173`.

`pnpm dev` is shorthand for the frontend server only. API data is stored in memory, so restarting the API clears users, lists, members, and TODOs.

## Challenge Branches

Each challenge has a recovery branch:

- `challenge-01-simple-todo-app`
- `challenge-02-research-skill`
- `challenge-03-testing-design-refactor`
- `challenge-04-quality-skills-infrastructure`
- `challenge-05-orchestration-skill`
- `challenge-06-full-frontend-plan`
- `challenge-07-full-frontend-implementation`

Challenge instructions live in `challenges/`.
