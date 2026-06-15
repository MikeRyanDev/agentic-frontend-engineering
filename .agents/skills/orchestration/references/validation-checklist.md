# Orchestration Validation Checklist

Use this checklist when validating strict orchestration work before final handoff.

## Delegation

* Every research, implementation, review, and test task was assigned to a subagent.
* Each subagent task was small, atomic, and self-contained.
* The main agent did not duplicate a subagent's assigned work.
* No subagent was rushed, interrupted for partial conclusions, or treated as complete without evidence.

## Implementation

* Implementation subtasks had clear ownership boundaries.
* Behavioral changes followed red/green test discipline where applicable.
* Merge conflicts or overlapping edits were resolved by delegated work.
* Subagent reports included changed files, commands run, and unresolved questions.

## Validation

* At least one validator was independent from the implementation work.
* Validators checked the diff against the user's request and relevant project instructions.
* Validators checked that existing tests and E2E specs still assert the current behavior, route surface, and workflow names.
* Validators treated unexpected network errors, stale assertions, or shallow smoke tests as weak evidence rather than proof of completion.
* Material findings were sent back through delegated repair.
* After each material repair, a fresh independent validation pass checked the updated worktree.
* Final validation found no unresolved material issues.

## Tests

* Focused tests covering the changed behavior passed.
* Broader tests ran when shared contracts, build behavior, or core workflows changed.
* Lint and typecheck gates passed when the repository exposes them.
* Browser or E2E validation covered current user-visible workflows when route, auth, realtime, collaboration, or accessibility behavior changed.
* Any skipped or impossible test was justified with concrete evidence.
* Work was not called complete until required tests passed.
