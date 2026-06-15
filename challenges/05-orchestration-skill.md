# Challenge 05: Orchestration Skill

## Objective

Use `skill-creator` to create the `orchestration` skill, then use it on one small real cleanup task.

The goal is to practice coordinated multi-agent work before relying on orchestration for the full frontend replacement.

This builds on Challenge 04 by using the quality loop as the safety net for a coordinated cleanup.

## Starting Branch

Start from `challenge-04-quality-skills-infrastructure`.

Recovery branch: `challenge-05-orchestration-skill`

## Expected Outcome

Create an `orchestration` skill that:

- Treats the main agent as a coordinator.
- Breaks complex work into small subagent tasks.
- Separates research, implementation, review, validation, and test execution.
- Requires independent validation before completion.
- Requires test verification before calling work done.

Then use the skill on a small constrained cleanup:

- Have orchestration inspect the current todo app, guidance, skills, and quality gates.
- Allow it to create `IMPROVEMENT_PLAN.md` temporarily.
- Have it choose and implement one small quality cleanup.
- Remove `IMPROVEMENT_PLAN.md` before the final solution commit.

## Constraints

The cleanup must:

- Preserve visible app behavior.
- Avoid product features.
- Be small enough for one challenge commit.
- Pass the current quality gates.

Do not add API integration, auth, routing, persistence, completion, editing, deletion, filtering, or assignment.

## Suggested Agent Prompts

Shared prompt for creating the Orchestration skill in Codex, Claude, and OpenCode:

```text
Use skill-creator to create a complete orchestration skill for complex agent work:
- The main agent is strictly a coordinator.
- Break complex work into small subagent tasks.
- Separate research, implementation, review, validation, and test execution.
- Require independent validation before completion.
- Require test verification before calling work done.
```

After the skill exists, use this prompt for the cleanup:

```text
Use orchestration to inspect the current todo app, repository guidance, available skills, and quality gates.

Create IMPROVEMENT_PLAN.md temporarily. Choose one small quality cleanup that preserves visible behavior, implement it through coordinated subagent work, validate it independently, run the quality gates, and remove IMPROVEMENT_PLAN.md before finishing.
```

Tool invocation notes:

- Codex: use `$skill-creator`, then `$orchestration`.
- Claude: invoke `skill-creator`, then invoke `orchestration`.
- OpenCode: invoke `skill-creator`, then invoke `orchestration`.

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

The orchestration skill exists, one small cleanup has been planned and implemented through orchestration, `IMPROVEMENT_PLAN.md` is gone, and the quality gates pass.
