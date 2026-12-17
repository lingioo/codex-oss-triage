# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Planned

- GitLab and Gitea source adapters
- Label aliases and project-specific classification rules
- Configurable file-matching weights
- A scheduled artifact workflow example

## [0.2.0] - 2026-12-18

### Added

- `--config <file>` and `loadConfig`/`normalizeWeights` for customizing every scoring signal while keeping defaults for omitted keys.
- Effective weights are recorded in `report.json` for reproducible scores.
- JSON Schema draft 2020-12 contract at `schema/report.schema.json`, with a dependency-free validator used by lint and tests.
- Composite GitHub Action at `action.yml` with inputs for thresholds, config, token, artifact upload, and artifact name.
- Example config at `examples/triage.config.json`.
- Tests for config validation, CLI config handling, schema conformance, and action metadata (37 tests total).

### Changed

- Versioned CLI, report metadata, and GitHub user agent at `0.2.0`.
- `report.json` now includes a top-level `weights` object.
- README, roadmap, and docs site document custom weights and GitHub Action usage.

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

[Unreleased]: https://github.com/lingioo/codex-oss-triage/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/lingioo/codex-oss-triage/releases/tag/v0.2.0
[0.1.0]: https://github.com/lingioo/codex-oss-triage/releases/tag/v0.1.0
