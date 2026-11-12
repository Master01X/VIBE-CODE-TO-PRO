# Owner task: protect `main`

**Status:** The Owner authorized implementation to proceed without branch protection. This is future setup guidance, not an active implementation blocker. Repository visibility has not been changed.

The app build plan recommends that `main` require pull requests and passing status checks, and block force-pushes. GitHub returned HTTP 403 while checking branch protection for this private repository because the current account plan does not support this setting.

## Keep the repository private

Do not make the repository public to work around this restriction. Upgrade the account or organization plan that owns `Master01X/VIBE-CODE-TO-PRO` to a plan that supports branch protection for private repositories.

## Configure the rule

1. Open `https://github.com/Master01X/VIBE-CODE-TO-PRO/settings/branches`.
2. Select **Add branch protection rule**.
3. Set **Branch name pattern** to `main`.
4. Enable **Require a pull request before merging**.
5. Enable **Require status checks to pass before merging** after the M0-01 Windows CI workflow exists; select the required lint, typecheck, unit-test, build, and applicable end-to-end checks.
6. Prevent force-pushes and branch deletion. Keep administrators subject to the rule if the account UI offers that setting.
7. Save the rule.

The required check names do not exist yet because the app CI is part of M0-01. Do not invent check names; configure them after the workflow has run once.

## Verify

After upgrading and saving the rule, run this read-only check from an authenticated GitHub CLI:

```powershell
gh api repos/Master01X/VIBE-CODE-TO-PRO/branches/main/protection
```

Confirm the response shows pull-request reviews, required status checks (once CI exists), and force-pushes disabled. Tell the implementation agent when this is complete so the strict workflow can continue.
