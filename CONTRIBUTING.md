# Contributing to codex-oss-triage

Thanks for considering a contribution. This project is intentionally small, dependency-free, and easy to audit. Bug reports, docs fixes, fixtures, and focused pull requests are welcome.

## Ground rules

- Be respectful and constructive. See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
- Open an issue before a large architectural change so the approach can be discussed first.
- Keep runtime dependencies at zero unless there is a compelling reason; the project targets Node.js 20+ built-ins only.
- Do not include real tokens, private issue content, or personal data in fixtures, screenshots, or logs.

## Development setup

```bash
git clone https://github.com/lingioo/codex-oss-triage.git
cd codex-oss-triage
node --version   # 20 or newer
npm test
npm run lint
npm run demo
```

There is no install step because the project has no runtime or development dependencies.

## Making a change

1. Fork the repository and create a topic branch.
2. Add or update a test in `test/` for behavior changes.
3. Keep the change focused; avoid unrelated formatting churn.
4. Update `README.md` and `CHANGELOG.md` when user-facing behavior changes.
5. Run `npm test`, `npm run lint`, and `npm run demo` before opening a pull request.
6. Describe the problem, the approach, and the verification commands in the pull request.

## Good first contributions

- Add a fixture that reproduces a scoring or file-matching edge case.
- Improve an error message without changing exit codes.
- Add a docs example showing a complete issue → brief → Codex workflow.
- Suggest a source adapter design in an issue before implementing it.
- Improve accessibility or clarity of the docs site in `docs/`.

## Adding a CLI option

CLI options should:

- be documented in `--help` and the README options table,
- have a validation test in `test/cli.test.js`,
- keep the default behavior backwards compatible,
- have no network side effects unless the option explicitly requests them.

## Commit messages

Short imperative subjects are preferred, for example:

```text
Add JSON-only output mode
Fix Windows path normalization in file matching
Docs: clarify offline fixture usage
```

## Reporting security issues

Do not open a public issue for a vulnerability. Follow [SECURITY.md](SECURITY.md).
