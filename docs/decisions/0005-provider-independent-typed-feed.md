# ADR 0005 Provider-independent typed feed

14 December 2026 · Owner approved with OP-INC-01A v0.1 and CR-027 · Batch 1 authorized

## Context

Increment 0 (`v3.0.0`) reads synthetic demo series directly from `src/platform/demo.ts` inside presentation components. Future technical and market engines (Increments 1B–4) and live provider integrations (Increment 5) require validated, normalized, provider-independent financial observations without coupling calculation logic to React components or external API schemas.

## Decision

Adopt a typed discriminated union observation contract (`candle` and `scalar`) with explicit metadata references, separate registries for assets, venues, providers, instruments, datasets, metrics, and series, and a narrow presentation adapter boundary between `src/data/` and `src/platform/`. Core `src/data/` modules must not import React, chart components, browser storage, or calculator modules.

## Alternatives and rationale

1. **Provider-specific UI or direct `demo.ts` imports**: fast initially, but couples presentation and future engines to vendor payloads and prevents unit/venue/currency isolation.
2. **Universal untyped value table**: flexible, but loses compile-time and runtime guarantees for OHLC invariants, units, contract types, and optional nullable fields.

The typed discriminated contract plus presentation adapter trades upfront mapping work for semantic integrity, unit safety, and provider portability.

## Consequences

- Existing platform registry IDs, chart configurations, local storage keys, and calculator modules remain stable.
- Two distinct synthetic input formats and a programmatic typed manual input boundary validate normalization without requiring live network access in Increment 1A.
- Future trade, funding, OI, options, and order-book contracts are documented as schema extensions and deferred until domain-specific validation is approved.

## Traceability

CDF-01, CDF-02, CDF-03, CDF-04, CDF-05, CDF-10; CR-011, CR-025, CR-027; FR-010, FR-011, FR-014, FR-017, FR-021, FR-101, FR-103, FR-104; NFR-002, NFR-007, NFR-008, NFR-010, NFR-011, NFR-023. See the [Increment 1A specification](../increments/increment-01a-common-data-feed.md), [Common Data Feed architecture](../research/COMMON_DATA_FEED_ARCHITECTURE.md), and [change register](../REQUIREMENTS_CHANGE_REGISTER.md).
