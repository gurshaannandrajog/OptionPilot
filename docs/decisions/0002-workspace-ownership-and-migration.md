# ADR 0002 Workspace ownership templates and migration

14 December 2026 · Selected design for owner review · Implementation pending

## Context

The local Workspace holds one page dashboard, including its information grid. A definition ID currently keys geometry and charts. Saved v1 dashboards and independent chart templates are already in use.

## Decision

Let the page coordinator own validated persistent state. Use stable workspace and item instance IDs and isolated scoped commands. Render both primary instances with one independent information workspace. Use separate complete dashboard, primary workspace and single chart snapshots. Validate the entire destination before cross-page load. Retain original v1 records and migrate to a versioned format, mapping legacy content to 1A and initializing empty 1B.

## Alternatives and rationale

Independent persistence writers could simplify local state but make atomic dashboard restore difficult. Definition-only IDs cannot represent two graph instances cleanly. An in-place rewrite makes rollback and corruption recovery harder than a versioned reader and staged writes.

## Consequences

Retain raw v1 content, validate migration before saving and keep calculator and theme keys independent. Repeated conversion is deterministic and idempotent. Changes made only after migration need explicit export or recovery if rolling back to a reader that only understands v1.

## Traceability

UAT-011–015 and UAT-025–030 extend this boundary. Persist entity periods and nullable item overrides as optional v2 fields so previous records remain valid. Preserve an older stored chart interval until an explicit follow or override is recorded. Keep named associations in separate records keyed by page, workspace and chart instance. A successful parent load clears its descendant associations. A single global current-template pointer would couple otherwise independent workspaces, and embedding named associations in snapshots would reactivate them when a parent is loaded. The separate records preserve independent working recovery and keep named autosave opt-in.

CR-003, CR-005, RQ-006–008, RQ-011, DQ-001, DQ-002, DQ-006, FR-110, FR-112, FR-114, FR-118, NFR-023, UI-061–064, UI-071–072, UI-074–075. See the [change register](../REQUIREMENTS_CHANGE_REGISTER.md), [increment specification](../increments/increment-00-ui.md) and [RTM](../increments/increment-00-workspace-traceability.md).
