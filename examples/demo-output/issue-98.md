# [SECURITY] Security: avoid echoing API response messages in errors

> **Item:** [#98](https://github.com/lingioo/codex-oss-triage/issues/98) · **Priority:** 69/100 (high) · **Opened:** 2026-09-01 (107d ago)  
> **Author:** @maintainer-demo · **Comments:** 5 · **Reactions:** 3 · **Labels:** security, high, needs triage

[Back to triage index](index.md)

## Why it surfaced

- Security-related issue (+25)
- High-priority label (+10)
- Needs triage (+5)
- Open for 107 days (+17)
- 3 reactions (+6)
- 5 comments (+2)
- No assignee yet (+4)

## Likely files

| File | Match | Score |
| --- | --- | ---: |
| `src/github.js` | response, api, githuberror, githubrequest, triage, message · path boost | 83.8 |
| `src/render.js` | avoid, api, security, end, details, problem · path boost | 58.7 |
| `test/github.test.js` | errors, response, api, githuberror, githubrequest, triage · path boost | 56.1 |
| `test/triage.test.js` | response, api, high, triage, status, add · path boost | 44.6 |
| `src/score.js` | security, high, proposal, related, secrets, triage · path boost | 36.7 |

## Original report excerpt

> ## Problem
> 
> `githubRequest` currently copies `body.message` into thrown `GitHubError` messages. A proxy or misconfigured endpoint could include request details or secrets in that field, which may then end up in logs or generated triage artifacts.
> 
> ## Proposal
> 
> - Keep the HTTP status and URL in errors.
> - Redact token-like values before surfacing an API message.
> - Add tests covering token-like strings in an error payload.
> 
> Related code: `src/github.js`.

## Acceptance criteria

- [ ] Confirm the reported security impact without publishing exploit details.
- [ ] Reproduce or confirm the reported behavior and record the result.
- [ ] Make the smallest coherent change that addresses the request without unrelated refactors.
- [ ] Add or update a regression test that fails before the change and passes after it where practical.
- [ ] Run the repository's documented checks and update user-facing docs when behavior changes.
- [ ] Note any disclosure, backport, or release coordination needed before merge.

## Suggested Codex prompt

````text
You are contributing to lingioo/codex-oss-triage. Work from the checked-out repository root and inspect the code before editing.

Task: #98 — Security: avoid echoing API response messages in errors
Link: https://github.com/lingioo/codex-oss-triage/issues/98
Type: security

Problem / request excerpt:
> ## Problem
> 
> `githubRequest` currently copies `body.message` into thrown `GitHubError` messages. A proxy or misconfigured endpoint could include request details or secrets in that field, which may then end up in logs or generated triage artifacts.
> 
> ## Proposal
> 
> - Keep the HTTP status and URL in errors.
> - Redact token-like values before surfacing an API message.
> - Add tests covering token-like strings in an error payload.
> 
> Related code: `src/github.js`.

Likely files to inspect first:
- src/github.js
- src/render.js
- test/github.test.js
- test/triage.test.js
- src/score.js

Requirements:
- Confirm the reported security impact without publishing exploit details.
- Reproduce or confirm the reported behavior and record the result.
- Make the smallest coherent change that addresses the request without unrelated refactors.
- Add or update a regression test that fails before the change and passes after it where practical.
- Run the repository's documented checks and update user-facing docs when behavior changes.
- Note any disclosure, backport, or release coordination needed before merge.
- Keep the patch focused and consistent with the existing architecture.
- Run the documented tests and report the exact commands and results.
- If the task is already fixed or ambiguous, stop and explain what you found instead of guessing.

````
