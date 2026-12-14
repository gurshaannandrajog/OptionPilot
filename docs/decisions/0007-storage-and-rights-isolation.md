# ADR 0007 Storage and rights isolation

14 December 2026 · Owner approved with OP-INC-01A v0.1 and CR-027 · Batch 1 authorized

## Context

Increment 1A needs deterministic ingestion, bounded storage, and rights-aware access checks without introducing live network acquisition, cloud databases, or unverified commercial data redistribution. Future increments (Increments 5–6) anticipate PostgreSQL operational storage and Parquet/object archives.

## Decision

Implement a bounded in-memory repository in Increment 1A behind a query/repository port whose semantics support future asynchronous PostgreSQL and Parquet/object archive adapters. Enforce dataset permission policies (`acquire`, `internalResearch`, `retain`, `publicDisplay`, `commercialUse`, `derivedCalculation`, `derivedDistribution`, `export`) before acquisition, retention, and query access, failing closed when rights are unknown or expired. Isolate `synthetic`, `manual`, `provider`, and `derived` origins so demo/manual data cannot contaminate real or public outputs.

## Alternatives and rationale

1. **Immediate PostgreSQL/cloud DB setup**: premature infrastructure cost and coupling before data contracts, rights, and real workloads are verified.
2. **Unbounded memory store without rights metadata**: risks memory exhaustion and accidental redistribution of restricted vendor data.

A bounded in-memory repository with explicit capacity limits, dataset/purpose policy enforcement, and async-ready consumer interfaces avoids premature infrastructure while preserving portability.

## Consequences

- Increment 1A adds no runtime database or network dependencies.
- Only original synthetic datasets and explicitly authorized samples are permitted; manual records are labeled unverified and are not proof of commercial rights.
- Production database topology, retention policies, and commercial licensing clearances remain gated on Increments 5–6 and the [Data Rights Register](../business/DATA_RIGHTS_REGISTER.md).

## Traceability

CDF-03, CDF-06, CDF-07, CDF-10; CR-014, CR-025, CR-027; FR-011, FR-013, FR-014, FR-101, FR-103, FR-104; NFR-007, NFR-010, NFR-011, NFR-017, NFR-019, NFR-020, NFR-023. See the [Increment 1A specification](../increments/increment-01a-common-data-feed.md), [Database and storage feasibility](../research/DATABASE_AND_STORAGE_FEASIBILITY.md), [Commercial data rights and costs](../research/COMMERCIAL_DATA_RIGHTS_AND_COSTS.md), and [change register](../REQUIREMENTS_CHANGE_REGISTER.md).
