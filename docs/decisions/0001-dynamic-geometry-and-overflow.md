# ADR 0001 Parameterized geometry and deterministic overflow

14 December 2026 · Selected design for owner review · Implementation pending

## Context

The local placement engine, pointer snapping, CSS and validation share a three-track assumption. The primary inner grid must cover six cells per outer tile across two subdivisions. Workspace 2 retains fixed bounds.

## Decision

Parameterize the existing rectangle primitives. Keep direct swaps and use a small occupancy matrix for variable inner tracks. Keep unaffected placements and use ordered greedy reflow, with candidate-count-bounded local search for applicable explicit edits. Preserve configured items, settings and preferred geometry when allowed resize overflow occurs. Restore deterministically and expose the result in preview and status.

## Alternatives and rationale

A separate grid framework would duplicate browser and storage integration. Full recursive packing could explore more solutions with less predictable cost. Rectangle scans remain adequate for fixed grids. Deterministic ordering and a search budget make rejection and overflow reproducible.

## Consequences

Some geometrically possible packings may remain unfilled. Bounds and validation must use the same dimensions as pointer and keyboard input. Capability minimums, orientation deadband and search budget require calibration. Preserve conversion rejection for ordinary edits that do not qualify for overflow.

## Traceability

CR-001–004, RQ-001–003, DQ-003, FR-059, FR-110–111, FR-116, UI-055–060, UI-067, UI-069–071. See the [change register](../REQUIREMENTS_CHANGE_REGISTER.md), [increment specification](../increments/increment-00-ui.md) and [RTM](../increments/increment-00-workspace-traceability.md).
