# X-09: M0 Secret Exposure Audit

**Milestone:** M0 · **Lane:** Security · **Owner:** GitHub Copilot (Lead) · **State:** Done

**Depends on:** M0-11a, M0-11b, M0-11c, M0-12, X-03

## Goal

Verify that real API keys cannot leak through the M0 app's renderer boundary,
logs, local persistence, backup/export, errors, or Git workflow before the
Owner-authorized real-key demo.

## Scope

- Key vault storage and key-setting/test IPC.
- Main/preload/renderer boundaries and safe provider errors.
- Tutor and Scorer requests, logs, database records, and usage data.
- Backup/export/import allowlists, redaction, and failure handling.
- Secret scanning and staged-file handling.

## Hard limits

- Read repository source and tests only; do not inspect environment variables
  or any `.env*` file, including the demo file.
- Do not print, copy, summarize, or write any key/token value.
- Do not run real provider requests or the real-key demo during the audit.
- Report concrete source evidence and limitations. Fix findings in separate,
  tested PRs before the real-key demo.

## Acceptance

- Read-only review of merged M0/X-03 source found no vulnerabilities.
- Limitations: no environment files, actual keys, provider requests, Git
  history, or actual stored credentials were inspected. The runtime
  key-to-file comparison remains a prerequisite within M0-12 before the demo.
- The result and limitations are recorded in `docs/handoff/LEAD.md` and
  `docs/gates/m0-foundations.md`.
