# OPTIONPILOT

## Development Roadmap

Bitcoin Market Intelligence & Trading Analysis Platform

OP-RM-001  •  Version 1.4  •  14 December 2026  •  Dynamic workspace planning for owner review

### Revision history

| Version | Date | Summary |
| --- | --- | --- |
| 1.0 | 04 Dec 2026 | Initial roadmap: prerequisite recovery, incremental platform development, dependencies and verification gates. |
| 1.1 | 04 Dec 2026 | Updated current preparation status and release-gate wording; increment sequence unchanged. |
| 1.2 | 04 Dec 2026 | Records the released calculator baseline and updates the Increment 0 scope and exit gate for asset navigation, bounded layouts and templates. |
| 1.3 | 05 Dec 2026 | Aligns the existing Increment 0 scope with direct grid interaction and standalone indicator graphs. |
| 1.4 | 14 Dec 2026 | Records the planned dynamic workspace refinement, preserves deferred capabilities and captures the proposed Increment 1A feasibility study. |

## 1. Planning principles

Planning reference is Platform SRS Iteration 3 (v3.2, 14 Dec 2026, FR-001–118 and NFR-001–025). Detailed increment specifications and the Analysis Engine Specification (AES) define the work and formulas.

Develop the existing application incrementally. Plan the current increment in depth, the next sufficiently for compatibility, and later work only at milestone level. SRS iterations, roadmap versions, platform increments and software release versions are independent. No calendar deadlines or release versions are assigned here.

## 2. Development sequence

Calculator v2.0.0 is the historical calculator baseline at `bdf8a64`. The platform foundation was released in v3.0.0. The latest recorded release is v3.2.0. See [current status](PROJECT_STATUS.md) for verification and release evidence.

| Stage | Outcome | Status at issue |
| --- | --- | --- |
| Preparation | Calculator V2 stabilisation, audit and approved release; platform documentation | Complete at the V2.0.0 merge baseline |
| 0 | UI skeleton and calculator integration | Released and complete in v3.0.0. [Production verification](VERIFICATION.md#v300-stage-b-production-verification) passed. |
| 0 refinement | Dynamic primary workspaces, resize overflow, focus and templates | Released in v3.0.0 with regular-only manual vertical-scale persistence |
| Doc Milestone A | Strategy, risk-based methodology & Increment 0 completion consolidation | Complete locally |
| Doc Milestone B | Consolidate completed parallel research drafts & 1A spec | Consolidated in `docs/research/`, `docs/business/`, `ADR-0005–0008` and `OP-INC-01A` v0.1 with Batch 1 approved |
| 1A | Common data feed network | Released and closed in v3.1.0 |
| 1B | Shared technical indicator engine | Released and closed in v3.1.0 |
| 1C | Design system and personalization | Released and closed in v3.2.0 |
| 2 | Futures calculations | Planned |
| 3 | Spot calculations | Planned |
| 4 | Options calculations | Planned |
| 5 | External API integration | Planned |
| 6 | Database and historical intelligence | Planned |
| 7+ | Remaining analysis, strategy, reporting, alerts and evaluation | Planned; sequence to refine |



## 3. Preparation and UI foundation

### Preparation

V2 recovery and audit corrections are included in the released main merge. The baseline passed 60 tests and the build. The project owner previously reported manual acceptance of the calculator. Preserve existing Word review versions and release history.

### Increment 0 — application foundation and UI skeleton

Retain calculator behavior and data while adding an extensible asset navigation system, the six category pages, reusable Bitcoin workspaces and global utilities. SRS trace includes FR-051–055, FR-058–060, FR-063, FR-098, FR-104–118 and NFR-007, NFR-013–015, NFR-022–025.

- Implement the approved dark visual tokens, provisional light palette, System appearance, compact responsive shell and app search.
- Implement the three bounded Workspace 1 regions and independent Workspace 2. Provide direct drag and resize, occupied-target swaps, keyboard actions, card conversion and dashboard templates.
- Implement reusable demonstration charts with modes, timeframes, attached panes, standalone indicators, overlays, levels, expansion, optional synchronization and chart templates. Defer financial indicator algorithms to 1B.
- Include detail inspection, page-specific catalogues and report and strategy scaffolds. Defer account backend services, live feeds, trade execution, real alerts and detailed analytical content.

The [planned refinement](increments/increment-00-ui.md) extends the local baseline with responsive dynamic geometry and two independent primary workspaces. Preserve Workspace 2 and calculator compatibility. Implement only after owner review and subsequent authorization, in WP-A geometry, WP-B state and persistence, WP-C composition and interaction, and WP-D focus, graph boundary and system checks.

Defer broader UI and UX refinement, advanced mobile configuration, touch-based drag and resize, cross-device synchronization, in-section individual graph maximization, specialized graph formats and compact chart formats, and additional user-created workspaces. Retain these items in the [change register](REQUIREMENTS_CHANGE_REGISTER.md).

Exit gate: owner review of the implementation report and responsive behaviour, CI and preview after approval, then explicit approval for release actions. Later iterations retain the common-feed and indicator-engine milestones.

### Multi-market strategy and Documentation Milestone B

OptionPilot targets comprehensive multi-market financial intelligence across cryptocurrency, Indian equities, and US equities, delivered incrementally. Bitcoin and the existing Bitcoin analysis framework remain the immediate priority; Ethereum and Solana are included in the proposed instrument universe while building reusable, market-independent infrastructure (`CR-016`). Comprehensive multi-market functionality is not required before delivering useful Bitcoin intelligence.

**Consolidated Documentation Milestone B research** (drafts integrated; vendor terms, pricing, formulas, and market/funding claims remain unverified leads):
- [Financial Metric Dictionary](research/FINANCIAL_METRIC_DICTIONARY.md)
- [API feasibility](research/API_FEASIBILITY.md)
- [Build-versus-buy analysis](research/BUILD_VS_BUY_ANALYSIS.md)
- [Visualization feasibility](research/VISUALIZATION_FEASIBILITY.md)
- [Founder development and funding readiness](business/FOUNDER_DEVELOPMENT_AND_FUNDING_READINESS.md)
- [Database and storage feasibility](research/DATABASE_AND_STORAGE_FEASIBILITY.md)
- [Commercial data rights and costs](research/COMMERCIAL_DATA_RIGHTS_AND_COSTS.md)
- [Common Data Feed architecture](research/COMMON_DATA_FEED_ARCHITECTURE.md)
- [Approved Increment 1A specification (`OP-INC-01A` v0.1)](increments/increment-01a-common-data-feed.md) and [ADR-0005](decisions/0005-provider-independent-typed-feed.md)–[ADR-0008](decisions/0008-financial-fixtures-vs-display-fixtures.md)

## 4. Shared data and calculation foundations

### Increment 1A — common data feed network

Depends on Increment 0 presentation interfaces. SRS focus: FR-010–017, 021, 101, 103–104; NFR-001–002, 007–008, 011, 019, 023.

- Define typed observation contracts and metric registry: asset, market, instrument, provider, exchange, timestamp, interval, unit, coverage, availability and provenance. Separate raw and derived values.
- Build provider-independent mock/manual adapters, validation, normalization, deduplication, freshness status and time alignment. Expose compatible query/distribution interfaces to UI and analytical consumers; distinguish demo from real observations.
- Declare required/optional inputs and missing-data behavior; do not couple calculations to visible charts. Keep schema compatible with future persistence and asynchronous ingestion.
- Perform early API feasibility research: endpoint coverage, units, data history, costs, licensing, refresh limits and fallbacks. No production API integration or database yet.

CR-011 early API and visualization feasibility leads are consolidated in [API feasibility](research/API_FEASIBILITY.md) and [Visualization feasibility](research/VISUALIZATION_FEASIBILITY.md) (unverified candidate inventories; live POCs `API-01–12` and `VIS01–10` remain unexecuted, and production provider integration stays in Increment 5). The formal [Increment 1A specification (`OP-INC-01A` v0.1)](increments/increment-01a-common-data-feed.md) and [ADR-0005](decisions/0005-provider-independent-typed-feed.md)–[ADR-0008](decisions/0008-financial-fixtures-vs-display-fixtures.md) were approved on 14 December 2026. Implementation authorization covers Batch 1 (WP-A and WP-B).

Exit gate: common feed specification and data dictionary approved; deterministic fixtures flow through shared interfaces to UI; tests cover units, timing, missing/invalid data and isolation. Provider assumptions and gaps documented.

### Increment 1B — common technical indicator engine

Depends on 1A. SRS focus: FR-024, 052–053, 102–104; NFR-002, 011–012. Define AES entries before implementation: formulas, input series, parameters, warm-up, units, edge cases and tests.

- Implement shared OHLCV-based indicators in approved batches: volume, RSI, MACD, OBV, SMA/EMA, ATR, DMI/ADX, VWAP, Bollinger Bands and Stochastic RSI. VWAP and volume profile must use appropriate data and explicitly stated assumptions.
- Expose calculated series through the shared interface; separate display toggles from calculation schedules. Actual aggressor-side CVD belongs to market-specific trade data processing, not an OHLCV proxy.
Exit gate: validated numerical fixtures/reference outputs, warm-up and missing-data handling, independent UI toggles, shared consumption by later engines; test/build pass.

## 5. Market calculation increments

### Increment 1C and the account architecture track

[OP-INC-01C v0.2](increments/increment-01c-design-system.md) was released and closed in v3.2.0. It covers design tokens, workspace focus and tables, Settings, local personalization, formatting, transparency pages and the Academy and guest access foundations. The [product workstreams](increments/increment-01c-workstreams.md) record the approved batching model. Schedule [account and security architecture](decisions/0011-account-infrastructure-roadmap.md) soon after 1C. Its implementation depends on separate identity, authorization and migration requirements. [Stage B record](VERIFICATION.md#v320-stage-b-production-verification)

| Increment | Scope and deliverable |
| --- | --- |
| 2 — Futures | OI, funding, futures CVD, volume, liquidations, change detection and price/positioning patterns. AES and tested futures calculations using shared feed fixtures. |
| 3 — Spot | Spot CVD, volume, demand/imbalance, price structure and spot/futures divergence. AES and tested spot calculations using shared inputs. |
| 4 — Options | IV, term structure, skew, chain positioning, Greeks, expected moves and expiry metrics. Reuse verified calculator math; AES and tested options calculations. |

Dependencies: 1A/1B precede market calculations; later modules reuse earlier outputs as needed. For each increment, approve metric-specific formulas, thresholds, evidence, units and test fixtures before implementation. No unvalidated signal is presented as a trade instruction. SRS focus: FR-023–035, 061–078 as relevant; full strategy evaluations follow later.



## 6. Integration and later capabilities

| Increment | Scope / completion condition |
| --- | --- |
| 5 — API integration | Connect approved providers to the common feed; validate actual endpoint data, quotas, source timestamps, session closures, fallback, licensing and error handling. Complete when supported live inputs reach calculation engines with verified provenance and freshness. Unsupported sources remain explicitly unavailable. |
| 6 — Database and history | Implement persistence for permitted time series, analysis snapshots, report versions, levels and scenario lifecycle; queries, comparisons, backfill, migrations, backup and recovery. Complete when historical records are reproducible and restore tests pass. |
| 7+ — Remaining features | Complete macro, news, ETF and on-chain analysis; combined patterns, regimes, levels/scenarios; scheduled/on-demand reports; strategy-specific evaluations; calendar, alerts, authentication, health, exports and evaluation/backtesting. Split into approved increments as needed. |

SRS focus: Increment 5 — FR-001–017, 096–097; Increment 6 — FR-018–022, 040–050; Increment 7+ — remaining analytical, reporting, strategy, monitoring and administration capabilities. These references indicate emphasis, not exclusive assignments. Full traceability and exact scope belong in each increment specification.

## 7. Common completion and release gates

| Gate | Evidence required |
| --- | --- |
| Plan and approve | Scope, SRS references, dependencies, acceptance criteria, AES/data specifications where relevant. |
| Implement | Existing project, feature/iteration branch, modular changes, preserved calculator and user data. Follow AGENTS.md. |
| Verify | Requirement coverage, regression and new tests, npm test and npm run build (npm.cmd on Windows if needed), appropriate UI/data checks; report actual failures and limits. |
| Review | Review diff and implementation report; resolve release blockers; record deferred issues and update verification records. |
| Release if approved | Explicitly authorize Git/release actions; CI, preview, package-version review, known-good rollback and production verification. The existing workflow creates the immutable version tag and GitHub Release after approved merge; do not duplicate it manually. |

## 8. Dependencies and open decisions

Data availability, licensing and budget are unverified; real-time marketwide CVD, liquidation heatmaps and CoinDCX-specific conventions may require paid or unavailable feeds. Validate early during 1A; refine in 5. Before persistent or live production operation, resolve backend/security, access control, retention, availability and cost. No live or demo data may be mistaken for one another. Service targets in the SRS remain provisional.

The roadmap adds no new financial formulas or validated thresholds. It records the agreed order and proposes milestone gates; exact future implementation scopes, versions and dates remain open. Review and revise this roadmap as increments finish.
