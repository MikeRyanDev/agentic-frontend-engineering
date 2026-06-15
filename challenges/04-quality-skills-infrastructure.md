# Challenge 04: Quality Skills And Infrastructure

## Objective

Create the quality skills and use them to set up a working frontend quality loop for the current todo app.

This challenge is deliberately larger than the first three. Sequence the work one skill at a time.

This builds on Challenge 03 by turning the refactored app and its first focused tests into a repeatable quality loop.

## Starting Branch

Start from `challenge-03-testing-design-refactor`.

Recovery branch: `challenge-04-quality-skills-infrastructure`

## Expected Outcome

Create these skills through `skill-creator`, in this order:

1. `frontend-state-management`
2. `frontend-accessibility`

Optionally, create skills for:

1. `frontend-performance`
2. `frontend-animation`

After the skills exist, use them to integrate infrastructure for the current simple app:

- State-management structure suitable for growth.
- Accessibility unit checks where useful.
- Playwright accessibility smoke coverage.

Optionally:

- Performance helper or matcher scaffolding.
- Purposeful animation guidance and any tiny motion needed to exercise it.

## Constraints

Keep visible todo behavior the same. Narrow quality-driven polish is allowed, such as accessible labels, focus states, or a subtle add-item transition.

Do not add:

- API integration.
- Auth.
- Routing.
- Persistence.
- Completion, editing, deletion, filtering, or assignment.

## Suggested Agent Prompt

Shared prompt for Codex, Claude, and OpenCode:

### State Management

```text
Research best practices for React state management using React hooks. I do not want to use a state management library for this project.

For state management, I have these preferences:
 - Isolate state, side effects, and rendering from each other
 - State management should be pure
 - Always include cancellation and clean up for side effects

Once you complete your research, use your findings to create a frontend-state-management skill using $skill-creator.
```

### Accessibility

```text
Research best practices for accessibility in React apps along with the packages and tooling available in this repository to validate accessibility.

Once you complete your research, use your findings to create a frontend-accessibility skill using $skill-creator that guides agents in building & validating accessible React applications.
```

Tool invocation notes:

- Codex: use `$skill-creator` for each skill, then use the newly created skills by name.
- Claude: invoke `skill-creator` for each skill, then invoke the new skills.
- OpenCode: invoke `skill-creator` for each skill, then invoke the new skills.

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
```

## Done When

The required quality skills exist, any optional quality skills you chose are complete, cross-agent links are aligned, the quality commands pass for the current app, and the todo app has not grown new product behavior.
