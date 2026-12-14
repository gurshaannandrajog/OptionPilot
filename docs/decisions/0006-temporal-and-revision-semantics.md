# ADR 0006 Temporal and revision semantics

14 December 2026 · Owner approved with OP-INC-01A v0.1 and CR-027 · Batch 1 authorized

## Context

Financial observations arrive with distinct event periods, publication/availability times, and provider revisions. Naive last-writer-wins overwrites, implicit forward-filling, or using observation period end as availability time introduce lookahead bias and silent data corruption in point-in-time (`asOfMs`) analysis.

## Decision

Use UTC epoch milliseconds (`safe integer`) at the core feed boundary, converting to seconds only at the chart renderer edge. Represent intervals as half-open `[start, end)`. Enforce conservative point-in-time filtering using explicit `availability` timestamps (unknown availability cannot pass strict point-in-time filtering). Reject final-to-preliminary regressions and same-revision conflicting payloads; retain deterministic revision lineage and bounded version history for replay/as-of queries. Keep missing fields `null` rather than `0`, and do not interpolate or forward-fill gaps by default.

## Alternatives and rationale

1. **Last-writer-wins with implicit gap filling**: simpler storage, but silently overwrites historical corrections and introduces lookahead bias and false completeness.
2. **Event-time-only queries**: insufficient for delayed macro/ETF/on-chain publications where release time differs from observation period.

Explicit availability, half-open UTC boundaries, and deterministic revision rules require more metadata per record but prevent lookahead bias and silent data loss.

## Consequences

- Coherent candle rollup (`1m` to `5m`/`15m`/`1h`) marks aggregates incomplete if any constituent candle is missing, and propagates `null` for absent optional fields.
- Session-dependent equity intervals require calendar metadata and return an explicit unsupported status until real calendar processing is implemented.
- Ingestion clock is injected for deterministic testing.

## Traceability

CDF-06, CDF-07, CDF-08, CDF-09; CR-025, CR-027; FR-011, FR-013, FR-014, FR-015, FR-016, FR-021, FR-101, FR-103; NFR-001, NFR-002, NFR-007, NFR-010, NFR-017, NFR-021. See the [Increment 1A specification](../increments/increment-01a-common-data-feed.md) and [change register](../REQUIREMENTS_CHANGE_REGISTER.md).
