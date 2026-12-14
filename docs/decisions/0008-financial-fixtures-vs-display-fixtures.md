# ADR 0008 Financial fixtures versus display fixtures

14 December 2026 · Owner approved with OP-INC-01A v0.1 and CR-027 · Batch 1 authorized

## Context

In `v3.0.0`, `src/platform/demo.ts` generates 110 synthetic price points and independent per-period synthetic indicator waves for workspace demonstration. Reusing those independent visual waves as ground-truth financial test inputs would invalidate numerical verification, whereas altering them directly could break existing Increment 0 presentation regressions.

## Decision

Preserve existing Increment 0 display fixture behavior in a clearly marked display-only namespace routed through the presentation adapter, and create separate, coherent, deterministic financial fixtures (such as 1-minute UTC crypto candles for `1m` → `5m`/`15m`/`1h` rollup and point-in-time tests) for feed and engine verification. Label both `synthetic` so neither can be mistaken for live or verified market data.

## Alternatives and rationale

1. **Overwrite `demo.ts` waves with coherent OHLCV**: risks breaking existing Increment 0 visual regression expectations and couples UI demo aesthetics to financial test data.
2. **Test financial aggregation against independent visual waves**: produces invalid numerical assertions.

Separating coherent financial fixtures from legacy visual fixtures preserves `v3.0.0` presentation behavior while enabling rigorous deterministic feed tests.

## Consequences

- Existing routes, calculator behavior, persisted layouts, and Demo/Empty modes remain intact.
- Fictional display-only indicator and overlay fixtures are never represented as calculated financial metrics.
- Increment 1B indicator calculations will consume coherent feed series rather than legacy display waves.

## Traceability

CDF-09, CDF-10, CDF-11; CR-018, CR-025, CR-027; FR-015, FR-021, FR-101, FR-104; NFR-002, NFR-007, NFR-019, NFR-023. See the [Increment 1A specification](../increments/increment-01a-common-data-feed.md) and [change register](../REQUIREMENTS_CHANGE_REGISTER.md).
