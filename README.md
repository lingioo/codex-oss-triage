<div align="center">

# codex-oss-triage

**Turn an open-source backlog into Codex-ready, repository-grounded work briefs.**

[![CI](https://github.com/lingioo/codex-oss-triage/actions/workflows/ci.yml/badge.svg)](https://github.com/lingioo/codex-oss-triage/actions/workflows/ci.yml)
[![Node.js 20+](https://img.shields.io/badge/node-20%2B-3c873a)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Zero runtime dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)](package.json)

[Website](https://lingioo.github.io/codex-oss-triage/) · [Example output](examples/demo-output/index.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

<img src="https://raw.githubusercontent.com/lingioo/codex-oss-triage/main/docs/assets/preview.png" alt="codex-oss-triage homepage preview" width="100%">

</div>

---

Open-source maintainers do a lot of invisible work: reading long issue threads, deciding what matters, finding the files involved, and writing a task that a contributor — or a coding agent — can actually act on.

`codex-oss-triage` is a small, deterministic CLI that prepares that work. It reads a repository's open issues and pull requests, ranks them with an explainable heuristic, scans your local checkout for likely relevant files, and writes one Markdown brief per task. Each brief includes context, acceptance criteria, and a ready-to-paste Codex prompt.

It does **not** call an LLM, upload your source code, or modify your repository. It gives Codex better context; you keep the judgment.

## What it produces

```text
triage/
├── index.md            # ranked queue with links to every brief
├── issue-98.md         # one repo-grounded brief per issue
├── pr-104.md           # pull requests get review-focused briefs
└── report.json         # stable, machine-readable v1 report
```

See a complete generated example in [`examples/demo-output/`](examples/demo-output/index.md).

Each brief contains:

- **Why it surfaced** — the exact age, label, reaction, and discussion signals behind its score.
- **Likely files** — the best local matches with the tokens that matched.
- **Original report excerpt** — enough context to orient without copying the whole thread.
- **Acceptance criteria** — type-aware checkboxes for bugs, security, docs, features, maintenance, and PR review.
- **Suggested Codex prompt** — a self-contained prompt that points Codex at the repository and the likely files.

## Quick start

Requires **Node.js 20 or newer**. There are no runtime dependencies.

```bash
git clone https://github.com/lingioo/codex-oss-triage.git
cd codex-oss-triage

# Point it at the checkout you want to index, plus the GitHub repository whose backlog you want.
node bin/codex-oss-triage.js \
  --repo owner/project \
  --local /path/to/owner-project \
  --out /path/to/owner-project/triage
```

Or install the command from the checkout:

```bash
npm install -g .
codex-oss-triage --repo owner/project --local /path/to/project
```

For a public repository, no token is required. GitHub's unauthenticated API allows 60 requests per hour; set `GITHUB_TOKEN` (or pass `--token`) for a higher limit or private repositories.

```bash
GITHUB_TOKEN=ghp_... codex-oss-triage --repo owner/project --local . --limit 15
```

### Try it offline

The repository ships a deterministic demo fixture, so you can see the complete output without calling GitHub:

```bash
npm run demo
```

This regenerates [`examples/demo-output/`](examples/demo-output/index.md) from [`examples/sample-issues.json`](examples/sample-issues.json).

## Usage

```text
codex-oss-triage --repo owner/name [options]

  -r, --repo <owner/name>   GitHub repository (owner/name or github.com URL)
      --token <token>       GitHub token (default: GITHUB_TOKEN or GH_TOKEN)
  -l, --local <path>        Local checkout to index (default: current directory)
  -o, --out <directory>     Output directory (default: triage)
      --limit <number>      Maximum items to include; 0 means all (default: 20)
      --min-score <number>  Minimum priority score from 0 to 100 (default: 0)
      --issues-only         Exclude pull requests
      --prs-only            Exclude issues
      --format <mode>       md, json, or both (default: both)
  -i, --input <file>        Read a GitHub issues JSON fixture instead of the API
  -c, --config <file>       JSON file with custom scoring weights
      --max-pages <number>  Maximum GitHub issue pages to scan (default: 5)
  -h, --help                Show help
  -v, --version             Print the version
```

### Common recipes

```bash
# Review-ready pull requests only, highest priority first
codex-oss-triage --repo owner/project --local . --prs-only --limit 10

# Ignore low-priority chatter
codex-oss-triage --repo owner/project --local . --min-score 45

# Produce only a machine-readable report for another tool
codex-oss-triage --repo owner/project --local . --format json

# Work from a saved GitHub API response (air-gapped or repeatable demos)
codex-oss-triage --repo owner/project --local . --input issues.json --out triage

# Apply project-specific weights
codex-oss-triage --repo owner/project --local . --config examples/triage.config.json
```

## How scoring works

Scores are intentionally transparent; they are not a prediction model. Each brief shows every signal and its point value.

| Signal | Points |
| --- | ---: |
| Security issue | +25 |
| Bug / regression | +12 |
| Feature request | +5 |
| Docs or maintenance | +4 |
| Critical / blocker label | +18 |
| High-priority label | +10 |
| Confirmed / reproduced | +4 |
| Help wanted | +4 |
| Needs triage | +5 |
| Breaking-change label | +8 |
| Open age | up to +30 (about 1 point per 6 days) |
| Reactions | up to +10 |
| Comments | up to +6 |
| Open PR / review requested / needs review | +8 / +8 / +6 |
| Draft PR | −15 |
| No assignee on an issue | +4 |

Scores are clamped to 0–100 and grouped into `critical` (75+), `high` (55–74), `medium` (35–54), and `low` (<35).

### Custom weights

Pass `--config` with a JSON file to override any subset of weights:

```json
{
  "weights": {
    "security": 35,
    "bug": 15,
    "ageMax": 20,
    "reactionsMax": 12,
    "draftPr": -10
  }
}
```

Missing keys keep their defaults. The effective weights are written to `report.json` so a score can always be reproduced. Invalid keys, non-numeric values, and negative values for non-`draftPr` weights produce a clear error. See [`examples/triage.config.json`](examples/triage.config.json) for a ready-to-copy file.

### Likely-file matching

The local checkout is indexed with a small lexical IDF scorer. It looks at file paths and text previews, skips dependency/build/VCS folders and binary files, and weights:

1. explicit path mentions found in the issue text,
2. matches in file paths,
3. matches in file contents,
4. title and label terms more strongly than body terms.

For code-centric work (bugs, security, features, maintenance, and PR review), prose-heavy documentation files are downweighted unless the report explicitly names them, so a chatty README does not crowd out the implementation file.

Matching is deliberately local and deterministic. It works best when issue authors mention concrete files, symbols, or error messages, and it tells Codex to locate files itself when no strong match exists.

## Use it as a GitHub Action

The repository root is a composite action. It runs the CLI against the checked-out repository, defaults the token to `github.token`, and uploads the generated directory as an artifact:

```yaml
name: Weekly triage

on:
  schedule:
    - cron: '0 8 * * 1'
  workflow_dispatch:

permissions:
  contents: read

jobs:
  triage:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: lingioo/codex-oss-triage@v0.2.0
        with:
          repo: ${{ github.repository }}
          local: .
          out: triage
          limit: 20
          config: .github/triage.config.json   # optional
          upload-artifact: 'true'
```

Set `include-prs: 'false'` to skip pull requests, `min-score` to filter low-priority items, or `artifact-name` to change the uploaded artifact name.

## Use it as a library

```js
import { buildReport, writeReport } from 'codex-oss-triage';

const report = await buildReport({
  repo: 'owner/project',
  localRoot: '/path/to/checkout',
  limit: 10,
  includePrs: true,
});

await writeReport(report, { outDir: 'triage', format: 'both' });
```

The CLI is a thin wrapper around this API. See [`src/index.js`](src/index.js) for exports.

## Privacy and safety

- Source indexing happens locally. Only the issue list is requested from GitHub.
- Nothing is sent to an LLM by this tool. Generated prompts are files on disk; you decide what to paste into Codex.
- Generated briefs contain issue text and repository paths. Review `triage/` before committing or sharing it, and do not commit tokens.
- `--token` is read only by the local process and is never written to the report.
- Security issues may contain sensitive details. Keep generated briefs private until the issue is handled.

## Status and roadmap

`v0.2.0` adds custom scoring weights, a published JSON Schema for `report.json`, and a composite GitHub Action. The project includes GitHub issues/PRs, deterministic scoring, local file matching, Markdown/JSON output, offline fixtures, and 37 tests. Planned next steps are tracked in [ROADMAP.md](ROADMAP.md):

- more source adapters (GitLab, Gitea, Jira),
- optional review-history signals and label aliases,
- configurable file-matching weights,
- a scheduled artifact example for the GitHub Action.

Feature requests and bug reports are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © 2026 lingioo
