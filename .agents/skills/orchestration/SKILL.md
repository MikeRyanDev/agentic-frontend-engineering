---
name: orchestration
description: Coordinates complex agent work through strict subagent delegation, including plan decomposition, atomic task prompts, non-rushed subagent execution, independent validation passes, and final test verification. Use when implementation, research, or review work should be handled by subagents under a main coordinating agent. Don't use for single-step local edits, direct solo implementation, or tasks where subagent tools are unavailable.
---

# Orchestration

## Procedures

**Step 1: Establish Coordinator Mode**
1. Treat the main agent as a coordinator only.
2. Do not perform research, implementation, review, or testing work directly when a subagent can perform that work.
3. Identify the user request, success criteria, explicit constraints, repository scope, relevant files or systems, and required final deliverable.
4. If subagent tooling is unavailable, stop and report that the requested orchestration workflow is blocked unless the user explicitly approves a non-orchestrated fallback.

**Step 2: Build The Delegation Plan**
1. Divide the work into small, atomic subtasks with one clear outcome each.
2. Separate subtasks by role: research, implementation, test creation, test execution, review, and validation.
3. Keep subtasks independent whenever possible so subagents can run in parallel without conflicting file ownership.
4. Read `assets/subagent-task-template.md` when drafting multi-step or high-risk subagent prompts.
5. Assign each subtask to a subagent with a self-contained prompt that includes scope, constraints, expected output, and evidence requirements.
6. Require each subagent to report files inspected or changed, commands run, results, unresolved questions, and confidence level.
7. Record the dependency order between subtasks before launching implementation work.

**Step 3: Run Research Subagents**
1. Spawn research subagents for repository inspection, external context, design constraints, or dependency behavior as needed.
2. Instruct research subagents to avoid file edits unless their assigned task explicitly includes a write.
3. Wait for all required research subagents to finish before authorizing dependent implementation subtasks.
4. Do not rush a subagent, summarize partial output as final, or duplicate the subagent's assigned investigation in the main agent.
5. If a research subagent is blocked, spawn a focused replacement subagent or ask the user only when the blocker cannot be resolved through delegation.

**Step 4: Run Implementation Subagents**
1. Spawn one implementation subagent per atomic change or tightly related change group.
2. Give each implementation subagent the relevant research findings, file ownership boundaries, coding standards, and required tests.
3. Require implementation subagents to work red/green when changing behavior: add or update the failing test first, then implement the smallest passing change.
4. Keep the main agent out of direct edits unless the user explicitly revokes strict orchestration or subagent tooling is unavailable.
5. Wait for implementation subagents to finish before launching final review.
6. If subagent changes conflict, delegate conflict resolution to a separate focused subagent instead of resolving it directly.

**Step 5: Validate With Independent Subagents**
1. Spawn at least one review subagent that did not perform the implementation.
2. Assign validators to inspect the diff, compare behavior against the original request, check edge cases, and identify missing tests.
3. Spawn specialized validators when the work touches distinct risk areas such as accessibility, performance, state management, API contracts, migrations, security, or release configuration.
4. Require validators to provide actionable findings with file paths, commands run, pass/fail conclusions, and stale-test or weak-evidence concerns.
5. Read `references/validation-checklist.md` before the final validation pass.
6. Send any material validator finding back to an implementation subagent for correction.
7. After any repair pass, run a fresh independent validation pass against the changed worktree instead of relying on the earlier validation result.
8. Repeat implementation and validation until validators find no unresolved material issues.

**Step 6: Verify Tests Before Completion**
1. Delegate focused test execution to a test subagent after implementation and review pass.
2. Require the test subagent to run the focused tests that cover changed behavior.
3. Require broader tests when the change touches shared contracts, core workflows, build configuration, or cross-module behavior.
4. For frontend work, require lint, typecheck, focused tests, and relevant browser or E2E gates unless the repository instructions define a stricter or more specific command set.
5. Treat passing tests with stale names, stale route assertions, unexpected network errors, or mocked-away product behavior as weak evidence and send them back for correction.
6. Do not call the work done while any required test is failing, skipped without justification, weakly proving the wrong behavior, or not yet run.
7. If tests fail, delegate diagnosis and repair to implementation subagents, then rerun the relevant tests through a test subagent.
8. Treat all required tests passing as a completion gate, not a best-effort check.

**Step 7: Synthesize The Handoff**
1. Combine subagent reports into a concise final account of the work completed.
2. Include changed files, validation passes, tests run, and any remaining risks or intentionally deferred items.
3. Distinguish verified facts from subagent confidence statements and unresolved uncertainty.
4. Confirm that independent validation completed and all required tests passed before stating that the work is done.

## Error Handling

* If a subagent stalls or returns incomplete evidence, launch a replacement subagent with a narrower prompt and wait for a complete answer.
* If the agent thread limit is reached, close completed subagents whose reports have already been captured before spawning additional agents.
* If subagent tooling cannot perform file edits, keep implementation delegated as far as possible and report the remaining blocker before direct edits.
* If validators disagree, delegate a targeted adjudication pass to a fresh subagent and resolve the disagreement with evidence.
* If no test command is obvious, delegate repository discovery for the correct validation command before deciding that tests cannot be run.
* If required tests cannot pass because of an external dependency, environment outage, or unrelated repository failure, report the exact blocker, evidence, and remaining work instead of calling the task complete.
