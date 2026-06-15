---
name: research
description: Coordinates repo and online research with subagents, synthesizes evidence into a report, and validates findings with independent subagents. Use when asked to research, investigate, compare external context against repository behavior, or produce a research report. Don't use for implementation-only tasks, simple factual lookups, code review, or work that requires direct edits instead of research.
---

# Research

## Procedures

**Step 1: Frame the Research**
1. Extract the user's research question, requested deliverable, constraints, and any explicit exclusions.
2. Treat this skill invocation as a research workflow that requires subagents for repository search, online search, and validation.
3. If the request is actually implementation-only, code review, or a one-step factual lookup, stop using this skill and switch to the more specific workflow.
4. Write a short working plan that separates repo questions, online questions, synthesis criteria, and validation criteria.

**Step 2: Delegate Evidence Collection**
1. Spawn a repo-search subagent with `multi_agent_v1.spawn_agent` using `agent_type: "explorer"`.
2. Instruct the repo-search subagent to inspect the repository only, avoid file edits, use fast search tools, and return evidence with file paths, line numbers, commands run, and any uncertainty.
3. Spawn an online-search subagent with `multi_agent_v1.spawn_agent`.
4. Instruct the online-search subagent to search the web, prefer primary or authoritative sources, record publication or access dates when available, and return links plus concise evidence summaries.
5. Continue non-overlapping local work while subagents run: refine the question, identify likely synthesis sections, and list validation risks.
6. Wait for both evidence-collection subagents before drafting conclusions.

**Step 3: Synthesize the Report**
1. Read `assets/research-report-template.md` to structure the report.
2. Combine repo findings, online findings, and local analysis into a single draft.
3. Label each important claim as one of: repo evidence, online evidence, inference, or unresolved uncertainty.
4. Prefer precise citations over general statements. Use repository file links and web links wherever available.
5. Do not invent missing evidence. Mark gaps as gaps and explain the impact on confidence.

**Step 4: Validate the Draft**
1. Read `references/validation-checklist.md` before assigning validation.
2. Spawn a repo-validation subagent with `multi_agent_v1.spawn_agent` using `agent_type: "explorer"`.
3. Give the repo-validation subagent the draft report and ask it to verify repository claims, citation accuracy, missing contradictory evidence, and unsupported inferences.
4. Spawn an online-validation subagent with `multi_agent_v1.spawn_agent`.
5. Give the online-validation subagent the draft report and ask it to verify source quality, recency, links, quote accuracy, and unsupported web claims.
6. Run `python3 scripts/validate-report.py --file [draft-report-path]` if the report has been written to disk.
7. Revise the report until every material validator concern is resolved or explicitly recorded as unresolved.

**Step 5: Return the Validated Report**
1. Return the final research report directly to the user unless the user requested a file or external artifact.
2. Include a short validation note naming the validation passes completed and any remaining uncertainty.
3. Keep implementation recommendations separate from evidence-backed findings.

## Error Handling

* If subagent tooling is unavailable, state that the required research workflow cannot be completed as specified and ask whether to proceed with a local-only fallback.
* If online access is unavailable, complete repo research only after clearly marking online research as blocked.
* If repo search is impossible because the checkout is missing or inaccessible, complete online research only after clearly marking repo research as blocked.
* If validators disagree with the synthesis, resolve the disagreement with additional targeted evidence collection before returning the report.
* If `scripts/validate-report.py` fails, revise the report structure or record why the missing section is intentionally omitted.
