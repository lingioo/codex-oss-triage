# [BUG] Bug: Windows backslash paths are not normalized before matching

> **Item:** [#102](https://github.com/lingioo/codex-oss-triage/issues/102) · **Priority:** 27/100 (low) · **Opened:** 2026-11-20 (27d ago)  
> **Author:** @windows-user-demo · **Comments:** 2 · **Reactions:** 1 · **Labels:** bug, windows, confirmed

[Back to triage index](index.md)

## Why it surfaced

- Bug or regression (+12)
- Confirmed or reproduced (+4)
- Open for 27 days (+4)
- 1 reaction (+2)
- 2 comments (+1)
- No assignee yet (+4)

## Likely files

| File | Match | Score |
| --- | --- | ---: |
| `test/scan.test.js` | paths, scan, add, file, index, path · path boost | 65.5 |
| `src/scan.js` | scan, local, file, index, path, src · path boost | 55.2 |
| `src/render.js` | boost, reproduce, likely, add, run, cli · path boost | 30.4 |
| `src/util.js` | normalized, add, file, index, path, src · path boost | 24.5 |
| `docs/index.html` | matching, windows, confirmed, boost, mentions, likely · path boost | 22.8 |

## Original report excerpt

> ### Steps to reproduce
> 
> 1. Run the CLI on Windows with `--local .`.
> 2. Create an issue that mentions `src/scan.js`.
> 3. The path boost does not fire when the local file index contains backslashes.
> 
> ### Expected
> 
> Likely-file matching should treat `src\scan.js` and `src/scan.js` as the same path. Add a test under `test/scan.test.js`.

## Acceptance criteria

- [ ] Reproduce or confirm the reported behavior and record the result.
- [ ] Make the smallest coherent change that addresses the request without unrelated refactors.
- [ ] Add or update a regression test that fails before the change and passes after it where practical.
- [ ] Run the repository's documented checks and update user-facing docs when behavior changes.

## Suggested Codex prompt

````text
You are contributing to lingioo/codex-oss-triage. Work from the checked-out repository root and inspect the code before editing.

Task: #102 — Bug: Windows backslash paths are not normalized before matching
Link: https://github.com/lingioo/codex-oss-triage/issues/102
Type: bug

Problem / request excerpt:
> ### Steps to reproduce
> 
> 1. Run the CLI on Windows with `--local .`.
> 2. Create an issue that mentions `src/scan.js`.
> 3. The path boost does not fire when the local file index contains backslashes.
> 
> ### Expected
> 
> Likely-file matching should treat `src\scan.js` and `src/scan.js` as the same path. Add a test under `test/scan.test.js`.

Likely files to inspect first:
- test/scan.test.js
- src/scan.js
- src/render.js
- src/util.js
- docs/index.html

Requirements:
- Reproduce or confirm the reported behavior and record the result.
- Make the smallest coherent change that addresses the request without unrelated refactors.
- Add or update a regression test that fails before the change and passes after it where practical.
- Run the repository's documented checks and update user-facing docs when behavior changes.
- Keep the patch focused and consistent with the existing architecture.
- Run the documented tests and report the exact commands and results.
- If the task is already fixed or ambiguous, stop and explain what you found instead of guessing.

````
