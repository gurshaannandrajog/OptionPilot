# OptionPilot — Project Status

Living document • Last updated: 04 December 2026 • Updated after V2 audit corrections

## Current focus
Calculator V2 release review and platform documentation review. Calculator V2 remains unreleased until the approved release workflow and production deployment are confirmed. Platform Increment 0 implementation has not started; do not interpret completed planning as completed functionality.

## Verified and reported baseline

- Latest inspected GitHub main: `ebad945`; `iteration-2`: `89dddba`; latest published release: `v1.0.0`. At that inspection no V2 pull request existed. Recheck before release; current remote state may change.
- Calculator V2 recovery and the independent audit are complete on `iteration-2`. Both audit findings were corrected: zero-volatility model Greeks now use deterministic sensitivities and documented kink conventions; invalid V3 saved records are preserved, and malformed whole-list data blocks writes.
- Latest reported verification: 60 automated tests passed in four suites and the production build passed. The project owner reports completing manual browser verification; Codex did not independently perform that browser check in this environment.
- Calculator V2 is version `2.0.0`, remains unreleased, and is not production-verified. Release publication and production deployment remain pending.
- V2 candidate was staged and recovery modifications were unstaged/untracked at the last audit. Documentation renaming is reported completed by the owner. Inspect current full Git status/diff before staging, committing or approving release.
- AGENTS.md, Git release/rollback framework and Codex local workflow are established. CoinDCX-specific fees, quote/contract conventions remain unverified. Production V2 has not been verified; last inspected GitHub release was V1.

## Milestones

| Milestone | Status | Next gate |
| --- | --- | --- |
| Calculator V1 | Released | Retain rollback source and deployment. |
| Calculator V2 recovery | Complete | Review full candidate and pull request. |
| V2 independent audit | Complete | Review corrected candidate and CI/preview. |
| V2 release | Pending | Owner approval, complete commit, push, PR, CI/preview, approved merge, release and production verification. |
| Platform documentation | Prepared for review; live status synchronized | Review documents and obtain formal approval. |
| Increment 0 — UI | Planned, preferences agreed | Approved stable baseline and implementation specification. |
| 1A — Common feed | Planned | Data contracts and early API feasibility. |
| 1B — Technical indicators | Planned | AES formulas and test fixtures. |
| 2 — Futures | Planned | Approve calculations and pattern definitions. |
| 3 — Spot | Planned | Approve calculations and cross-market inputs. |
| 4 — Options | Planned | Approve calculations and verified exchange conventions. |
| 5 — APIs | Planned | Provider feasibility, licensing and cost. |
| 6 — Database/history | Planned | Storage design, retention and recovery. |
| 7+ — Remaining features | Planned | Split into future approved increments. |

## Documentation inventory and intended canonical paths

| Path relative to project root | Status / purpose |
| --- | --- |
| AGENTS.md | Existing permanent development rules; verify renamed references. |
| README.md, CHANGELOG.md | Existing project overview and software change history. |
| docs/OPTIONCALC_SRS.md | Calculator requirements; retain. |
| docs/OPTIONCALC_ARCHITECTURE.md | Calculator architecture/formulas; retain after rename, update audit fixes. |
| docs/VERIFICATION.md | Existing calculator verification; update after corrections. |
| docs/RELEASE_PROCESS.md | Existing release/rollback process; retain. |
| docs/DEPLOYMENT_WORKFLOW.md | Existing deployment guide; align with automated releases. |
| docs/PLATFORM_SRS.md | Iteration 2 v2.0 prepared, pending formal review/approval. |
| docs/ROADMAP.md | v1.0 prepared, pending formal review/approval. |
| docs/DEVELOPMENT_WORKFLOW.md | v1.0 prepared, pending formal review/approval; align renamed paths. |
| docs/PLATFORM_ARCHITECTURE.md | v1.0 prepared for review; separate from calculator architecture. |
| docs/increments/calculator-v2-recovery.md | Existing approved recovery specification, reported locally. |
| docs/increments/increment-00-ui.md | v1.0 prepared for review; DMI included. |
| docs/PROJECT_STATUS.md | This living tracker. |
| docs/DECISIONS.md | Optional future decision log; no separate document required now. |
| docs/analysis-engine/ | Future AES entries; create when actual formulas are planned. |
| docs/review-copies/ | Historical issued Word versions grouped by document family. |

Latest approved Markdown is authoritative; issued Word copies are historical review artifacts. Git retains Markdown revisions. Do not overwrite an approved specification with a draft. Active renamed calculator paths and links have been reconciled; deployment guidance now reflects the automatic versioned-release workflow. Existing Word copies remain unchanged; revised copies for formally versioned documents are pending owner formatting and issue. Historical status statements remain valid for their stated inspection dates.

## Outstanding decisions and deferred work

- Release checks: review complete staged/unstaged/untracked candidate, passing tests/build, CI, Cloudflare preview, and the last successful production deployment rollback point. CoinDCX-specific fees, quote units and multiplier conventions remain unverified limitations.
- Retain V2 contract quantity, BTC multiplier and quantity increment UI. Consider simplification during later UI work only with approval; current Increment 0 specification preserves the fields.
- Verify routing/charting dependencies against actual stable V2 in Increment 0. No paid services required for UI foundation, subject to existing hosting and licence limits.
- Shared feed schema, indicator math/thresholds, provider contracts, backend/database choice, budget and exact service targets are not finalised. Define in relevant increments.

## Next actions (in order)

1. Complete the authorized V2 commits, push and pull request; review CI and Cloudflare preview.
2. Before merge, confirm the last successful production deployment and rollback availability. Merge and release require separate explicit approval; package version changes on `main` trigger the release workflow, which creates the immutable version tag and GitHub Release.
3. After approved release/deployment, update this document with actual commit/tag, deployment verification and remaining limitations.
4. Obtain formal review of platform documents and arrange updated Word copies for revised versioned documents; preserve issued historical copies.
5. Approve Increment 0 implementation using docs/increments/increment-00-ui.md and docs/PLATFORM_ARCHITECTURE.md; create a feature branch from the verified baseline and follow AGENTS.md.

## Maintenance
Update after each verified milestone, not every discussion. Record the date, current branch/commit or release, completed work, test evidence, blockers and next approved action. Use Git for revision history. No separate Word copy is necessary for routine status changes.
