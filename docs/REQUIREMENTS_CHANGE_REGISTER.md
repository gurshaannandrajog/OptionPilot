# OptionPilot Requirements Change Register

This living register records stakeholder requests, approved behavioural clarifications and engineering proposals. The design baseline is [Platform SRS v3.2](PLATFORM_SRS.md), [architecture v1.4](PLATFORM_ARCHITECTURE.md) and [Increment 0 v1.3](increments/increment-00-ui.md). The owner subsequently authorized WP-A–D for local implementation. See the [RTM](increments/increment-00-workspace-traceability.md) and [verification](VERIFICATION.md) for implemented scope, actual evidence and remaining gaps. Independent audit, owner acceptance and release approval remain separate.

Keep each `CR` identifier stable. As a request progresses, record clarification and owner decisions with dates, link the approved requirement IDs and revision, and add implementation and verification evidence. Acceptance considerations below are inputs to future test planning.

Reference documents include the [Platform SRS](PLATFORM_SRS.md), [Increment 0 specification](increments/increment-00-ui.md), [platform architecture](PLATFORM_ARCHITECTURE.md), [roadmap](ROADMAP.md) and [verification report](VERIFICATION.md).

## Owner-approved behavioural clarifications

The owner approved RQ-001 through RQ-011 at the behavioural requirements level on 11 December 2026. These decisions carry forward the six-inner-cells-per-outer-tile rule, zero-to-54 configured items per entity per primary workspace, Grid, scrollable vertical List and scrollable horizontal Strip presentation, direct drag, swap and resize, independent primary workspaces, and existing calculator behaviour and saved-data compatibility (FR-063, NFR-023).

| ID | Approved behaviour | Change-request trace |
| --- | --- | --- |
| RQ-001 | Automatically adapt inner subdivisions between 3 × 2 and 2 × 3. | [CR-002](#cr-002-dynamic-inner-grid-capacity) |
| RQ-002 | Retain excess items in non-destructive overflow when capacity decreases. | [CR-002](#cr-002-dynamic-inner-grid-capacity), [CR-003](#cr-003-revise-item-limits) |
| RQ-003 | Use capability-specific minimum item dimensions. | [CR-002](#cr-002-dynamic-inner-grid-capacity), [CR-003](#cr-003-revise-item-limits), [CR-007](#cr-007-separate-graph-containers-and-renderers) |
| RQ-004 | Maximising an entity temporarily occupies its entire current workspace. | [CR-006](#cr-006-container-focus-controls) |
| RQ-005 | Keep minimised entities accessible through compact restore buttons in the workspace header. | [CR-006](#cr-006-container-focus-controls) |
| RQ-006 | Workspace 1B initially contains empty configurable entities. | [CR-005](#cr-005-multiple-independent-primary-workspaces) |
| RQ-007 | Require two primary workspace instances in Increment 0 and keep the implementation extensible. | [CR-005](#cr-005-multiple-independent-primary-workspaces) |
| RQ-008 | Support complete dashboard templates and individual-workspace templates independently of chart templates. | [CR-005](#cr-005-multiple-independent-primary-workspaces) |
| RQ-009 | Use generic graph containers and preserve current demonstration charts. Defer final specialised visualization formats and chart-specific compact presentations. | [CR-007](#cr-007-separate-graph-containers-and-renderers), [CR-010](#cr-010-defer-final-graph-visualization-formats) |
| RQ-010 | Adapt to readable stacked sections on narrow screens while preserving desktop configurations. | [CR-008](#cr-008-responsiveness) |
| RQ-011 | Retain Workspace 2's existing independent 3 × 3 information grid. | [CR-005](#cr-005-multiple-independent-primary-workspaces) |

## Final owner decisions

Recorded 14 December 2026 from the owner's design and test-planning brief. These decisions refine the RQ scope and preserve all other RQ-001–011 obligations. The [traceability matrix](increments/increment-00-workspace-traceability.md) links them to the reconciled requirements and planned checks.

| ID | Owner decision and additional notes | Trace |
| --- | --- | --- |
| DQ-001 | Allow repeat graph instances with independent settings. Keep ordinary metric and market definitions unique within an entity, including conversions. The same definition can appear independently across workspaces. | CR-003, CR-005, RQ-007 |
| DQ-002 | Apply the reusable 1A and 1B composition to all applicable existing AssetWorkspace pages. Preserve page-specific catalogues and functions. | CR-005, RQ-006, RQ-007, RQ-011 |
| DQ-003 | The additional resize note supersedes the earlier reject-only choice for resizing. Permit explicit resizing and capacity reduction to retain displaced items when rearrangement and eligible compaction cannot fit them. Preview the change, show the overflow count, and explain committed overflow with OK and Do not show again. Attempt deterministic restoration as space becomes available. Suppression leaves overflow status and access available. Preserve all retained items and settings. Ordinary moves and conversions reject unsafe placement unless an explicitly approved resize-overflow policy applies. | CR-002, CR-003, RQ-002, RQ-003 |
| DQ-004 | Preserve the existing individual chart expansion modal. Defer in-section individual graph maximization. | CR-006, CR-007, RQ-009 |
| DQ-005 | Entity maximize temporarily uses nine outer tiles and 54 inner cells. Chart settings remain editable and geometry editing is disabled. Restore the preceding normal geometry. Focus is session-local and ends on refresh. | CR-006, RQ-004, RQ-005 |
| DQ-006 | Permit fully validated, compatible cross-page templates. Incompatible loads leave the destination intact. | CR-005, RQ-008 |
| DQ-007 | Desktop interaction is the acceptance priority. Preserve basic responsive stacking, navigation and scrolling. Defer advanced mobile layout configuration and touch drag or resize. | CR-008, RQ-010 |
| DQ-008 | Defer cross-device behaviour. Responsive layout adapts on the current device. Browser-local configuration has no synchronization between physical devices. | CR-005, CR-008, RQ-010 |

## CR-001 Remove orientation restrictions

- **Recorded and status** · 11 December 2026. Stakeholder requirement captured. Reconciled for Increment 0.
- **Description and motivation** · Metric Cards, Graphs and Markets must each support valid rectangular placements in the outer 3 × 3 workspace, without entity-specific horizontal or vertical restrictions. Preserve drag, swap and resize so users can rearrange each region freely.
- **Affected requirements and documents** · Platform SRS FR-059, FR-110. Increment 0 UI-055–056, UI-067. Platform architecture §4.1.
- **Dependencies and open questions** · Coordinate with CR-002 and CR-008. Clarify how valid placements interact with reset defaults and responsive rendering.
- **Acceptance considerations** · Exercise wide, tall and square allocations for each entity. Verify valid drag, swap and resize, and rejection of out-of-bounds or overlapping placements.
- **Implementation and verification** · Implemented locally. Fixed-grid placement, browser swap and corner resize checks passed.

## CR-002 Dynamic inner grid capacity

- **Recorded and status** · 11 December 2026. Behaviour clarified and approved in RQ-001, RQ-002 and RQ-003. Reconciled for Increment 0.
- **Description and motivation** · Replace the fixed inner grid with a shared capacity model for Metric Cards, Graphs and Markets that grows with their allocated footprint. Capacity = 6 × outer width × outer height, with dimensions measured in outer tiles. Valid capacities are 6, 12, 18, 24, 36 and 54 cells.
- **Affected requirements and documents** · Platform SRS FR-059, FR-110–111, FR-114. Increment 0 UI-055, UI-058, UI-060, UI-062, UI-064. Platform architecture §§4.1, 5.2.
- **Dependencies and design** · DQ-003 establishes resize overflow. UI-055 and UI-069–070 specify subdivision, reflow and restoration. Migration follows UI-075. Physical minimums and hysteresis remain subject to calibration.
- **Acceptance considerations** · Verify all outer footprints for each entity, including equal areas with different aspect ratios. Exercise automatic subdivision changes, shrink and expand with item retention, mixed item sizes, and legacy layout recovery after design approval.
- **Implementation and verification** · Implemented locally. Both orientation shapes, capacity, invariants and deterministic overflow restoration passed focused tests. Calibration and dense paint limits are recorded in verification.

## CR-003 Revise item limits

- **Recorded and status** · 11 December 2026. Overflow retention and capability-specific minimums approved in RQ-002 and RQ-003. Reconciled for Increment 0.
- **Description and motivation** · Allow zero to 54 configured items per entity per primary workspace, replacing the fixed nine-item restrictions. In Grid, visible count depends on allocation and item dimensions. Graphs can occupy multiple cells. The graph catalogue has its own size independent of the configured-item limit.
- **Affected requirements and documents** · Platform SRS FR-110, FR-113–115. Increment 0 UI-057–058, UI-062–064, UI-068. Platform architecture §§4.1, 5.
- **Dependencies and design** · DQ-001 permits graph repeats and prohibits ordinary duplicates. DQ-003 establishes resize overflow. UI-070–071 specify cap rejection, retention and restoration. Coordinate with CR-002, CR-004 and CR-005.
- **Acceptance considerations** · Cover empty, full and over-limit cases per entity and workspace. Verify multi-cell graph placement, retained items after shrink and catalogue access independent of the configured count.
- **Implementation and verification** · Implemented locally. Synthetic fixtures cover the cap and ordinary duplicates. Repeated graph chart settings and overflow retention have integration evidence.

## CR-004 Universal presentation modes

- **Recorded and status** · 11 December 2026. Stakeholder requirement captured. Reconciled for Increment 0.
- **Description and motivation** · Provide Grid, a scrollable vertical list and a scrollable horizontal strip for all three entities. List and strip support up to 54 configured items. Preserve identity and configuration through mode switches so users can change presentation without rebuilding their selections.
- **Affected requirements and documents** · Platform SRS FR-059, FR-104–105, FR-110, FR-114. Increment 0 UI-058, UI-062, UI-NFR-05. Platform architecture §§4.1, 5.2.
- **Dependencies and open questions** · Coordinate with CR-002–003 and CR-008. Specify geometry, scrolling, reordering and their relationship to saved grid placements.
- **Acceptance considerations** · Cycle modes for each entity and check retained item IDs and settings. Exercise list and strip with 54 items, including reaching the last item and the approved reordering behavior.
- **Implementation and verification** · Implemented locally. Existing and updated browser Grid and List checks passed. The full 54-item Strip and presentation matrix remains a verification gap.

## CR-005 Multiple independent primary workspaces

- **Recorded and status** · 11 December 2026. Initial Workspace 1B contents, instance scope, template scopes and the Workspace 2 grid approved in RQ-006, RQ-007, RQ-008 and RQ-011. Reconciled for Increment 0.
- **Description and motivation** · Provide Workspace 1A and Workspace 1B followed by existing Workspace 2. Reuse primary components and the grid engine. Each primary workspace has independent layouts, selected cards, markets, graphs, chart configurations and presentation settings. A metric or graph can appear independently in both. Design for further instances later, with 1A and 1B as the immediate scope. Workspace 2 retains its information-panel purpose and deferred analytical content.
- **Affected requirements and documents** · Platform SRS FR-104–105, FR-109–115, NFR-023. Increment 0 UI-055, UI-061–065, UI-068. Platform architecture §§4–5 and roadmap §3.
- **Dependencies and design** · DQ-001, DQ-002 and DQ-006 establish instance scope, page coverage and template compatibility. UI-062–064 and UI-072, UI-074–075 define the corresponding snapshot, initialization and migration rules.
- **Acceptance considerations** · Check that Workspace 1B starts with empty configurable entities. Select the same metric and graph in both primary workspaces and verify independence across edits and reload. Exercise both template scopes and independent chart templates. Verify Workspace 2 retains its independent 3 × 3 information grid.
- **Implementation and verification** · Implemented locally. 1A, empty 1B, Workspace 2 isolation, versioned recovery and scoped template loading have automated evidence. Remaining page and template coverage is listed in the RTM.

## CR-006 Container focus controls

- **Recorded and status** · 11 December 2026. Entity maximise scope and access to minimised entities approved in RQ-004 and RQ-005. Reconciled for Increment 0.
- **Description and motivation** · Provide one-click maximise, minimise and restore for workspace entities so users can inspect content and return to their normal layout and chart configuration. The original individual graph focus request is narrowed by DQ-004 to preserving the existing chart expansion modal in this refinement.
- **Affected requirements and documents** · Platform SRS FR-052, FR-105, FR-114–115, NFR-022, NFR-025. Increment 0 UI-022, UI-028, UI-062–065. Platform architecture §§4–5.
- **Dependencies and design** · DQ-004 preserves chart modal expansion and defers in-section individual graph maximization. DQ-005 defines temporary entity focus, its capacity and editing rules. See UI-073 and the focus transition table.
- **Acceptance considerations** · Maximise an entity within its current workspace and verify other workspaces retain their configurations. Restore a minimised entity from its workspace header and check normal layout and chart settings. Exercise existing chart modal expansion and the agreed behaviour during resize, reload and template actions.
- **Implementation and verification** · Implemented locally. Entity focus, 54-cell projection, chart editing, header restore and refresh have automated evidence. In-section individual graph focus remains deferred.

## CR-007 Separate graph containers and renderers

- **Recorded and status** · 11 December 2026. Generic graph containers, demo chart continuity and specialised visualization deferral approved as behaviour in RQ-009. Capability-specific minimums apply under RQ-003. The owner authorized the generic container boundary.
- **Description and motivation** · Separate workspace graph containers from hosted visualizations so the grid can manage placement, resizing and focus independently of graph types, charting libraries and provider response formats. Preserve working demonstration charts. Graph-specific compact modes and renderer interfaces require design and feasibility review.
- **Affected requirements and documents** · Platform SRS FR-052–053, FR-104, FR-108, FR-115, NFR-007. Increment 0 UI-023–030, UI-065, UI-068. Platform architecture §§4–6.
- **Dependencies and open questions** · Coordinate with CR-006 and CR-010–011. Resolve renderer contracts, compatibility and lifecycle constraints, minimum readable dimensions and performance limits.
- **Acceptance considerations** · Review the dependency boundary against the approved design. Exercise generic container actions and regression-check working demo chart configuration, rendering and interactions.
- **Implementation and verification** · Implemented locally. The container uses renderer content and chart settings stay with instances. Demo chart and lifecycle evidence is in verification. Specialized formats remain deferred.

## CR-008 Responsiveness

- **Recorded and status** · 11 December 2026. Readable narrow-screen stacking and desktop configuration preservation approved in RQ-010. Reconciled for Increment 0.
- **Description and motivation** · Preserve and improve readable, responsive desktop, tablet and mobile layouts. Account for actual container dimensions, browser zoom and sidebar state so layout adapts to usable space.
- **Affected requirements and documents** · Platform SRS FR-105, NFR-013–014, NFR-022, NFR-025. Increment 0 UI-NFR-01, UI-NFR-04–06, UI-NFR-13. Platform architecture §4.1 and verification report.
- **Dependencies and design** · DQ-007 and DQ-008 preserve responsive presentation and defer advanced mobile layout actions, touch manipulation and cross-device synchronization. See UI-NFR-13 and the planned browser matrix.
- **Acceptance considerations** · Exercise agreed desktop, tablet and mobile sizes, sidebar and zoom changes, fitting and overflow, chart readability and keyboard access. Check that moving between stacked and desktop layouts preserves the desktop configuration.
- **Implementation and verification** · Implemented locally and exercised in desktop Edge and basic tablet/mobile emulation. Advanced mobile and cross-device behaviour remain deferred.

## CR-009 Refine the UI and interactions

- **Recorded and status** · 11 December 2026. Stakeholder requirement captured. Detailed design deferred until layout architecture stabilises.
- **Description and motivation** · The owner finds parts of the current UI visually cluttered and requests a broader visual and interaction refinement after the layout foundation is stable. The workflow milestone leaves the current UI in place.
- **Affected requirements and documents** · Platform SRS NFR-013–015, NFR-022, NFR-024. Increment 0 UI-066, UI-NFR-04–05. Platform architecture and roadmap §3.
- **Dependencies and open questions** · Depends on workspace architecture and responsive design. Identify specific screens, interaction problems, desired information hierarchy and measurable acceptance criteria with the owner.
- **Acceptance considerations** · Review agreed prototypes and representative tasks for readability, density, keyboard operation and owner acceptance before implementing the visual refinement.
- **Implementation and verification** · Refinement unimplemented. No checks executed against this request.

## CR-010 Defer final graph visualization formats

- **Recorded and status** · 11 December 2026. Deferral of final specialised visualization formats and chart-specific compact presentations confirmed in RQ-009. Visualization-specific design deferred.
- **Description and motivation** · Final API providers, data contracts and graph formats remain open. Defer chart-specific compact layouts, final visualization types, specialized axes, indicator controls and visualization-specific template refinements until feasibility research can inform them. Preserve working graph functionality. Generic positioning, resizing and focus remain planned workspace changes.
- **Affected requirements and documents** · Platform SRS FR-052–053, FR-104, FR-114–115. Increment 0 UI-023–030, UI-063, UI-065, UI-068. Platform architecture §§5–7 and roadmap §§3–4, 6.
- **Dependencies and open questions** · Depends on CR-011 findings and CR-007 design review. Establish which formats and controls suitable data supports and how to preserve existing chart and template compatibility.
- **Acceptance considerations** · In the future workspace scope review, confirm generic container work is covered and current charts remain operational. Link later visualization specifications to feasibility findings and owner approval.
- **Implementation and verification** · Final formats deferred. No checks executed against this scope change.

## CR-011 Study API and visualization feasibility in Increment 1A

- **Recorded and status** · 11 December 2026. Updated 14 December 2026 (Milestone B): early API and visualization feasibility research consolidated as unverified candidate inventories/leads; live POCs remain pending. Increment 1A approval is recorded under CR-027.
- **Description and motivation** · Formalise the existing early API feasibility work in 1A and extend it to visualization feasibility. Study candidate providers, available data and response structures, historical coverage and update frequencies, REST and WebSocket capabilities, costs, licensing, rate limits, direct and derived metrics, normalisation, suitable visualization types and renderer libraries. Use findings to inform later data contracts and visualization design.
- **Affected requirements and documents** · Platform SRS FR-010–012, FR-052–053, FR-096, FR-101, NFR-007, NFR-020. Roadmap §§2, 4, 6, 8. Platform architecture §§7, 9. [API feasibility](research/API_FEASIBILITY.md), [Visualization feasibility](research/VISUALIZATION_FEASIBILITY.md), [Increment 1A specification](increments/increment-01a-common-data-feed.md).
- **Dependencies and open questions** · Confirm research scope, comparison method and exit criteria with the owner. The existing incremental sequence places production API integration in Increment 5. The proposal concerns feasibility only.
- **Acceptance considerations** · Produce a documented comparison with sources, data and visualization gaps, direct versus derived fields, normalization needs, compatibility and limitations, and evidence for later design choices.
- **Implementation and verification** · Early research leads consolidated in `docs/research/API_FEASIBILITY.md` and `docs/research/VISUALIZATION_FEASIBILITY.md` (unverified candidate inventories, no live requests or license clearances). Proposed POCs (`API-01–12`, `VIS01–10`) remain unexecuted.

## Design review and deferred work

The [low-level design](increments/increment-00-ui.md#9-dynamic-workspace-low-level-design) assigns reflow order, migration, instance ownership, focus transitions and snapshot boundaries for owner review. Provisional calibration covers the subdivision deadband, physical graph readability, fitted thresholds, bounded search budget and measured performance targets. These parameters have no implementation or verification evidence yet.

- **CR-005** · Additional user-created primary workspaces are deferred. Keep the two-instance design extensible.
- **CR-006** · In-section individual graph maximization is deferred under DQ-004. Preserve the current individual chart modal.
- **CR-008** · Advanced mobile configuration, touch-based geometry editing and cross-device synchronization are deferred under DQ-007 and DQ-008.
- **CR-009 and CR-010** · Keep broader UI refinement and final specialized visualization and compact formats deferred.
- **CR-011** · Keep the proposed Increment 1A API and visualization feasibility study on the roadmap. Production API integration stays in Increment 5.

## Strategic scope intake

[Final acceptance refinement](#final-desktop-acceptance-refinement) records the frozen WP-E–J scope.

Recorded as future scope from the owner's business brief. Discovery and approval are pending. These entries do not add executable requirements to Increment 0.

| ID | Strategic request | Dependencies and acceptance considerations |
| --- | --- | --- |
| CR-012 | Validate a multi-market intelligence, tools and education platform, including India as a candidate first commercial market. [Vision](business/BUSINESS_VISION.md) · [Market validation](business/MARKET_VALIDATION.md) | Verify competitor workflows and willingness to pay. Review market classification, data rights and demand evidence before commercialization. |
| CR-013 | Evaluate subscriptions, authorized data products, API and institutional sales, and contextual education. Preserve free calculator access and ad-free active analysis. [Monetization](business/MONETIZATION_STRATEGY.md) · [Academy strategy](business/EDUCATION_STRATEGY.md) | Approve pricing, entitlement and licensing terms separately. Require source and content review. |
| CR-014 | Establish data rights and feasibility before commercial distribution. [Rights register](business/DATA_RIGHTS_REGISTER.md) · [Financial feasibility](business/FINANCIAL_FEASIBILITY.md) | Verify license clauses and test volumes and operating costs. Use the existing 1A feasibility sequence. |
| CR-015 | Establish commercial analytical reliability evidence. [Reliability objectives](business/BUSINESS_VISION.md#analytical-reliability-objectives) | Retain timestamped sources and engine versions, positive and negative forecast history, scenario confirmation and invalidation, formula validation, calibration where claimed, out-of-sample and walk-forward checks, forward paper evaluation, cost and bias safeguards, and transparent limitations. FR-014, FR-018–022, FR-041–050, FR-090–095, NFR-002, NFR-011–012, NFR-018–021 provide existing trace points to revisit. |

## Final desktop acceptance refinement

The owner authorized WP-E–J as a scope freeze on 14 December 2026. These acceptance IDs trace the supplied feedback to existing canonical requirements and refine RQ-004–011 and DQ-001–008. ADRs 0001–0004 continue to govern geometry, identity and persistence, temporary focus and renderer boundaries. Fractional outer allocations and one-inner-cell entity footprints remain deferred. The outer 3 × 3 geometry, six inner cells per allocated tile, 54 configured-item cap and resize overflow policies continue to apply. Independent audit evidence was unavailable at intake, so the implementation uses targeted inspection and recorded verification.

| Acceptance ID | Package | Platform requirement | Increment requirement | Behaviour |
| --- | --- | --- | --- | --- |
| UAT-001 | WP-E | FR-059, FR-105, FR-118 | UI-054, UI-056 | Standardize full-width entity headers, start labels and end controls across 1A and 1B. |
| UAT-002 | WP-E | FR-059 | UI-056 | Keep blank header area draggable and exclude interactive controls. |
| UAT-003 | WP-E | FR-105, NFR-025 | UI-066, UI-NFR-13 | Consolidate controls by measured container width without wrapping or scrolling. |
| UAT-004 | WP-E | FR-105, FR-110 | UI-058 | Expose timeframe, adjacent reset, search, focus, visibility and entity settings. |
| UAT-005 | WP-E | FR-105, FR-110 | UI-058 | Place presentation, visibility and timeframe in compact entity settings. |
| UAT-006 | WP-E | FR-059 | UI-056, UI-067 | Use collapsible directional position and dimension controls. |
| UAT-007 | WP-E | FR-059, FR-116 | UI-067, UI-070 | Preserve lock, validated geometry, cancellation and overflow policies. |
| UAT-008 | WP-E | FR-113 | UI-057, UI-071 | Combine search and catalogue, with empty results list showing available definitions and configured counts. |
| UAT-009 | WP-E | FR-105, FR-115 | UI-065 | Keep workspace-level visibility recovery, synchronization and reset in the layout surface. |
| UAT-010 | WP-E | FR-105, FR-117 | UI-073 | Distinguish persistent hide from session-local minimize and restore. |
| UAT-011 | WP-F | FR-104, FR-115, FR-118 | UI-065, UI-072 | Persist separate entity timeframes in each primary workspace. |
| UAT-012 | WP-F | FR-104, FR-115 | UI-068, UI-072 | Support following the entity timeframe or an explicit item override. |
| UAT-013 | WP-F | FR-104, FR-106, FR-108 | UI-046–052 | Keep duration semantics distinct and label unavailable observations honestly. |
| UAT-014 | WP-F | FR-104, FR-115 | UI-065, UI-068 | Reset only applicable timeframe overrides with an adjacent icon. |
| UAT-015 | WP-F | FR-111, FR-114–115 | UI-063, UI-068 | Provide compact graph settings, templates, fit, duplicate, geometry, hide and remove. |
| UAT-016 | WP-F | FR-052, FR-117 | UI-028, UI-073 | Retain the individual chart expansion and its controls. |
| UAT-017 | WP-F | FR-115, FR-118 | UI-065, UI-068, UI-NFR-07 | Save chart view per instance and restore valid history or follow-latest zoom. |
| UAT-018 | WP-F | FR-115 | UI-068 | Use only supported price-scale APIs and guard restoration by dataset, scale and interval. |
| UAT-019 | WP-F | FR-115, FR-118 | UI-065, UI-072 | Coalesce viewport writes and keep timeframe, range sync and crosshair sync independent. |
| UAT-020 | WP-G | FR-112 | UI-061 | Apply controls to individual configured information entities in the fixed 3 × 3 grid. |
| UAT-021 | WP-G | FR-108, FR-112 | UI-061 | Offer periods only for applicable information entities and keep unimplemented observations unavailable. |
| UAT-022 | WP-G | FR-112, FR-117 | UI-061, UI-073 | Temporarily maximize an information panel to nine tiles, and restore normal geometry. |
| UAT-023 | WP-G | FR-112, FR-117 | UI-061, UI-073 | Minimize to accessible header controls and persist hiding independently. |
| UAT-024 | WP-G | FR-059, FR-112 | UI-056, UI-061 | Reuse compact panel position and size controls with independent state. |
| UAT-025 | WP-H | FR-105, FR-114 | UI-062–064 | Use distinct page, workspace and chart named-layout controls and retain layout lock. |
| UAT-026 | WP-H | FR-114 | UI-064 | Show active name, dirty status, Save, create, copy, rename, recent and browse actions. |
| UAT-027 | WP-H | FR-113–114 | UI-064, UI-074 | Search compatible page and global templates and retain confirm-delete, duplicate and reset. |
| UAT-028 | WP-H | FR-114 | UI-064, UI-NFR-07 | Keep working saves automatic and named autosave opt-in and off by default. |
| UAT-029 | WP-H | FR-114 | UI-062–064 | Offer Save, Discard or Cancel before replacing a dirty named layout. |
| UAT-030 | WP-H | FR-114, FR-117–118 | UI-073–075 | Keep named-template writes within their scope. Preserve legacy names, compatibility and normal geometry. |
| UAT-031 | WP-I | NFR-013–015, NFR-025 | UI-NFR-01, UI-NFR-04, UI-NFR-06 | Keep names and signed numeric readings legible through truncation and precise disclosure. |
| UAT-032 | WP-I | FR-052, FR-115, NFR-025 | UI-068, UI-076 | Keep chart plot space and compact access to controls and required attribution. |
| UAT-033 | WP-I | NFR-007, NFR-025 | UI-069–070, UI-NFR-14 | Measure current gesture costs and optimize affected rendering without changing geometry policy. |
| UAT-034 | WP-I | NFR-025 | UI-NFR-14 | Measure geometry and browser paint separately at 0, 9, 27 and 54 configured graph workloads. |
| UAT-035 | WP-J | FR-114–118 | UI-061–076, UI-NFR-07 | Exercise inheritance, persistence, focus, template and workspace isolation. |
| UAT-036 | WP-J | FR-059, FR-105, FR-113 | UI-056–057, UI-NFR-05, UI-NFR-13 | Verify lock, cancellation, catalogue, narrow controls, sidebar and native zoom in Edge. |
| UAT-037 | WP-J | FR-063, NFR-023 | UI-NFR-02, UI-NFR-08–12 | Run all baseline regressions, production build and basic tablet/mobile checks. |
| UAT-038 | WP-J | FR-115, NFR-007, NFR-025 | UI-076, UI-NFR-14 | Repeat chart lifecycle checks and disclose device, technique, sample counts and unmet targets. |

## Final owner acceptance corrections

The owner completed acceptance testing of WP-A through WP-J on 14 December 2026. The following corrections are the remaining owner-reported UI scope. This is a refinement of Increment 0. The preview-paint findings from the preceding milestone still apply.

| Acceptance ID | Existing requirements | Approved correction or disposition |
| --- | --- | --- |
| UAT-039 | FR-059, NFR-013, NFR-022, UI-056 | Collapse Position and Size independently by default. Use clear headings, chevrons and current geometry summaries. |
| UAT-040 | FR-059, FR-116, NFR-022, UI-056, UI-067 | Align the directional and dimension controls with clear disabled states and concise validation feedback. Preserve placement, locking and overflow behaviour. |
| UAT-041 | FR-105, FR-114, UI-062–064 | Identify the Dashboard and Workspace saver scopes with labels, icons and tooltips. Retain the active name and existing save flow. |
| UAT-042 | FR-059, UI-056 | Show a compact read-only grid in Position, highlighting the current rectangle on the applicable grid. |
| UAT-043 | FR-114, UI-062–064 | Owner-verified and closed. The owner confirmed dashboard saving works. No persistence change is requested. |

## Independent audit remediation

On 14 December 2026 the owner authorized the eight defect corrections recorded in [AUD-001–008](increments/increment-00-audit-remediation.md). The register preserves audit severities and reproductions and maps each correction to the approved specifications. Targeted independent re-verification confirmed all eight items resolved and recommended **Go**, subject to explicit owner acceptance of remaining limitations and release approval. The [verification report](VERIFICATION.md#increment-0-targeted-independent-re-verification) records the full evidence and release gates.

## Strategy, methodology and Milestone B intake (CR-016–026)

Recorded on 14 December 2026 during Documentation Milestone A. These entries reconcile strategic product direction, risk-based engineering/verification methodology, and parallel research tracking without altering Increment 0 executable scope or reusing earlier `CR` identifiers.

| ID | Category | Summary and disposition | Trace / Target |
| --- | --- | --- | --- |
| CR-016 | Strategic / Product | Multi-market ambition (crypto, Indian equities, US equities) delivered incrementally. Prioritize Bitcoin and the existing BTC framework; include Ethereum and Solana in the proposed instrument universe alongside reusable market-independent infrastructure. | [Business Vision](business/BUSINESS_VISION.md) · [Platform SRS](PLATFORM_SRS.md) · [Roadmap](ROADMAP.md) |
| CR-017 | Strategic / Product | Trader-centric analytical design structured around trader question, required evidence, calculation, visualization, metric relationships, and interpretation/limitations; prioritize workflow efficiency over indicator count. | [Business Vision](business/BUSINESS_VISION.md) · [Platform SRS](PLATFORM_SRS.md) |
| CR-018 | Product / Architecture | Retain Lightweight Charts and the generic graph container for Increment 0 while preserving architectural extensibility for specialized/custom Canvas or WebGL renderers and Python/NumPy/Pandas/Matplotlib research tools later. No new dependencies or Python backend mandated now. | [Platform Architecture](PLATFORM_ARCHITECTURE.md) · [ADR-0004](decisions/0004-graph-container-and-renderer.md) |
| CR-019 | Process | Risk-based development and financial learning: assess domain uncertainty, correction cost, dependencies, reversibility, and consequences; distinguish Experimental, Technically verified, Financially validated, Analytically validated, and Production-ready maturity. Validated research may inform Academy later. | [Development Workflow](DEVELOPMENT_WORKFLOW.md) · [Business Vision](business/BUSINESS_VISION.md) · [Education Strategy](business/EDUCATION_STRATEGY.md) |
| CR-020 | Process | Resource-aware multi-model AI optimization (ChatGPT Plus, Codex, Gemini via Antigravity, subject to quota/availability; no assumed Claude/interchangeable quotas). Specify Agent, Model, Effort, Scope, Verification, and Stopping criteria; use isolated worktrees/branches for parallel implementation. | [Development Workflow](DEVELOPMENT_WORKFLOW.md) · [AGENTS.md](../AGENTS.md) |
| CR-021 | Process | Token-efficient prompting and canonical context management: treat repository Markdown as shared context, read only relevant sections, limit noisy output, reuse verified evidence, and stop once acceptance criteria are met without sacrificing correctness. | [Development Workflow](DEVELOPMENT_WORKFLOW.md) · [AGENTS.md](../AGENTS.md) |
| CR-022 | Process | Risk-based proportional verification and stopping criteria (routine/low, medium, high, critical tiers); reuse reliable evidence and perform targeted re-verification rather than repeating full audits unnecessarily. | [Development Workflow](DEVELOPMENT_WORKFLOW.md) · [Engineering Journal](ENGINEERING_JOURNAL.md) |
| CR-023 | Process | Living Markdown documentation policy: document high-impact architecture and financial definitions before dependent implementation; batch strategic/methodological updates; distinguish proposed, approved, experimental, implemented, verified, and deferred states. | [Development Workflow](DEVELOPMENT_WORKFLOW.md) |
| CR-024 | Research (Consolidated) | Parallel research drafts consolidated during Documentation Milestone B into `docs/research/` and `docs/business/FOUNDER_DEVELOPMENT_AND_FUNDING_READINESS.md` (`Financial Metric Dictionary`, `API feasibility`, `Build-versus-buy analysis`, `Visualization feasibility`, `Founder development/funding readiness`). Candidate IDs, pricing, terms, and market/funding leads remain unverified. | [Roadmap](ROADMAP.md) · [Financial Feasibility](business/FINANCIAL_FEASIBILITY.md) · [Metric Dictionary](research/FINANCIAL_METRIC_DICTIONARY.md) |
| CR-025 | Research (Consolidated / Proposed) | Remaining Increment 1A research consolidated as proposed drafts (`Database and storage feasibility`, `Commercial data rights and costs`, `Common Data Feed architecture`, and `OP-INC-01A` v0.1 specification). Increment 1A approval is recorded under CR-027. Future provider/storage commitments remain pending. | [Roadmap](ROADMAP.md) · [Increment 1A Spec](increments/increment-01a-common-data-feed.md) · [CDF Architecture](research/COMMON_DATA_FEED_ARCHITECTURE.md) |
| CR-026 | Product / Scope (Accepted) | Increment 0 regular-only manual vertical-scale viewport persistence (`logarithmic` and `percentage` modes restore horizontal history with automatic vertical scaling). Accepted by the owner at the v3.0.0 Stage A / Stage B release gate on 14 December 2026 and released in v3.0.0. | [VERIFICATION.md](VERIFICATION.md#v300-stage-b-production-verification) · [Platform SRS](PLATFORM_SRS.md) |

## Documentation Milestone B and Increment 1A proposals (CR-027–028)

Recorded on 14 December 2026 during Documentation Milestone B. These entries reconcile the newly consolidated research and proposed Increment 1A specification without altering released v3.0.0 behavior or reusing earlier `CR` identifiers.

| ID | Category | Summary and disposition | Trace / Target |
| --- | --- | --- | --- |
| CR-027 | Architecture / Spec (Owner approved) | Increment 1A Common Data Feed specification (`OP-INC-01A` v0.1, `CDF-01`–`CDF-12`) and `ADR-0005`–`0008`: bounded in-memory repository, typed candle/scalar contracts, conservative `asOfMs`/availability/revision/rights semantics, dual synthetic + programmatic manual adapters, and presentation adapter boundary. On 14 December 2026 the owner approved the exact v0.1 revision, the four ADRs and all six §9 decisions, with initial implementation authorization for WP-A and WP-B. CR-029 records the subsequent WP-C and WP-D authorization. | [Increment 1A Spec](increments/increment-01a-common-data-feed.md) · [ADR-0005](decisions/0005-provider-independent-typed-feed.md) · [ADR-0006](decisions/0006-temporal-and-revision-semantics.md) · [ADR-0007](decisions/0007-storage-and-rights-isolation.md) · [ADR-0008](decisions/0008-financial-fixtures-vs-display-fixtures.md) |
| CR-028 | Research / Business (Unverified leads) | Candidate Financial Metric Dictionary (`PX`/`VF`/`TI`/`FU`/`OP`/`AN` IDs), hybrid build-vs-buy strategy, preliminary storage/cost sizing, commercial rights leads (incl. SEBI education lag lead), and founder/SP-TBI validation readiness. Retained explicitly as unverified leads; no formulas, thresholds, provider terms, or funding claims approved. | [Metric Dictionary](research/FINANCIAL_METRIC_DICTIONARY.md) · [Build vs Buy](research/BUILD_VS_BUY_ANALYSIS.md) · [Data Rights](research/COMMERCIAL_DATA_RIGHTS_AND_COSTS.md) · [Founder Readiness](business/FOUNDER_DEVELOPMENT_AND_FUNDING_READINESS.md) |

## Extended execution and technical indicators

**CR-029 · Owner approved on 14 December 2026.** Approved OP-INC-01B v0.1, OP-AES-TI v0.1, IND-01–12 and the six review decisions. Extends the implementation authorization of CR-027 to WP-C/WP-D and combines it with 1B across an internal verification checkpoint. The earlier CR-027 entry records the original Batch 1 authorization. [1B specification](increments/increment-01b-technical-indicator-engine.md) · [AES](analysis-engine/technical-indicators-v0.1.md) · [ADR-0009](decisions/0009-indicator-seeds-and-synthetic-history.md)

## v3.1.0 independent review deferrals

On 15 December 2026 the owner accepted the combined independent Go, the implementation evidence and both low-priority deferrals for CR-027 and CR-029. The owner supplied the finding descriptions from the independent review. The register assigns the following IDs. [Verification](VERIFICATION.md#v310-stage-a)

| ID | Finding | Impact and disposition | Trace |
| --- | --- | --- | --- |
| AUD-009 | Attached indicator pane formatting | Attached indicator panes uniformly use volume-style price formatting, while standalone indicators use indicator-specific precision. This presentation behavior dates to Increment 0 and leaves financial calculations unaffected. **Low · Owner-accepted deferral.** | [ChartCanvas.tsx](../src/platform/charts/ChartCanvas.tsx#L161) · IND-10 |
| AUD-010 | OBV availability metadata with an absent anchor | Without the required anchor, the result correctly remains null with reason `incomplete-anchor`. Its `availableAtMs` can still contain the candle's availability timestamp. The impact is limited to availability metadata. **Low · Owner-accepted deferral.** | [engine.ts](../src/analysis/indicators/engine.ts#L103-L130) · IND-06, IND-08 |

## Increment 1C owner approval

On 15 December 2026 the owner explicitly approved OP-INC-01C v0.2, UX-01–20, WP-A–T and the five automatic internal verification gates. The attached specification is preserved as issued. This approval supersedes its proposal status. At the approval checkpoint, local `main`, `origin/main` and the `v3.1.0` tag resolved to the specified merge. CR-030–049 were available after CR-029. AUD-009 is in scope for presentation correction. AUD-010 remains deferred. Release actions require separate authorization. [Approved specification](increments/increment-01c-design-system.md) · [Traceability](increments/increment-01c-traceability.md)

| Change | Approved scope | Requirement |
| --- | --- | --- |
| CR-030 | Adaptive maximized entities | UX-01 |
| CR-031 | Editing in maximized sections | UX-01 |
| CR-032 | Typography hierarchy | UX-02 |
| CR-033 | Global and category font sizes | UX-02,08 |
| CR-034 | Four-language UI | UX-04 |
| CR-035 | Financial formatting consistency | UX-05 / AUD-009 |
| CR-036 | Central design system, Settings/Profile and preferences | UX-03,06–11 |
| CR-037 | Transparent page/workspace headings | UX-02 |
| CR-038 | Footer and navigation | UX-13 |
| CR-039 | Informational and transparency pages | UX-14 |
| CR-040 | Academy foundation and contextual learning | UX-15 |
| CR-041 | Premium typography | UX-16 |
| CR-042 | Royal Light/Dark presets | UX-16 |
| CR-043 | Editorial and analytical visual roles | UX-16 |
| CR-044 | Table presentation | UX-17 |
| CR-045 | Editable Analytical Terminal template | UX-18 |
| CR-046 | Interface density and compact spacing | UX-03,08,17 |
| CR-047 | Login/registration design foundation | UX-19 |
| CR-048 | Auth/admin architecture planning | UX-20 |
| CR-049 | Parallel product-development workstreams | UX-20 |

At the internal implementation checkpoint, all five checks passed for the approved CR-030–049 changes on the Increment 1C branch. AUD-009 is corrected through shared price formats with attached and standalone study parity verified. The financial-format checks separately cover grouped crores. AUD-010 remains deferred. Targeted independent review, owner acceptance and release authorization followed at separate gates. [Traceability](increments/increment-01c-traceability.md) · [Evidence](VERIFICATION.md#increment-1c-local-verification)

## Increment 1C independent review findings and remediation

On 15 December 2026 the targeted independent review returned **Conditional Go** and identified two Medium and four Low findings (`AUD-011–016`). The remediation batch addressed `AUD-011–013` and `AUD-015–016` while retaining `AUD-014` non-destructive rollback handling. The targeted independent recheck and owner acceptance are recorded below.

| ID | Severity & finding | Remediation and disposition | Trace |
| --- | --- | --- | --- |
| AUD-011 | **Medium.** Untranslated and mixed-script UI and ARIA strings in workspace, grid, chart, navigation and calculator storage warning controls. | Wrapped remaining user-visible and accessibility labels with `t(...)` and `controlLabel(...)` and added parameterized catalog keys across all four locales. **Independently confirmed (Go).** | `Platform.tsx`, `GridControls.tsx`, `Workspace.tsx`, `ChartCanvas.tsx`, `FinancialChart.tsx`, `App.tsx`, `i18n.ts` · UX-04, UX-06, UX-17 |
| AUD-012 | **Medium.** Corrupt, oversized, or unreadable `optionpilot.platform.preferences` records lacked bounded version preservation, typed read/write operation semantics, and consistent recovery checks. | Added bounded `classifyOversizedPreference`, typed `savePreferencesResult` (`saved`, `recovered`, `read-blocked`, `blocked`, `write-failed`), pre-backup and pre-replacement consistency checks (`readConsistentRaw`), and distinct notification routing (`settings-unavailable`, `settings-read`, `settings-version`, `settings-oversized`, `settings-storage`). Final independent confirmation passed 3 focused tests and verified notification and stale-record recovery fixes. Residual limitation: `localStorage` does not guarantee atomic cross-tab transactions. **Independently confirmed (Go).** | `userPreferences.ts`, `PreferencesProvider.tsx`, `LocalRecordsProvider.tsx`, `localRecords.ts`, `LocalSettings.tsx`, `Settings.tsx`, `translations/settings.ts` · UX-03, UX-09, UX-11 |
| AUD-013 | **Low.** Fixed `px` font sizes on secondary headings, compact tile headings, and chart metadata bypassed typography scale and base size tokens. | Replaced fixed `px` sizes on `.op-brand`, `.op-nav-group h2`, `.op-global-search kbd`, `.op-home h2`, `.op-category-card h3`, `.op-modal-header h2`, `.op-workspace-meta`, `.op-indicator-legend button`, compact `@container (max-height: 72px) .op-tile-title h3`, and `.op-chart-meta` with semantic CSS variables. **Independently confirmed (Go).** | `platform.css` · UX-02, UX-08 |
| AUD-014 | **Low.** Released `v3.1.0` (`2673d7d3`) rejects `presentation: 'table'` in dashboards and named templates upon source rollback. | Preserved existing non-destructive `blocked` / preserved-template recovery behavior without data overwrite; documented rollback limitations for `table`-enabled records under `v3.1.0`. **Retained & accepted.** | `configuration.ts`, `workspaceState.ts`, `VERIFICATION.md` · UX-12, UX-17 |
| AUD-015 | **Low.** `ChartCanvas` recreated the chart on light/dark `appearance` changes and omitted series/price-line color updates; Settings lacked `Account` future-design rows (`UX-06`) and distinct `Export preferences` vs `Export theme` search destinations. | Removed `appearance` from `ChartCanvas` chart-creation dependencies and added in-place theme updaters for chart layout, grid/scale borders, series, overlays, price lines, and Volume bars; added `Planned account capabilities` rows, indexed Notifications/Profile/Data controls, and split `Export preferences` (`#setting-export`) and `Export theme` (`#setting-export-theme`) into distinct Settings search destinations. **Independently confirmed (Go).** | `ChartCanvas.tsx`, `platform.css`, `LocalSettings.tsx`, `Settings.tsx` · UX-03, UX-06, UX-08 |
| AUD-016 | **Low.** Hindi translations used `प्रदर्शन` for both `Demo` and `Display`, and `README.md` still described `v3.0.0` as current. | Updated Hindi `Demo`/`Demonstration` keys to `डेमो` while keeping `Display` as `प्रदर्शन`, and updated `README.md` for `v3.1.0` baseline and Increment 1C scope. Native-speaker linguistic validation remains pending. **Independently confirmed (Go).** | `translations/*.ts`, `README.md` · UX-04, UX-12 |

## Increment 1C Stage A acceptance and deferred next-batch requirements

On 16 December 2026, following desktop acceptance, independent technical **Go** (including final `AUD-012` confirmation), and closure of `AUD-011–016`, the owner authorized **v3.2.0 Stage A** release preparation (`feature/increment-01c-design-system`, PR to `main`, CI, and Cloudflare Pages preview verification). At the Stage A decision, Stage B still required separate authorization.

Later on 16 December, the owner accepted the hosted preview and separately authorized Stage B. Increment 1C was released and closed in v3.2.0. [Stage B release and verification](VERIFICATION.md#v320-stage-b-production-verification)

The following five UI refinements are allocated as **proposed next-batch requirements** (not implemented in `v3.2.0`):

| Change | Proposed next-batch requirement | Status |
| --- | --- | --- |
| CR-050 | Reversible Standard / Analytical Terminal layout selector | Proposed (deferred) |
| CR-051 | Independent preservation of both modes, including customization, named templates and unsaved changes | Proposed (deferred) |
| CR-052 | Dashboard and Workspace header refinement: reduce visual clutter, improve spacing, control grouping and hierarchy while retaining existing functionality | Proposed (deferred) |
| CR-053 | Dedicated mobile Settings navigation rather than stacking the complete desktop navigation above page content | Proposed (deferred) |
| CR-054 | Mobile spacing and typography refinement | Proposed (deferred) |

Performance backlog items (bundle splitting, route lazy loading, and locale catalog optimization) remain deferred.

**Accepted limitations (Increment 1C / v3.2.0 Stage A):**

- `AUD-010` remains deferred.
- `localStorage` does not guarantee atomic cross-tab transactions.
- Table-enabled dashboards and templates may be unavailable under `v3.1.0` rollback, with existing non-destructive preservation behavior.
- Native-speaker financial terminology validation remains outstanding.
- Physical-touch, screen-reader, and broader browser verification remain outstanding.
- Owner physical-mobile acceptance remains open. The Stage B record documents acceptance of the hosted preview, with automated mobile coverage limited to emulation.
- Actual online authentication, administration, billing, and usage enforcement remain architecture plans.
- Bundle optimization remains deferred.
