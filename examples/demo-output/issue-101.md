# [FEATURE] Feature: support GitLab repositories as a source

> **Item:** [#101](https://github.com/lingioo/codex-oss-triage/issues/101) · **Priority:** 33/100 (low) · **Opened:** 2026-10-02 (76d ago)  
> **Author:** @contributor-demo · **Comments:** 4 · **Reactions:** 3 · **Labels:** enhancement, help wanted

[Back to triage index](index.md)

## Why it surfaced

- Feature request (+5)
- Help wanted (+4)
- Open for 76 days (+12)
- 3 reactions (+6)
- 4 comments (+2)
- No assignee yet (+4)

## Likely files

| File | Match | Score |
| --- | --- | ---: |
| `README.md` | repositories, gitlab, source, wanted, help, specific · path boost | 110.3 |
| `src/cli.js` | source, help, option, render, format, project · path boost | 77.4 |
| `src/render.js` | update, first, keep, render, add, format · path boost | 69.1 |
| `src/score.js` | support, wanted, enhancement, help, proposal, option · path boost | 51.0 |
| `.github/ISSUE_TEMPLATE/feature_request.yml` | source, enhancement, proposal, adapter, cli, github · path boost | 30.0 |

## Original report excerpt

> ### Summary
> 
> Teams that mirror an open-source project on GitLab cannot use the triage pipeline because the CLI only understands GitHub issue payloads.
> 
> ### Proposal
> 
> Add a source-neutral adapter, with GitLab implemented first. Keep the report format identical so `src/render.js` does not need provider-specific branches. Update `README.md` and `src/cli.js` with a `--provider` option.

## Acceptance criteria

- [ ] Clarify the user-facing behavior and the smallest API or CLI surface that solves it.
- [ ] Reproduce or confirm the reported behavior and record the result.
- [ ] Make the smallest coherent change that addresses the request without unrelated refactors.
- [ ] Add or update a regression test that fails before the change and passes after it where practical.
- [ ] Run the repository's documented checks and update user-facing docs when behavior changes.
- [ ] Document the new behavior with one complete example.

## Suggested Codex prompt

````text
You are contributing to lingioo/codex-oss-triage. Work from the checked-out repository root and inspect the code before editing.

Task: #101 — Feature: support GitLab repositories as a source
Link: https://github.com/lingioo/codex-oss-triage/issues/101
Type: feature

Problem / request excerpt:
> ### Summary
> 
> Teams that mirror an open-source project on GitLab cannot use the triage pipeline because the CLI only understands GitHub issue payloads.
> 
> ### Proposal
> 
> Add a source-neutral adapter, with GitLab implemented first. Keep the report format identical so `src/render.js` does not need provider-specific branches. Update `README.md` and `src/cli.js` with a `--provider` option.

Likely files to inspect first:
- README.md
- src/cli.js
- src/render.js
- src/score.js
- .github/ISSUE_TEMPLATE/feature_request.yml

Requirements:
- Clarify the user-facing behavior and the smallest API or CLI surface that solves it.
- Reproduce or confirm the reported behavior and record the result.
- Make the smallest coherent change that addresses the request without unrelated refactors.
- Add or update a regression test that fails before the change and passes after it where practical.
- Run the repository's documented checks and update user-facing docs when behavior changes.
- Document the new behavior with one complete example.
- Keep the patch focused and consistent with the existing architecture.
- Run the documented tests and report the exact commands and results.
- If the task is already fixed or ambiguous, stop and explain what you found instead of guessing.

````
