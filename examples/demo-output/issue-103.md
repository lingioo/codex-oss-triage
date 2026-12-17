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
| `docs/index.html` | paste, copy, workflow, add, example, docs · path boost | 88.1 |
| `README.md` | paste, example, docs, documentation, codex, demos · path boost | 79.9 |
| `src/render.js` | copy, add, example, docs, codex, resulting | 60.2 |
| `CONTRIBUTING.md` | workflow, add, example, docs, codex, complete | 54.5 |
| `ROADMAP.md` | workflow, example, docs, codex, mode, offline | 33.6 |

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
- docs/index.html
- README.md
- src/render.js
- CONTRIBUTING.md
- ROADMAP.md

Requirements:
- Verify the current behavior or existing wording that the report refers to.
- Update the smallest relevant section and add one concrete, copy-pasteable example.
- Add or update a regression test that fails before the change and passes after it where practical.
- Run the repository's documented checks and update user-facing docs when behavior changes.
- Keep the patch focused and consistent with the existing architecture.
- Run the documented tests and report the exact commands and results.
- If the task is already fixed or ambiguous, stop and explain what you found instead of guessing.

````
