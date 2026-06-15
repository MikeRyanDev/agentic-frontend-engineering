# Challenge 03: Testing And Design Refactor

## Objective

Create the `frontend-design` skill, update `AGENTS.md` with testing guidance, connect your coding harness to Chrome through the Chrome DevTools MCP server, and then use the skill plus Chrome validation to refactor the simple todo app without changing its behavior.

The goal is to show how a prepared agent workflow changes the result: first teach the agent the design standard, then update the repository guidance, then give the agent browser access, and finally ask it to do the refactor with those tools available.

This builds on Challenge 02 by using the same skill-authoring workflow for a frontend-specific design skill, then applying that skill to the app from Challenge 01.

## Starting Branch

Start from `challenge-02-research-skill`.

Recovery branch: `challenge-03-testing-design-refactor`

## Expected Outcome

By the end of this challenge:

- `frontend-design` exists as a complete skill created through `skill-creator`.
- `AGENTS.md` includes testing guidance for frontend work.
- The active coding harness can use Chrome through `chrome-devtools-mcp`.
- The todo app has focused tests for the existing simple behavior.
- The todo app is visually cleaner and better structured.
- Visible behavior is unchanged and has been manually validated in Chrome by a subagent.

Preserved behavior:

- One input.
- One add button.
- One rendered list.
- React state only.
- No API calls.
- No persistence.
- No routing.
- No completion, editing, deletion, filtering, or assignment.

## Constraints

Do not expand product scope. This is a quality and guidance exercise.

Keep `apps/frontend/src/App.tsx` thin if the refactor introduces enough structure to justify extracting helpers or components.

Keep tests focused. Challenge 4 introduces broader a11y, performance, and E2E infrastructure.

## Step 1: Create The Design Skill

Use `skill-creator` to create `frontend-design`.

Suggested prompt:

```text
Use skill-creator to create a complete frontend-design skill for React frontend UI design work.

The skill should guide agents to build clean, app-like React interfaces, preserve product scope, inspect existing styles before changing them, and validate visible behavior in a browser.

Do not make the skill a general product-planning or backend implementation skill.

Use these design preferences:
- Light, flat, minimal app UI.
- White and subtle blue-gray neutral surfaces.
- Color as sparse role-based accents, not broad decoration.
- 2px border radius for app controls and surfaces.
- No text shadows.
- Box shadows only for intentionally elevated overlays such as modals, menus, popovers, and dialogs.
- Compact typography and short, task-focused UI text.
- Clear affordances for controls, focus, and selected states even when the UI is visually flat.

Include a small local palette, contrast guidance, responsive browser validation, screenshot evidence guidance, and lightweight helper scripts or references where useful.
```

Tool invocation notes:

- Codex: use `$skill-creator`.
- Claude: invoke `skill-creator`.
- OpenCode: invoke `skill-creator`.

## Step 2: Update Repository Guidance

Add practical testing guidance to `AGENTS.md` so later frontend work has a clear quality bar.

Suggested edits:

```text
# Testing
- Work red/green: add or update the focused failing test first, then implement the smallest passing change.
- Use Vitest for pure functions, business rules, reducers, hooks, and isolated behavior.
- Use integration tests for behavior across component, state, persistence, and API boundaries.
- Use Playwright for user-visible workflows.
- Keep tests close to the changed behavior, and broaden coverage only when shared logic or core workflows change.
- Update or add tests for every meaningful behavior change.
- Tests should be flat, use test, avoid describe and it, encapsulate their own state, and use setup helpers when useful.

# Quality Gates
- Do not call frontend work complete until the relevant tests, linters, and type checks pass.
- Keep Playwright specs current when route behavior changes.
- Treat proxy ECONNREFUSED, unexpected 404s, and other network noise during browser tests as weak evidence unless the endpoint is intentionally mocked or the real API is running.
- For auth, routing, WebSocket, collaboration, membership, access revocation, or persistence work, run at least one real API-backed browser validation when feasible.
- Stop dev servers started for validation and report the ports used.
```

## Step 3: Set Up Chrome MCP

Install Chrome DevTools MCP for the coding harness you are using. Restart the harness after setup if it does not pick up new MCP servers dynamically.

Codex:

```sh
codex mcp add chrome-devtools -- npx chrome-devtools-mcp@latest
```

Equivalent Codex config shape:

```toml
[mcp_servers.chrome-devtools]
command = "npx"
args = ["-y", "chrome-devtools-mcp@latest"]
```

Claude Code:

```sh
claude mcp add chrome-devtools --scope user npx chrome-devtools-mcp@latest
```

OpenCode:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "chrome-devtools": {
      "type": "local",
      "command": ["npx", "-y", "chrome-devtools-mcp@latest"],
      "enabled": true
    }
  }
}
```

Do not commit personal MCP configuration. The Chrome connection is local harness setup, not repository product code.

## Step 4: Bring It Together

After the design skill exists, `AGENTS.md` has testing guidance, and Chrome MCP is available, run one implementation prompt that uses all of them.

Shared prompt for Codex, Claude, and OpenCode:

```text
Use frontend-design to refactor the existing simple todo app without changing its visible behavior. Follow the testing guidance in AGENTS.md.

Add focused tests for the current behavior. Do not add API calls, persistence, routing, completion, editing, deletion, filtering, or assignment.

During validation, start the frontend dev server and use a subagent with Chrome DevTools MCP access to manually validate the todo app behavior.
```

## Validation

Suggested commands:

```sh
git diff --check
pnpm lint
pnpm --filter @afe/frontend test
pnpm --filter @afe/frontend typecheck
```

Manual browser validation:

```text
Start the frontend dev server. Then spin up a subagent that uses Chrome through the chrome-devtools MCP tools to open the todo app, add at least two todos, verify they appear in the rendered list, verify empty input is not added, and report any console errors or visible regressions.
```

## Done When

The app still does the same simple thing, the implementation and styling are cleaner, the behavior has focused tests, the design skill is available across supported agent tools, the active harness is connected to Chrome, and a Chrome-using subagent has manually validated the todo flow.