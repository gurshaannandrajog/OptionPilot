# ADR 0004 Generic graph container and demo renderer

14 December 2026 · Selected design for owner review · Implementation pending

## Context

Workspace already receives a renderer callback from AssetWorkspace, but generic placement, chart identity, compact rendering and chart options are coupled in places. The existing demo charts and their controls are part of the regression baseline.

## Decision

Extend the existing callback and keep generic container geometry, instance identity and focus separate from renderer details. Retain FinancialChart and ChartCanvas as the demo adapter and renderer. Scope chart configuration and synchronization to the workspace and chart instance. Keep lifecycle setup and cleanup with the renderer.

## Alternatives and rationale

Direct chart library integration in layout would couple every new renderer to placement. A broad renderer plugin system would anticipate API and specialization choices that the feasibility study has yet to inform.

## Consequences

Preserve demo charts, indicator paths, template behaviour, chart modal expansion and attribution. Measure chart mounts, disposal, range restoration and subscriptions before optimizing visibility. Specialized visualization and in-section individual graph focus remain deferred.

## Traceability

UAT-016–019 and UAT-031–034 refine rendering. Use the supported logical range and price scale APIs. Scope recordings by graph instance, dataset and interval. Preserve spacing relative to the latest bar when following, and restore an overlapping historical range by timestamp when the sample history changes. Fit if history is incompatible. Capture manual primary price scale only when autoscale is off and the scale mode matches. Debounce writes and flush pending interaction changes on teardown. Reading state from canvas internals would be brittle and embedding viewports in templates would couple separate instances. The preview overlay subscribes outside the workspace tree and offscreen canvas painting is eligible for browser deferral.

CR-007, CR-010, RQ-009, DQ-004, FR-052, FR-108, FR-115, FR-117, NFR-007, UI-065, UI-068, UI-076. See the [change register](../REQUIREMENTS_CHANGE_REGISTER.md), [increment specification](../increments/increment-00-ui.md) and [RTM](../increments/increment-00-workspace-traceability.md).
