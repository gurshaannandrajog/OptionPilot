# Increment 0 Dynamic Workspace Requirements Traceability Matrix

OP-RTM-000 · Version 1.3 · 14 December 2026 · Final owner acceptance corrections

Sources are the [owner decisions](../REQUIREMENTS_CHANGE_REGISTER.md), [Platform SRS v3.3](../PLATFORM_SRS.md), [Increment 0 v1.4](increment-00-ui.md) and [planned checks](increment-00-workspace-test-plan.md). Historical and current results, workloads and gaps are recorded in [verification](../VERIFICATION.md). The owner completed WP-A through WP-J acceptance testing and supplied the final corrections below. Independent review and release approval remain separate.

## Canonical requirement trace

| Increment requirement | Change | Owner clarification | Platform requirement | Design component | Acceptance | Planned tests | Implementation status | Verification status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UI-022, UI-028 | CR-006 | RQ-004–005, DQ-004–005 | FR-052, FR-117 | Workspace focus and FinancialChart modal | AC-15 | WT-16, WT-18 | Implemented locally | Focus verified in integration and Edge; chart modal regression tracked in WT-18 |
| UI-043 | Compatibility | Carried forward | FR-063, NFR-023 | Calculator mounts and scenario storage | AC-08, AC-16 | WT-23 | Existing regression | Existing calculator regression passed in both routes |
| UI-054 | CR-005 | RQ-007, DQ-002 | FR-109, FR-118 | AssetWorkspace page coordinator | AC-02, AC-14 | WT-13, WT-25 | Implemented locally | Page integration and Overview Edge smoke; page-by-page manual acceptance pending |
| UI-055 | CR-001, CR-002 | RQ-001, DQ-005 | FR-059, FR-110, FR-117 | Parameterized geometry and tracks | AC-11 | WT-01–03, WT-27 | Implemented locally | Geometry, property cases and Edge fit passed |
| UI-056 | CR-001, CR-008 | RQ-010, DQ-007 | FR-059, NFR-022 | Gesture controller and GridControls | AC-03, AC-11, AC-17 | WT-04–05, WT-17, WT-24 | Implemented locally | Keyboard, occupied-target preview, resize, Escape and lock verified; stale-track boundary partially verified |
| UI-057 | CR-003, CR-004 | DQ-001, DQ-003 | FR-113, FR-116 | Catalogue and overflow inventory | AC-13 | WT-06, WT-11–12 | Implemented locally | Existing catalogue controls and retained-item inventory tested in part |
| UI-058 | CR-003, CR-004 | RQ-002, DQ-001 | FR-104, FR-110 | Grid, List and Strip projections | AC-13 | WT-10–11 | Implemented locally | Grid and List verified; dense Strip and all-entity mode combinations pending |
| UI-059 | CR-001, CR-007 | RQ-009, DQ-001 | FR-111 | Linked graph action and renderer adapter | AC-12 | WT-09 | Existing regression | Linked drag source retention verified in Edge |
| UI-060 | CR-002, CR-003 | RQ-003, DQ-001, DQ-003 | FR-110–111, FR-116 | Conversion and capability policy | AC-12 | WT-09, WT-12 | Implemented locally | Existing conversion geometry retained; dynamic no-new-overflow conversion paths checked in part |
| UI-061 | CR-005 | RQ-011, DQ-002 | FR-112 | Independent information configuration and view | AC-14 | WT-13, WT-15, WT-26 | Implemented locally | Independent state and Edge Workspace 2 swap verified |
| UI-062 | CR-005 | RQ-008, DQ-006 | FR-114 | Dashboard and workspace snapshots | AC-16 | WT-19–21, WT-28 | Implemented locally | Workspace load and dashboard reset verified; complete named dashboard round trip pending |
| UI-063 | CR-005, CR-007 | RQ-008–009, DQ-006 | FR-114–115 | Chart templates and instance-targeted settings | AC-04, AC-16 | WT-17–20 | Implemented locally | Single-chart load and setting isolation verified |
| UI-064 | CR-005 | RQ-008, DQ-006 | FR-114 | Template namespaces and directories | AC-16 | WT-19–20, WT-22 | Implemented locally | Existing namespace, directory and malformed-record tests plus scoped workspace loading |
| UI-065 | CR-005, CR-007 | RQ-007, RQ-009, DQ-001–002 | FR-115, FR-118 | Instance chart synchronization and lifecycle | AC-04, AC-14 | WT-14, WT-28–29 | Implemented locally | Instance configuration isolation verified; full timestamp synchronization matrix pending |
| UI-066 | CR-008, CR-009 | RQ-010, DQ-007 | NFR-015, NFR-024 | Existing shared theme tokens and headings | AC-07, AC-09 | WT-25–26 | Existing regression | Theme regression and desktop heading styling verified in part |
| UI-067 | CR-001, CR-002 | RQ-002, DQ-003 | FR-059, FR-110, FR-116 | Swap, compaction, candidate revision and rollback | AC-11, AC-12 | WT-02, WT-05–06, WT-09, WT-24, WT-27 | Implemented locally | Swap, compaction and rollback unit and Edge checks passed |
| UI-068 | CR-003, CR-007 | RQ-009, DQ-001, DQ-004 | FR-115 | Standalone graph and attached indicator commands | AC-04, AC-14 | WT-14, WT-18 | Implemented locally | Standalone DMI geometry and timeframe and attached-pane tests passed |
| UI-069 | CR-002, CR-007, CR-008 | RQ-001, RQ-003, RQ-010, DQ-007 | FR-059, FR-110, NFR-025 | Capability minimums, track revisions and geometry | AC-11, AC-17 | WT-02–04, WT-25, WT-27, WT-30 | Implemented locally | Mixed capability geometry and adaptive selection verified; physical graph dimensions still provisional |
| UI-070 | CR-002, CR-003 | RQ-002, DQ-003 | FR-116 | Resize reflow, overflow access and notice preference | AC-12 | WT-06–09, WT-27, WT-30 | Implemented locally | Unit restoration and integration overflow/suppression verified; transient status covered in Edge in part |
| UI-071 | CR-003, CR-005 | RQ-007, DQ-001 | FR-110 | Configured items and identity validator | AC-13 | WT-10–12, WT-27–28 | Implemented locally | 0/1 and 54/55 model cases passed with synthetic definitions and repeat graphs; full 54-item mode rendering pending |
| UI-072 | CR-005 | RQ-006–007, RQ-011, DQ-001–002 | FR-118 | Scoped commands and dual composition | AC-14 | WT-13–15, WT-28 | Implemented locally | 1A/1B isolation and empty 1B verified in integration and Edge |
| UI-073 | CR-006 | RQ-004–005, DQ-004–005 | FR-117 | Session focus state and normal layout | AC-15 | WT-16–17, WT-19, WT-28 | Implemented locally | Entity focus, geometry protection, chart edits, restore and refresh verified |
| UI-074 | CR-005 | RQ-008, DQ-006 | FR-114 | Destination validation and atomic load | AC-16 | WT-20, WT-22, WT-28 | Implemented locally | Compatible workspace load and rejected write verified; remaining template-kind combinations pending |
| UI-075 | CR-002, CR-005 | RQ-008, RQ-011, DQ-006 | FR-114, NFR-023 | v1 decoder, projection and v2 repository | AC-16 | WT-21–23, WT-28 | Implemented locally | v1 migration, repeat reads, malformed recovery, write failure and calculator isolation verified |
| UI-076 | CR-007, CR-010 | RQ-009, DQ-004 | FR-108, FR-115, FR-117, NFR-007 | Graph container and demo renderer contract | AC-15, AC-17 | WT-18, WT-29 | Implemented locally | Demo chart regression and measured lifecycle evidence; broad renderer validation pending |
| UI-NFR-01 | CR-008 | RQ-010, DQ-007 | NFR-014 | Responsive projection | AC-09, AC-17 | WT-25–26 | Implemented locally | Basic desktop, tablet and phone emulation checked |
| UI-NFR-02, UI-NFR-08 | Compatibility | Carried forward | FR-063, NFR-023 | Calculator formulas, scenario keys and migrations | AC-08, AC-16 | WT-23 | Existing regression | All existing calculator and scenario tests retained and passed |
| UI-NFR-03, UI-NFR-11 | Compatibility | Carried forward | FR-104, FR-108, NFR-007, NFR-023 | Demo isolation and presentation boundary | AC-06 | WT-18, WT-31 | Existing regression | Demo labels, empty mode and calculator isolation carried forward; no new market integration |
| UI-NFR-04, UI-NFR-05 | CR-006, CR-008 | RQ-005, RQ-010, DQ-007 | NFR-013, NFR-022 | Labels, focus and accessible layout controls | AC-09, AC-15, AC-17 | WT-16, WT-18, WT-24, WT-26 | Implemented locally | Keyboard controls and focus partially verified; assistive-technology audit pending |
| UI-NFR-06 | CR-007, CR-008 | RQ-003, RQ-009, RQ-010 | NFR-022, NFR-025 | Capability floor and chart surface | AC-09, AC-17 | WT-02, WT-25, WT-29 | Implemented locally | Chart geometry partially verified; dense readability calibration pending |
| UI-NFR-07 | CR-005 | RQ-008, DQ-006 | FR-114, NFR-023 | Versioned last-used and template storage | AC-07, AC-16 | WT-19–23 | Implemented locally | Versioned persistence and recovery tests passed |
| UI-NFR-09, UI-NFR-10, UI-NFR-12 | Compatibility | Carried forward | FR-108, NFR-007, NFR-023 | Production build, offline demo and static routing | AC-06, AC-10 | WT-31 | Existing regression | Full test and production build passed; local preview used |
| UI-NFR-13 | CR-008 | RQ-010, DQ-007–008 | NFR-014, NFR-025 | Measured desktop and narrow stack | AC-17 | WT-25–26 | Implemented locally | Measured desktop, sidebar, native 125% zoom and basic narrow stacking checked |
| UI-NFR-14 | CR-007, CR-008 | RQ-003, RQ-009, RQ-010 | NFR-007, NFR-025 | Geometry timing, paint timing and chart lifecycle | AC-17 | WT-29–30 | Implemented locally | Measured in Edge; geometry target met in sampled runs and painted preview target unmet |

CR-009 broader visual refinement, CR-010 specialized formats and CR-011 proposed Increment 1A research are maintained in the register and roadmap. No implementation or verification is scheduled for those deferred items in the dynamic refinement.

## Specification reconciliation

The [owner-approved UAT crosswalk](../REQUIREMENTS_CHANGE_REGISTER.md#final-desktop-acceptance-refinement) identifies the existing canonical requirements for all 38 clarifications. The [test plan](increment-00-workspace-test-plan.md#planned-checks) links the acceptance groups to checks UX-01 through UX-06. Implementation evidence and gaps are recorded in the [verification report](../VERIFICATION.md).

| Refinement group | Implemented surface | Verification boundary |
| --- | --- | --- |
| UAT-001–010 | Primary headers, entity settings, catalogue, geometry, focus and workspace recovery | UX-01 covers stacked and fitted headers, gestures, locking and representative catalogue paths. |
| UAT-011–019 | Entity period overrides, consolidated chart options, horizontal viewport and supported primary price scale | UX-02 covers deterministic inheritance and stored horizontal viewport. Unverified scale cases are listed in the verification report. |
| UAT-020–024 | Workspace 2 panel focus, compact geometry controls, period preference and persisted visibility | UX-03 covers nine-cell projection, restore, hide and independent state. Period preferences are metadata for planned analyses. |
| UAT-025–030 | Dashboard, workspace and chart named layouts | UX-04 covers active save, dirty switches, opt-in autosave, scope invalidation and validated legacy/cross-page loads. |
| UAT-031–034 | Compact content, preview isolation and browser performance | UX-05 measures changed candidates, paint and chart resource lifetime. Paint targets and sample gaps are reported separately. |
| UAT-035–038 | Test-first evidence, automated regressions and basic responsive Edge verification | UX-06 records the tested build and compatibility. Independent review and owner acceptance remain separate. |

| Owner correction | Requirement trace | Acceptance check |
| --- | --- | --- |
| UAT-039 | FR-059, NFR-022, UI-056 | Verify collapsed defaults, independent native disclosure, keyboard operation and current summaries in Edge and the UI regression. |
| UAT-040 | FR-059, FR-116, NFR-022, UI-056, UI-067 | Exercise a valid move and resize, disabled bounds, a rejected in-bounds request and layout locking. Check both themes. |
| UAT-041 | FR-105, FR-114, UI-062–064 | Check visible scope and active name at both header levels, including narrow width and native zoom. Save and restore named layouts. |
| UAT-042 | FR-059, UI-056 | Compare the preview rectangle with saved geometry after a move and resize on the outer grid and Workspace 2. |
| UAT-043 | FR-114, UI-062–064 | Owner-verified and closed. Retain the existing dashboard save path and run its browser regression. |

## Independent audit remediation coverage

The [defect register](increment-00-audit-remediation.md) preserves the Antigravity reproductions and records the canonical mappings. Claims below refer to the local production build and the [remediation verification evidence](../VERIFICATION.md#increment-0-independent-audit-remediation).

| Findings and requirements | Observed coverage |
| --- | --- |
| AUD-001 · UAT-017–019, UI-068, FR-115 | Parser and restoration checks cover malformed bounds, history changes and supported regular ranges. Edge verified actual candlestick drawing and historical restore in all three scale modes. Logarithmic and percentage axes restore with automatic vertical scaling. |
| AUD-002 · UAT-007, UAT-009, UAT-011–012, UAT-035, WT-22/24/28 | Same-tick regression covers chart type, item and entity timeframes, presentation, consecutive geometry edits, visibility, lock and Workspace 1B. Existing quota and atomic-rejection checks and Edge preview, cancellation and overflow interactions passed. |
| AUD-003 · UI-057–060, UI-070–071, AC-12–13 | List and Strip catalogue, duplicate and linked-menu additions restore to Grid. Tests cover full capacity, better fit at minimum size and retained preferred geometry, IDs, order and settings. Edge checked 54-item Strip scrolling and reordering. |
| AUD-004 · UI-063–065, UAT-011–012, UAT-015, UAT-025–030 | Chart template save captures the displayed interval. Reset preserves follow or explicit override. Named load applies its stored timeframe to one chart. Tested across refresh and later entity changes. Workspace associations, dirty replacement and legacy storage checks remained green. |
| AUD-005 · UAT-033–034, UAT-038, UI-NFR-14 | All 12 controlled Grid repetitions passed provisional p95 targets with 108 matched paints each and zero unintended cancellations. Headless Edge measures browser paint. |
| AUD-006–008 · UAT-017, UAT-040, UI-028, UI-056, UI-NFR-01 | Edge checked geometry feedback within the current surface, stacked arrows and scale behavior. Tests synchronize lazy chart resolution inside React `act`. The chart pan bound uses the plotted history. |
| Remaining UAT-019, UAT-039–043, WT-29 | Edge verified cross-interval range and timestamp-based crosshairs, workspace isolation, and ten repeated lifecycle cycles in each category. The production smoke verified the owner corrections, including the already-accepted dashboard save. |

Physical touch, assistive technology, additional engines and Cloudflare-hosted refresh are pending or outside this local evidence. No later analytical or live-feed requirements are claimed as verified.

- **Superseded wording** · FR-059, FR-110, UI-055 and UI-058 previously gave the primary inner grids fixed 3 × 3 bounds or a nine-visible-item limit. Dynamic capacity and the configured cap replace those clauses. Workspace 2 retains its fixed 3 × 3 requirement under FR-112 and UI-061.
- **Modified scope** · FR-114 and UI-062–065 extend template and synchronization scope. UI-054 and UI-061 describe the two-instance page composition. UI-060 and UI-067 retain rejection for unsafe ordinary edits and recognize the resize-only exception. NFR-025 and UI-NFR-13 prioritize desktop interaction and retain basic stacking.
- **New IDs** · FR-116–118 define resize overflow, focus and primary instances. UI-069–076 give increment-level behaviours. UI-NFR-14 adds planned performance measurement. AC-11–17 add acceptance conditions. Legacy calculator and chart requirements retain their present IDs and regression scope.

## Owner-supplied grouped workspace concept crosswalk

The owner supplied these concept groups in the implementation brief. The ranges recover conceptual traceability. They do not establish the original wording or exact item-level order. Canonical requirements and recorded RQ/DQ decisions govern conflicting earlier concepts.

| Draft range | Recovered scope | Canonical requirements and clarifications | Planned checks |
| --- | --- | --- | --- |
| WR-001–007 | 3 × 3 outer geometry, rectangular orientation, six-cell capacity, adaptive subdivision, limits, minimums and collisions | FR-059, FR-110, UI-055, UI-067, UI-069, UI-071, RQ-001–003, DQ-001, DQ-003 | WT-01–06, WT-10, WT-12, WT-27 |
| WR-008–014 | Presentation, direct manipulation, order, rollback, overflow, stable identity and accessibility | FR-059, FR-110–111, FR-116, UI-056–060, UI-067, UI-070–071, UI-NFR-05, RQ-002, DQ-001, DQ-003 | WT-04–12, WT-24, WT-27–28 |
| WR-015–020 | Entity focus, minimize, header restore, normal geometry and chart expansion | FR-117, UI-022, UI-028, UI-073, RQ-004–005, DQ-004–005. In-section graph focus is deferred. | WT-16–19 |
| WR-021–026 | Workspaces 1A, empty 1B and independent 2, component reuse, isolation and repeated definitions | FR-112, FR-118, UI-054, UI-061, UI-065, UI-071–072, RQ-006–007, RQ-011, DQ-001–002 | WT-12–15, WT-28 |
| WR-027–032 | Three template scopes, scoped loads, persistence and migration | FR-114, UI-062–064, UI-074–075, RQ-008, DQ-006 | WT-19–23, WT-28 |
| WR-033–035 | Generic graph containers, existing demo charts and deferred specialized rendering | FR-108, FR-115, FR-117, UI-068, UI-076, RQ-009, DQ-004 | WT-14, WT-18, WT-29 |
| WR-NFR-001–010 | Responsive presentation, usability, reliability, maintainability, extensibility, calculator compatibility, accessibility, performance, integrity and testability | NFR-007–008, NFR-010, NFR-013–015, NFR-022–025, UI-NFR-01–14, UI-075–076, RQ-010, DQ-007–008 | WT-02–04, WT-13, WT-17–18, WT-21–31 |

All 31 planned checks remain in scope. Parameterized fixtures cover legal capacities, both subdivisions, configured-count boundaries, capability types, templates, scope isolation and device sizes. The property cases exercise geometry and state invariants with recorded seeds. Evidence and any deviations are recorded in [verification](../VERIFICATION.md).
