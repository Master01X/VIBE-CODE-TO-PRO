# X-11: Configure and verify Windows installer packaging

## Goal

Meet the existing Definition-of-Done requirement for a Windows installer without
adding product features.

## Scope

- Review the repository's Electron version, build output, and supported Windows
  packaging options; choose the smallest compatible solution.
- Add the required packaging dependency/configuration and a documented command
  to produce the installer from a clean checkout.
- Verify installer creation, installation, and app launch on Windows.
- Add or update focused automated checks for the packaging configuration where
  feasible; do not weaken existing CI, lint, type, or security checks.
- Document exact commands, produced artifact, and verification evidence.
- Keep the change to one task and within the repository's 800 changed-line
  threshold unless a written waiver is recorded.

## Constraints

- Windows-only and local-first; do not add remote runtime content or network
  behavior to the product.
- Do not add credentials or use demo keys.
- No installer verification may be claimed from a development build alone.
- If signing or another owner-controlled prerequisite blocks verification, record
  the exact blocker and continue with all unblocked packaging checks.
- Use `apps/desktop/installer-assets/app-logo.png` for the installer icon only.
  Do not render it in the runtime app or set it as the Electron window icon. If
  the chosen packager requires an ICO file, derive it from this source asset.

## Acceptance

- A clean checkout can build the installer using documented commands.
- The installer can be installed and the installed app starts.
- Existing required checks pass without being skipped or weakened.
- The task board and handoff record the artifact and results.
