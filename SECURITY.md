# Security Policy

## Supported versions

Silkdown is pre-1.0. Only the latest minor release receives security fixes.

| Version    | Supported |
| ---------- | --------- |
| Latest 0.x | Yes       |
| Older 0.x  | No        |

When 1.0 ships, this table will be updated to include the previous major.

## Reporting a vulnerability

**Do not open a public issue.** Use one of these private channels:

- GitHub: open a [private security advisory](https://github.com/magarcia/silkdown/security/advisories/new).
- Email: [newluxfero@gmail.com](mailto:newluxfero@gmail.com) with the subject line `silkdown security:`.

Please include:

- A description of the issue and its impact.
- Steps to reproduce (a minimal repro is the single most useful thing).
- The affected package(s) and version(s).
- Any known mitigations or workarounds.

## What to expect

- Acknowledgement within 72 hours.
- A triage decision within 7 days, including whether the report is in scope.
- Coordinated disclosure: a fix and advisory go out together once a patch is ready.

We aim to publish a fix within 30 days of confirming a high-severity issue. Lower-severity issues are batched into the next minor release.

## Scope

In scope:

- `@silkdown/core` and `@silkdown/react` (anything published to npm).
- The default URL policy in `@silkdown/core` (XSS via `javascript:`, `data:`, etc.).
- Decoration or widget code paths that could let untrusted Markdown escape sanitization.

Out of scope:

- The example app (`examples/vite-react`), the e2e harness, and other private workspace packages.
- CodeMirror itself — please report upstream issues to the [CodeMirror project](https://github.com/codemirror/dev).
- Vulnerabilities that require a malicious dependency already installed in the consumer's project.

## Credit

Researchers acting in good faith are credited in the advisory and release notes unless they ask to remain anonymous.
