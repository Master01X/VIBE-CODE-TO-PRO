# ADR-004: Practice Sandbox

**Status:** Accepted
**Date:** 2026-11-13
**Owner decision:** Workspace-confined real terminal/Git; guided simulation for risky lessons.

## Context

Terminal and Git skills transfer best when learners can practice real commands, but arbitrary host access or destructive practice would be unsafe.

## Decision

Real terminal and Git exercises may run only inside the learner's dedicated workspace. Risky lessons use guided simulations. Destructive commands require explicit confirmation. The sandbox must reject paths outside its workspace and must not silently fall back to unrestricted execution.

## Consequences

- Path confinement, command policy, and destructive-action confirmation require security tests before enabling real execution.
- Lessons without a safe, testable boundary remain simulated.
- The Owner must review the sandbox security gate before real terminal execution is enabled.
