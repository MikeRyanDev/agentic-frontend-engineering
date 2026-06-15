# Challenge 02: Research Skill

## Objective

Use `skill-creator` to create a complete `research` skill.

The goal is to teach the agent how to run evidence-backed research workflows before relying on it for larger frontend decisions.

This builds on Challenge 01 by adding the first reusable agent skill while leaving the simple todo app behavior alone.

## Starting Branch

Start from `challenge-01-simple-todo-app`.

Recovery branch: `challenge-02-research-skill`

## Expected Outcome

Create a `research` skill that:

- Coordinates repository research with subagents.
- Coordinates online research with subagents when online research is needed.
- Synthesizes evidence into a report.
- Labels important claims as repository evidence, online evidence, inference, or unresolved uncertainty.
- Validates the report with independent subagents.
- Avoids file edits unless the research task explicitly asks for a written artifact.

## Constraints

Always use `skill-creator` to create the skill. Do not hand-author a minimal skill by guessing the file shape.

Do not change the todo app behavior in this challenge.

Keep `.agents/skills` as the canonical skill source. Keep Claude and OpenCode skill paths aligned with the canonical skill directory.

## Suggested Agent Prompt

Shared prompt for Codex, Claude, and OpenCode:

```text
Use skill-creator to create a complete research skill.

The skill should coordinate repository and online research with subagents, synthesize evidence into a report, and validate findings with independent subagents.

It should be used for research, investigation, comparing external context against repository behavior, or producing evidence-backed reports. It should not be used for implementation-only tasks, simple factual lookups, code review, or work that requires direct edits instead of research.

Add the skill under .agents/skills/research and keep cross-agent skill symlinks aligned.
```

Tool invocation notes:

- Codex: use `$skill-creator`.
- Claude: invoke the `skill-creator` skill using the workshop's Claude skill mechanism.
- OpenCode: invoke the `skill-creator` skill using the workshop's OpenCode skill mechanism.

## Validation

Suggested commands:

```sh
git diff --check
python3 .agents/skills/skill-creator/scripts/validate-metadata.py --name research --description "Coordinates repo and online research with subagents, synthesizes evidence into a report, and validates findings with independent subagents. Use when asked to research, investigate, compare external context against repository behavior, or produce a research report. Don't use for implementation-only tasks, simple factual lookups, code review, or work that requires direct edits instead of research."
pnpm lint
pnpm --filter @afe/frontend typecheck
```

## Done When

The `research` skill exists, its metadata validates, cross-agent skill links are aligned, and the frontend behavior is unchanged.
