# ADR-002: Default NVIDIA Models

**Status:** Accepted
**Date:** 2026-11-13
**Owner decision:** Tutor uses Nemotron 3.5 Super VL; Scorer uses Nemotron 3.5 Lightning.

## Context

The app uses separate learner-supplied NVIDIA API keys and distinct Tutor and Scorer roles. The Scorer must use low-temperature settings, a fixed rubric, strict schema validation, and no Tutor conversation context.

## Decision

- **Tutor default:** NVIDIA Nemotron 3.5 Super VL 120B A12B.
- **Scorer default:** NVIDIA Nemotron 3.5 Lightning 30B A3B.
- Both defaults remain selectable in Settings; each role retains its own key and usage controls.
- The official catalog slugs are `nvidia/nemotron-3.5-super-vl-120b-a12b` and `nvidia/nemotron-3.5-lightning-30b-a3b`. The AI service task must verify the exact inference request identifiers and current API behavior against NVIDIA's API documentation before implementation.
- Scoring uses the app's required low-temperature configuration even though the model cards list temperature 1.0 as their general recommended sampling setting. Every response is validated against the shared score schema; invalid output is rejected and follows the planned single repair retry.

## Rationale

The Owner selected Super VL for the learner-facing Tutor and Lightning for the Scorer. NVIDIA describes Super VL as supporting coding, tool use, and vision-language work, and Lightning as a fast text model for agentic workflows and structured-output training.

## Sources checked

- [Nemotron 3.5 Super VL 120B A12B](https://build.nvidia.com/nvidia/nemotron-3.5-super-vl-120b-a12b)
- [Nemotron 3.5 Lightning 30B A3B](https://build.nvidia.com/nvidia/nemotron-3.5-lightning-30b-a3b)
- [NVIDIA Build model catalog](https://build.nvidia.com/explore/discover)

## Consequences

- Keep model display names and API identifiers separate in the service configuration.
- Do not infer JSON reliability from training claims; validate with a calibration set and schema tests.
- Model availability, pricing, trial terms, and API limits must be rechecked before release.
