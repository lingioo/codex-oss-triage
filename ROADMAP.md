# Roadmap

This roadmap is deliberately short and outcome-oriented. Priorities may shift based on contributor and maintainer feedback.

## v0.1 — usable foundation (shipped)

- [x] GitHub issue and pull-request ingestion
- [x] Transparent, explainable priority score
- [x] Local lexical file matching
- [x] Markdown briefs with Codex-ready prompts
- [x] JSON report and offline fixture mode
- [x] Tests, CI, contribution docs, and docs site

## v0.2 — integrability (shipped)

- [x] Custom scoring weights through `--config`
- [x] JSON Schema and dependency-free validation for `report.json`
- [x] Composite GitHub Action with artifact upload
- [x] Example config and integration docs
- [x] Schema checks in lint and CI

## v0.3 — portability

- [ ] `--exclude` patterns for local file indexing
- [ ] GitLab issue ingestion through a provider-neutral adapter
- [ ] Label aliases and project-specific classification rules
- [ ] Configurable file-matching weights
- [ ] A scheduled workflow example using the composite action

## v0.4 — better context

- [ ] Use recent commit history to prioritize files changed in related areas
- [ ] Detect duplicate or closely related issues
- [ ] Optional CODEOWNERS hints in briefs
- [ ] Incremental local index for very large repositories
- [ ] More fixture coverage for CJK text and monorepos

## Non-goals

- Calling an LLM from the CLI by default
- Auto-posting comments or modifying issues
- Auto-merging pull requests
- Uploading source code to a hosted service

Have a use case that should be here? Open an issue with the workflow you want to support.
