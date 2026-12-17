# Security Policy

## Supported versions

Security fixes are applied to the latest released version on the `main` branch.

| Version | Supported |
| --- | --- |
| 0.2.x | Yes |

## Reporting a vulnerability

Please do not open a public issue for a security problem. Use GitHub's private vulnerability reporting feature on this repository:

1. Open the repository's **Security** tab.
2. Choose **Report a vulnerability**.
3. Include the affected version, a minimal reproduction, and the potential impact.

If private reporting is unavailable, open a minimal issue asking the maintainer for a private contact channel without including exploit details.

## Scope

Useful reports include:

- token leakage through error messages or generated artifacts,
- unsafe handling of untrusted issue text in generated Markdown,
- path traversal or unintended file access in local scanning,
- command injection or unexpected code execution in the CLI or library.

This tool reads issue text and local files and writes Markdown/JSON. Findings should explain how attacker-controlled issue content or repository content crosses a trust boundary.

## What to expect

The maintainer will acknowledge a report as soon as practical, coordinate a fix, and credit the reporter unless anonymity is requested. Please allow time for a patched release before public disclosure.
