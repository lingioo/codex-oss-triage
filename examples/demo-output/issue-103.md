# [DOCS] Docs: add a copy-paste Codex workflow example

> **Item:** [#103](https://github.com/lingioo/codex-oss-triage/issues/103) · **Priority:** 10/100 (low) · **Opened:** 2026-12-01 (16d ago)  
> **Author:** @docs-demo · **Comments:** 1 · **Reactions:** 0 · **Labels:** documentation

[Back to triage index](index.md)

## Why it surfaced

- Documentation improvement (+4)
- Open for 16 days (+2)
- No assignee yet (+4)

## Likely files

| File | Match | Score |
| --- | --- | ---: |
| `README.md` | paste, copy, workflow, example, documentation, codex · path boost | 100.6 |
| `docs/index.html` | paste, copy, add, workflow, example, codex · path boost | 86.3 |
| `src/render.js` | copy, add, example, codex, docs, resulting | 62.2 |
| `CONTRIBUTING.md` | add, workflow, example, codex, docs, complete | 56.2 |
| `CHANGELOG.md` | workflow, example, documentation, codex, docs, offline | 41.4 |

## Original report excerpt

> The README explains the generated prompt, but a complete before/after walkthrough would make the first run easier. Show one issue, the generated brief, and the resulting pull request. Mention offline `--input` mode for demos.

## Acceptance criteria

- [ ] Verify the current behavior or existing wording that the report refers to.
- [ ] Update the smallest relevant section and add one concrete, copy-pasteable example.
- [ ] Add or update a regression test that fails before the change and passes after it where practical.
- [ ] Run the repository's documented checks and update user-facing docs when behavior changes.

## Suggested Codex prompt

````text
You are contributing to lingioo/codex-oss-triage. Work from the checked-out repository root and inspect the code before editing.

Task: #103 — Docs: add a copy-paste Codex workflow example
Link: https://github.com/lingioo/codex-oss-triage/issues/103
Type: docs

Problem / request excerpt:
> The README explains the generated prompt, but a complete before/after walkthrough would make the first run easier. Show one issue, the generated brief, and the resulting pull request. Mention offline `--input` mode for demos.

Likely files to inspect first:
- README.md
- docs/index.html
- src/render.js
- CONTRIBUTING.md
- CHANGELOG.md

Requirements:
- Verify the current behavior or existing wording that the report refers to.
- Update the smallest relevant section and add one concrete, copy-pasteable example.
- Add or update a regression test that fails before the change and passes after it where practical.
- Run the repository's documented checks and update user-facing docs when behavior changes.
- Keep the patch focused and consistent with the existing architecture.
- Run the documented tests and report the exact commands and results.
- If the task is already fixed or ambiguous, stop and explain what you found instead of guessing.

````
