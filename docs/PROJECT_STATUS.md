# OptionPilot Project Status

Updated 14 December 2026 for v3.0.0 Release Stage A.

## Baseline and current work

- Calculator V2.0.0 is the released baseline. The feature branch, local main and local origin/main started at merge commit `bdf8a642d7ff2e1faf4130df07543edbf9434785` for PR #2. A read-only GitHub check confirmed that the remote annotated `v2.0.0` tag resolves to that merge. The local checkout initially contained only the `v1.0.0` tag. Production deployment verification was outside this run.
- The starting checkout passed 60 tests in four suites and built successfully on Windows using Node.js 22.19.0 and npm 10.9.3. The owner previously reported manual acceptance of the corrected V3 saved-record behavior.
- Platform Increment 0 is implemented locally on `feature/platform-increment-0-ui` for owner review. It adds asset/category navigation, demo workspaces and two calculator entry points. The workspace refinement adds measured desktop sizing, direct swaps and resize, and standalone indicator graphs.
- The 5 December refinement report records 84 tests in seven suites, a successful production build and executed Edge checks with stated limits. See the [verification report](VERIFICATION.md).
- WP-A through WP-D are implemented locally. RQ-001–011 and DQ-001–008 remain in the [change register](REQUIREMENTS_CHANGE_REGISTER.md). See [verification](VERIFICATION.md) for baseline, interaction, migration and performance evidence.
- The owner completed WP-A through WP-J acceptance testing and confirmed dashboard saving under UAT-043. The final UI corrections are recorded under [UAT-039–043](REQUIREMENTS_CHANGE_REGISTER.md#final-owner-acceptance-corrections).
- The Antigravity audit returned Conditional Go and identified AUD-001–008. All eight findings were resolved. Targeted independent re-verification passed 31/31 focused tests and returned **Go**. The owner accepted all five remaining limitations and verification conditions on 14 December 2026. See the [verification report](VERIFICATION.md#increment-0-targeted-independent-re-verification) and [defect register](increments/increment-00-audit-remediation.md).
- The pre-existing architecture, roadmap and workflow v1.1 Word files are retained alongside older review copies. The canonical documentation versions listed below record the approved Increment 0 scope.
- The Increment 0 package version is `3.0.0` on the feature branch. v2.0.0 remains the production release pending separate Stage B approval.

## Milestones

| Milestone | Status | Next gate |
| --- | --- | --- |
| Calculator V1 | Released | Retain the archived GitHub source and site rollback point. |
| Calculator V2 recovery, audit and release baseline | Complete at the specified merge | Retain source rollback reference and verify the last successful deployment before releasing Increment 0. |
| Increment 0 | Independent **Go** and owner approval for v3.0.0 Stage A | GitHub CI and hosted preview verification. Separate Stage B approval for production integration. |
| Documentation Milestone A | Complete locally | Consolidates Increment 0 completion, product strategy (`CR-016–018`), risk-based methodology (`CR-019–023`), and Milestone B research tracking (`CR-024–026`). |
| Documentation Milestone B | Pending | Consolidate completed parallel research drafts (Financial Metric Dictionary, API feasibility, Build-vs-buy, Visualization feasibility, Founder readiness). |
| Engineering workflow upgrade | Updated in `DEVELOPMENT_WORKFLOW.md` & `AGENTS.md` | Review workflow updates, change register (`CR-016–026`), and journal. |
| Dynamic workspace refinement | Implemented and verified locally, with owner acceptance of documented limitations | Verify configuration and saved-layout restoration on the hosted preview. |
| Commercial discovery and analytical reliability | Future scope recorded as CR-012–017 | Validate demand, licensing, regulatory classification and reliability evidence before commercialization. See the [business vision](business/BUSINESS_VISION.md), [competitor research](business/COMPETITOR_ANALYSIS.md) and [market validation](business/MARKET_VALIDATION.md). |
| 1A Common feed | Planned | Complete remaining research (database/storage, commercial data rights/costs, Common Data Feed architecture, formal Increment 1A spec) and approve data contracts. |
| 1B Technical indicators | Planned | Specify algorithms, inputs and tests in the AES. |
| 2–4 Market calculations | Planned | Approve futures, spot and options analysis increment specifications. |
| 5–6 APIs and persistence | Planned | Approve provider, licensing, infrastructure and recovery choices. |
| 7+ Integration and remaining features | Planned | Scope subsequent analysis, strategy, reporting, alerts and evaluation increments. |

## Current documents

| Document | Version or purpose |
| --- | --- |
| [Platform SRS](PLATFORM_SRS.md) and [Word copy](review-copies/srs/OptionPilot_SRS_Iteration_3_v3.3.docx) | Iteration 3, v3.3 for owner review |
| [Platform architecture](PLATFORM_ARCHITECTURE.md) and [Word copy](review-copies/architecture/OptionPilot_Platform_Architecture_v1.5.docx) | v1.5 for owner review |
| [Increment 0 specification](increments/increment-00-ui.md) and [Word copy](review-copies/increments/OptionPilot_Increment_00_UI_v1.4.docx) | v1.4 for owner review |
| [Roadmap](ROADMAP.md) and [Word copy](review-copies/roadmap/OptionPilot_Roadmap_v1.4.docx) | v1.4 for owner review |
| [Dynamic workspace test plan](increments/increment-00-workspace-test-plan.md) and [RTM](increments/increment-00-workspace-traceability.md) | Plan v1.1 and traceability v1.3 |
| [Development workflow](DEVELOPMENT_WORKFLOW.md) and [Word review copy](review-copies/workflow/OptionPilot_Workflow_v1.2.docx) | OP-WF-001 v1.2 draft for review |
| [Requirements change register](REQUIREMENTS_CHANGE_REGISTER.md) | Living record of pending requirements, proposals and open decisions |
| [Engineering journal](ENGINEERING_JOURNAL.md) | Living record of engineering lessons |
| [Verification and implementation report](VERIFICATION.md) | Baseline evidence, implementation results and limitations |
| [Calculator requirements](OPTIONCALC_SRS.md) and [architecture](OPTIONCALC_ARCHITECTURE.md) | V2 behavior, formulas and record compatibility |
| [Release process](RELEASE_PROCESS.md) and [deployment guide](DEPLOYMENT_WORKFLOW.md) | Approval and rollback workflow |

## Open items

- The owner accepted the [Increment 0 limitations and verification conditions](VERIFICATION.md#remaining-limitations-accepted-by-the-owner). Detailed Workspace 2 analytics, advanced mobile and cross-device behaviour, additional user-created workspaces and specialized visualization remain deferred.
- Exchange quote, fee and contract conventions remain unverified. Demo market values are segregated from manual calculator scenarios.
- Complete Stage A with GitHub CI and hosted preview verification. A separately approved main merge triggers the tagged GitHub Release. Retain the v2.0.0 source merge and last known-good site deployment as rollback points.
