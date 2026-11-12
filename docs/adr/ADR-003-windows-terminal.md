# ADR-003: Windows Terminal

**Status:** Accepted
**Date:** 2026-11-13
**Owner decision:** PowerShell by default; include Git Bash equivalents where useful.

## Context

The first release targets Windows 10/11, and terminal lessons must be understandable without requiring WSL.

## Options

- PowerShell by default, with Git Bash equivalents for portable Git examples.
- Git Bash by default, with PowerShell equivalents.
- PowerShell only.

## Decision

Use PowerShell as the default terminal experience and in Windows instructions. Include Git Bash equivalents where they materially help. WSL is not required.

## Consequences

- Commands and scripts must work on Windows PowerShell.
- Sandbox path handling must use platform-safe APIs and enforce the approved workspace boundary.
