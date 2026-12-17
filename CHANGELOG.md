# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Planned

- JSON Schema for `report.json`
- GitLab and Gitea source adapters
- Optional label and weight configuration

## [0.1.0] - 2026-12-18

### Added

- Dependency-free Node.js CLI and library for turning GitHub issues and pull requests into Codex-ready triage briefs.
- Transparent priority scoring with per-signal explanations and priority bands.
- Local repository scanner with lexical IDF matching and likely-file suggestions.
- Type-specific acceptance criteria for security, bug, docs, feature, question, maintenance, and pull-request review work.
- Markdown briefs, an index queue, and a machine-readable `report.json` (schema version 1).
- Offline fixture input via `--input`, plus a deterministic demo checked into `examples/demo-output/`.
- GitHub API pagination, optional token support, and rate-limit guidance.
- Test suite (28 tests), syntax/metadata lint, CI matrix, issue templates, and documentation site.

[Unreleased]: https://github.com/lingioo/codex-oss-triage/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/lingioo/codex-oss-triage/releases/tag/v0.1.0
