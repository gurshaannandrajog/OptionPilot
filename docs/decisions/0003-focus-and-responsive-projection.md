# ADR 0003 Temporary focus and responsive projection

14 December 2026 · Selected design for owner review · Implementation pending

## Context

The local workspace has a temporary single-region expansion and a separate chart modal. The measured layout already stacks when usable space is limited.

## Decision

Represent focus and stacked presentation as session-local projections of saved normal state. Entity maximize temporarily uses all nine outer tiles and 54 inner cells with geometry edits disabled. Preserve chart-setting edits and accessible header restore controls. Preserve the chart expansion modal. Cancel stale gestures on context transitions.

## Alternatives and rationale

Persisting focus with coordinates could resume a view but couples templates and reload to a temporary layout. A separate mobile geometry store would extend scope and require conflict semantics. A projection lets responsive changes reuse the normal arrangement.

## Consequences

A single workspace can maximize one entity at a time, with other workspaces independent. Refresh clears temporary state. Basic tablet and phone behaviour remains a regression gate. Touch manipulation, advanced mobile configuration and cross-device sync remain deferred.

## Traceability

UAT-001–010 and UAT-020–024 refine this projection. Container queries reserve a title and settings control, then reveal direct actions by available width. The settings surface exposes the same actions at any width. A wrapping toolbar would vary the available height and reduce space for content. Workspace 2 projects a selected panel over the existing nine cells without saving the projected rectangle.

CR-006, CR-008, RQ-004–005, RQ-010, DQ-004–005, DQ-007–008, FR-117, NFR-022, NFR-025, UI-073, UI-NFR-13. See the [change register](../REQUIREMENTS_CHANGE_REGISTER.md), [increment specification](../increments/increment-00-ui.md) and [RTM](../increments/increment-00-workspace-traceability.md).
