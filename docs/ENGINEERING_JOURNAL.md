# OptionPilot Engineering Journal

## 15 December 2026 — Extended batch final implementation gate

Implemented and technically verified the approved shared indicator engine, coherent Bitcoin fixture history and chart settings/projection. The numerical fixture matches the supplied package byte-for-byte. Added gap-safe plotting and parameter compatibility evidence. All 208 tests, strict TypeScript, the production build and the extended local Edge smoke passed.

Review readiness covers both increments. Targeted independent review should inspect rights and historical cutoff handling, seed/anchor and numerical conventions, cache invalidation and chart source lineage. Proposed release sequence after owner acceptance and separate authorization is a version bump, pull request with CI and hosted preview, followed by a tagged GitHub Release and deployed verification. v3.0.0 remains the rollback baseline. [Combined verification](VERIFICATION.md#increment-1a-and-1b-combined-verification)

## 14 December 2026 — Extended batch internal checkpoint

The owner approved remaining 1A and complete 1B, including OP-INC-01B v0.1, OP-AES-TI v0.1 and all six decisions. The correct extracted 1B package supplied the independent JSON reference, copied byte-for-byte. OP-WF-001 v1.3 and AGENTS.md record extended batch rules. CR-029 and ADR-0009 track the new scope and analysis boundary.

The 1A implementation gate passed with 185 tests, strict TypeScript, production build and local Edge. The next work is the normative indicator engine, coherent synthetic history, settings and chart projection, numerical reference tests and final verification. Independent review, owner acceptance and release remain separate. [Checkpoint evidence](VERIFICATION.md#increment-1a-extended-batch-checkpoint)

## 14 December 2026 — Increment 1A Batch 1

- Owner approved OP-INC-01A v0.1, CR-027, ADR-0005–0008 and all six decisions. Batch 1 implemented CDF-01–09 on `feature/increment-01a-common-data-feed` at v3.0.0. The branch carried forward the Milestone B inventory of 13 modified files, seven research notes, one founder-readiness draft, four ADRs and the specification. All seven release-record files were reconciled against the separate worktree. At preflight, the only wording differences were two project-status extensions from Milestone B.
- Feed contracts isolate dataset origin, rights, venue, units and instrument identity. Point-in-time selection uses explicit publication and revision order. Local ingestion order provides audit context. The bounded store preserves versions until capacity, and UTC rollups retain source lineage. Financial fixtures are independent of legacy display fixtures.
- All 180 tests, the production build and the local Edge smoke passed. See the [verification report](VERIFICATION.md#increment-1a-batch-1-verification) for Red/Green observations and remaining Batch 2 gates. After an authorized Batch 2 and owner acceptance, propose the version bump, pull request and tagged GitHub Release with v3.0.0 as the rollback baseline.

## 14 December 2026 — Documentation Milestone B: research consolidation and Increment 1A draft

- **Release-records integration**: Incorporated the uncommitted `v3.0.0` Stage B closeout records from the separate `OptionPilot-v3.0.0-release-records` worktree into the documentation integration branch without modifying the release-records worktree or `v3.0.0` tag.
- **Eight-topic research consolidation**: Integrated the seven `docs/research/` notes and [Founder development and funding readiness](business/FOUNDER_DEVELOPMENT_AND_FUNDING_READINESS.md), preserving all vendor terms, pricing, storage estimates, metric IDs, and funding/demand leads as explicitly **unverified**.
- **Increment 1A specification and ADRs**: Integrated [OP-INC-01A v0.1](increments/increment-01a-common-data-feed.md) and reconciled proposed [ADR-0005](decisions/0005-provider-independent-typed-feed.md)–[ADR-0008](decisions/0008-financial-fixtures-vs-display-fixtures.md) and `CR-011`, `CR-024–028` in the [change register](REQUIREMENTS_CHANGE_REGISTER.md). Increment 1A remains **Proposed** pending owner review of §9 decisions before implementation.
- **Verification exception**: Documentation-only integration (no changes to `src/`, `tests/`, `package.json`, or `package-lock.json`); application tests and builds were not re-run.

## 14 December 2026 — v3.0.0 release and Increment 0 closeout

The owner approved Stage B. PR #3 merged the approved Stage A tree at `5e906bcb9506584a76ff6ea8719b591ed7572ce4`. The main checks, release automation and Cloudflare Pages deployment passed. Production smoke checks reused the targeted Stage A browser flow in a fresh profile. The v3.0.0 release and v2.0.0 rollback references were independently confirmed. Increment 0 is complete. See [Stage B verification](VERIFICATION.md#v300-stage-b-production-verification).

## 14 December 2026 — v3.0.0 Release Stage A

The owner approved Stage A and accepted all five documented limitations and verification conditions. GitHub `main` and the dereferenced `v2.0.0` tag point to `bdf8a642d7ff2e1faf4130df07543edbf9434785`. The feature-branch package and lockfile were advanced together to `3.0.0`. The local release run passed 127 tests and built successfully. The pull request records GitHub CI and hosted preview evidence for the deployed commit. Production integration requires separate Stage B approval.

## 14 December 2026 — Documentation Milestone A: proportional verification and AI methodology

- **Increment 0 audit and re-verification lesson**: Independent auditing discovered genuine defects (AUD-001–008) alongside a faulty CDP benchmark harness (`button: 'left'` omission). Correcting the measurement method eliminated misleading latency results (`n = 108` matched paints, `0` cancellations, all 12 Grid repetitions `< 33 ms` p95). Targeted re-verification of AUD-001–005, 31 focused tests, and raw benchmark artifacts provided sufficient release confidence (**Go**, pending owner acceptance) without repeating another exhaustive audit.
- **Risk-based financial learning and maturity**: Assess financial learning by domain uncertainty, correction cost, dependencies, reversibility, and consequences rather than blocking reversible development; classify features from `Experimental` through `Production-ready`.
- **Multi-model and token-efficient context**: Use repository Markdown as the canonical shared context across ChatGPT Plus, Codex, and Gemini (Antigravity); specify Agent, Model, reasoning effort, scope, verification, and stopping criteria on every task; avoid simultaneous edits to the same working tree.

## 14 December 2026 — Independent Increment 0 audit remediation

- The Antigravity report connected an apparent chart-density latency problem to lost CDP pointer capture. A missing left-button identity on moved events triggered capture loss, and the benchmark restarted the gesture, polluting its own timings. The corrected harness checks uninterrupted capture and correlates preview commits with browser Paint events.
- The price-scale getter and setter use different coordinates in logarithmic mode. The supported public API provides a reliable round trip for regular manual bounds. Validate those bounds independently from horizontal history and reload the other two modes with automatic vertical scaling.
- Update commands now compose from the accepted state. Pointer previews have a stricter lifetime because their geometry was calculated from a captured configuration. The review also caught retained graphs competing for free cells. A minimum-size retry improves recovery while retaining existing placements and preferred geometry.
- The focused Red run reproduced 11 failures across viewport parsing and workspace interaction. The read-only coverage review checked High AUD-001 and the configuration, restoration and template fixes, and identified the incompatible-history and gesture-start guards. See the [remediation register](increments/increment-00-audit-remediation.md) and [verification report](VERIFICATION.md#increment-0-independent-audit-remediation).

## 14 December 2026 — Final owner acceptance corrections

- The owner completed testing of WP-A through WP-J and limited the remaining UI work to UAT-039–042. The owner confirmed dashboard saving works and closed UAT-043.
- The shared geometry control uses native disclosures and reads the current rectangle and grid bounds. Disabled buttons represent boundary limits. In-bounds actions still use the existing solver and can report a rejected arrangement. The preview renders the same rectangle that drives the controls.
- Dashboard and Workspace savers now show scope beside the active name. The distinction is present in the control text, icon and tooltip. The persistence path is unchanged.
- Two focused regressions initially failed on the old summary and saver text and passed after the changes. The [verification report](VERIFICATION.md#increment-0-final-owner-acceptance-corrections) records the production checks.

## 14 December 2026 — Final Increment 0 desktop refinement

- The approved UAT refinements extend the existing requirement IDs. They keep the outer grid integer-based and preserve overflow, focus and calculator compatibility contracts.
- Entity headers reserve space for the title and settings. Container queries reveal frequently used actions as width permits. The same actions stay reachable from the settings surface. Position and size are independently collapsible, and search with an empty query doubles as the catalogue.
- Timeframe inheritance uses an explicit follow value and retains older chart intervals until the owner changes or resets them. Chart viewport storage is scoped by page, workspace, graph, dataset and interval. The chart library applies logical range changes on its render frame, so recording immediately after calling its API can capture the preceding view.
- Dashboard, workspace and chart template menus use the same named layout interaction. Last-used state is saved separately, named autosave is opt-in and a loaded parent layout supersedes subordinate associations. Workspace 2 panel focus stays transient.
- Baseline measurement separated changed geometry from input-to-paint latency. The pointer frame updates a subscribed overlay without updating the workspace render tree. The drag cursor selector now targets the captured element directly. The overlay snaps to the proposed rectangle so the first paint shows the candidate without waiting for a geometry animation.
- The timeframe checks were captured before implementation, then expanded with viewport and information-panel tests and named-layout transitions. Browser testing caught a narrow-header overflow and asynchronous viewport capture behavior that jsdom did not exercise. See the [verification report](VERIFICATION.md).

Use this living journal for concise learning entries at substantial milestones. Record the concept and why it matters, how OptionPilot applied it, alternatives and trade-offs, observed mistakes or limitations, and what to investigate next. Keep implementation evidence in [verification](VERIFICATION.md) and requirement decisions in the [change register](REQUIREMENTS_CHANGE_REGISTER.md) or linked specifications and ADRs.

## 14 December 2026 Test first implementation

Dimension-aware geometry generalized the fixed rectangle helpers before any new page composition. The inner packing engine reserves legal placements, then searches deterministic candidates and retains unplaced items with their preferred rectangle. A bounded secondary search provides another fit opportunity before leaving items in overflow. The 250 seeded geometry cases check non-overlap, bounds, determinism, inputs and item conservation without hardcoding every placement. [Geometry tests](../tests/platform-dynamic-grid.test.ts)

Workspace ownership now follows persistent dashboard state versus temporary interaction state. The chart and item instance IDs remain stable through movement and settings changes. Schema migration projects legacy rectangles and writes v2 separately, leaving original browser data available for recovery. A fixture with an intentionally rejected write checks that workspace template application cannot partially replace the active dashboard. [State tests](../tests/platform-workspace-state.test.ts) · [Integration tests](../tests/platform-dynamic-workspace.test.ts)

The Red runs first identified six geometry, five persistence, three composition and one focus failure. Green runs retained the old fixed-grid and calculator checks. A desktop pointer fixture needed to aim at the leading cell of a multi-track card. A copied absolute position from the fixed grid aimed at the wrong cell. Native browser checks and profiling distinguish candidate computation from React update and paint. Optimization focused on repeated preview rendering and chart lifecycle rather than adopting another grid library. See tested counts, device limits and browser evidence in [verification](VERIFICATION.md).

Waiting for native zoom to update device scale exposed a layout regression hidden by a stale fit measurement. The separate dashboard heading consumed one extra row in the scrollport. Moving the page title and dashboard template action into the 1A header recovered that space without changing the fit threshold. The dense profiles also showed that fast geometry does not guarantee a fast painted preview.

## 14 December 2026 Dynamic workspace design and test planning

| Concept | Application and trade-off |
| --- | --- |
| High-level and low-level design | The platform architecture assigns ownership of persisted configuration to the page coordinator and transient interactions to each workspace. The increment design turns those boundaries into grid inputs, resize and focus transitions, storage and failure rules. |
| Separation of concerns, coupling and cohesion | The local fixed-three-track assumption couples CSS, pointer snapping and validation. Pass bounds through a shared geometry contract. Keep chart lifecycle cohesive in the renderer and keep placement in the container. |
| SOLID principles | Single responsibility and interface separation guide the grid and renderer boundary. The container depends on an existing render interface, which allows a renderer to change without modifying placement. Extend only the parts with a demonstrated need. |
| Architectural refactoring | Reuse the rectangle engine, React and the current chart adapter. Introduce dimension and state boundaries incrementally. A new grid framework or rewrite would enlarge the compatibility surface and require re-verifying working interaction behaviour. |
| Identity and data modelling | A definition describes what an item represents. An instance identifies one configured occurrence. Distinct IDs let identical demo graphs have independent position and settings and let an overflowed item retain its identity. |
| Finite state transitions | Define explicit transitions between normal, maximized and minimized views. Focus ends on refresh while normal geometry remains stored. Cancelling a drag invalidates its preview and prevents a stale write. |
| Idempotent migration | Decode the same v1 input and catalogue to the same v2 result, with no duplicate instances on repeat. Preserve the v1 original for recovery. Check chart and calculator storage independently. |
| Deterministic algorithms and bounded search | Stable configured order and coordinate tie-breaking give repeatable overflow and restore results. Greedy placement can miss a feasible pack. Bounded local search protects responsiveness where explicit edits justify extra work. |
| Test pyramid and boundary-value testing | Put geometry, cap and migration checks in fast unit tests. Use integration for workspace and storage scope, and browser checks for pointer, CSS tracks, chart cleanup and paint timing. Exercise 0, 1, 53, 54 and 55 items. |
| Property-style testing and traceability | Seed generated cases to check bounds, non-overlap, conservation, determinism, immutability and isolation. Link owner decisions to canonical requirements and checks so reviewers can find gaps independently of the total test count. |

The test plan targets known Brownfield risks. The draft WR numbering lacks the original item-level wording, so the concept crosswalk is provisional. The selected design keeps the renderer interface small and leaves thresholds and performance claims for measurement. The next learning review should compare observed placement, chart lifecycle and browser timing with the planned expectations. [Design](increments/increment-00-ui.md#9-dynamic-workspace-low-level-design) · [Test plan](increments/increment-00-workspace-test-plan.md)

## 11 December 2026 Engineering workflow upgrade

| Concept | Definition and practical significance | Application and trade-offs in OptionPilot |
| --- | --- | --- |
| Greenfield and Brownfield development | Greenfield starts with a new system. Brownfield extends an existing system with behavior, interfaces and data that constrain changes. These describe development contexts. | **Already applied.** Increment 0 extends the released calculator in the same repository and reuses its calculation and storage modules. A new app would offer more design freedom, with higher cost and risk for compatibility. The next workspace design must account for existing layouts and templates. |
| Requirements engineering | Elicit, analyse, document, validate and manage stakeholder needs so the team can agree what to build and why. | **Applied in this milestone.** The change register captures pending requests and questions before updating the approved requirements. Editing the SRS during intake would be quicker and would make proposed behavior harder to distinguish from approved scope. Next, review related ambiguities with the owner and record decisions. |
| Specification-driven development | Use approved, measurable behavior to guide design, implementation and verification. | **Already applied in part.** The Increment 0 specification has requirement IDs and an acceptance matrix. The revised workflow adds explicit approval of revisions and planned checks before coding. Informal prompts can help explore ideas, while a versioned specification gives review a stable reference. |
| Test-driven development | Run a test that fails for the expected reason, implement to make it pass, then refactor with tests protecting behavior. Early feedback helps clarify deterministic rules. | **Future practice.** Existing tests cover calculator behavior and workspace geometry. Available records do not establish historical Red–Green–Refactor. Start with approved geometry or migration cases where a focused Red check and repeatable result are practical. Use browser scenarios and owner review for interactions and visual quality. |
| Verification and validation | Verification compares observed behavior with the approved specification. Validation checks whether that behavior serves the owner in representative use. | **Already applied in part.** The verification report records observed test, build and browser evidence and limits. The owner previously reported calculator acceptance. Increment 0 has local implementation evidence and awaits owner review. The revised workflow records coverage gaps and acceptance of a specific revision. |
| Requirements Traceability Matrix (RTM) | Links requirements to design or implementation, acceptance criteria, checks and observed results. This makes coverage and change impact reviewable. | **Already applied in part.** Increment 0 links platform and increment requirements to implemented areas and supplies an acceptance matrix. Future work will add planned and actual evidence per requirement as appropriate. An inline matrix is sufficient when it remains readable. |
| Architecture Decision Record (ADR) | A short record of a significant architectural choice, context, alternatives and consequences. It preserves why a design was chosen. | **Future practice.** The architecture already records earlier trade-offs, including CSS Grid versus React Grid Layout. Keep that record and add focused ADRs when significant decisions such as workspace persistence or the renderer boundary need an explicit record. No decision on those proposals was made in this milestone. |

**Observed limitations.** The local geometry engine was designed around fixed nine-cell inner grids, which makes expanded capacity a design and migration question. Earlier verification also records a corrected expected position in a unit test and an Edge zoom issue caught in browser checks. Those findings show the value of checking the intended behavior separately from checking implementation and using measured browser conditions. Prior evidence comes from the [Increment 0 specification](increments/increment-00-ui.md), [platform architecture](PLATFORM_ARCHITECTURE.md) and [verification report](VERIFICATION.md).

**Further learning.** In the next milestone, compare migration and overflow alternatives using representative saved layouts, draft an RTM row with an acceptance criterion and its expected result, and review when a distinct ADR helps future maintainers reconstruct a decision. Record Red evidence when implementation starts and a focused failing test is practical.
