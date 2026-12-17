# Roadmap

This roadmap is deliberately short and outcome-oriented. Priorities may shift based on contributor and maintainer feedback.

## v0.1 — usable foundation (shipped)

- [x] GitHub issue and pull-request ingestion
- [x] Transparent, explainable priority score
- [x] Local lexical file matching
- [x] Markdown briefs with Codex-ready prompts
- [x] JSON report and offline fixture mode
- [x] Tests, CI, contribution docs, and docs site

## v0.2 — portability

- [ ] `--exclude` and configuration file support
- [ ] GitLab issue ingestion through a provider-neutral adapter
- [ ] JSON Schema and validation for `report.json`
- [ ] Custom weights for labels and scoring signals
- [ ] GitHub Action example for generating triage artifacts on a schedule

## v0.3 — better context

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
