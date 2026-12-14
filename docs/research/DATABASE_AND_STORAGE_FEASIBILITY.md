# Database and storage feasibility — research consolidation

14 Dec 2026 · Preliminary estimates, not measured database usage. Proposed PostgreSQL operational store, Parquet/object archives, DuckDB local research; TimescaleDB and ClickHouse conditional on workload. No infrastructure purchase or migration. Increment 1A bounded in-memory repository; production integration 5, persistence 6.

## Sizing assumptions (decimal bytes, 365 days)

| Workload | Calculation | Estimated annual storage |
|---|---|---|
| One 1m crypto candle stream | 525,600 rows × 200 bytes | 105.12 MB |
| BTC/ETH/SOL × 3 venues × spot/perp | 18 streams × above | 1.892 GB (5 years 9.461 GB) |
| 9 perp OI streams at 5m | 946,080 × 100 bytes | 94.608 MB |
| 9 funding streams at illustrative 8h | 9,855 × 100 bytes | 0.986 MB |
| Trades at 10/100/500/1000/5000 events/s | rate × 31,536,000 × 80 bytes | 25.23/252.29 GB/1.261/2.523/12.614 TB |
| Order-book snapshot 200 total levels, 1Hz | 200 × 16 × 31,536,000 | 100.9 GB per stream; 10Hz ~1.009 TB |
| 1,000 option contracts sampled hourly/15m/5m/1m | contracts × samples/year × 200 bytes | 1.752/7.008/21.024/105.12 GB |
| Equity 1m, 252 days × 390 minutes × 200 bytes | 50/500/2000/5000/10000 instruments | 0.983/9.828/39.312/98.28/196.56 GB |

These exclude or simplify compression, indexes, backup/replication, actual event bursts, history coverage, extended sessions and operations. 200-byte candle assumption includes illustrative overhead; do not use as benchmark. Funding schedules vary. Signed volume aggregate can support candle-level CVD without raw trade retention, if source has compatible aggressor data. OI notional is distinct from quantity. Options snapshots selective coverage disclosed. Incremental book events require sequence, snapshot and gap recovery.

## Storage tiers and architecture

Operational PostgreSQL for instrument/series metadata, frequently queried observations, application data, reports and lineage; partition by measured workloads. TimescaleDB hypertables/aggregates/retention if useful and hosting permits. ClickHouse for large columnar trade/book analytics when justified; not now. Parquet archives with explicit schema/partitioning and object manifests; R2 candidate. DuckDB for local bounded analytics, Python research optional. Cache only as needed, no mandatory Redis. Preserve original permitted inputs to recalculate revised metrics. Retain all permitted useful daily/hourly/macro/OI/funding history; initial 1–5 years minute candles subject to data coverage/rights; select options/trades; continuous depth archive deferred. No permanent policy until actual rights and costs known. Collect once then share via backend, not per-user exchange calls. Continuous Node service and Cloudflare Workers/Durable Objects candidates, not committed deployment topology.

## Cost model (prior research leads; refresh before purchase)

Supabase public Pro starting $25/month, 8 GB included, additional disk $0.125/GB/month; free 500 MB allowance noted previously. R2 future Standard rate discussed $0.0185/GB-month after announced 2027 increase, 10 GB-month free allowance; dates and rates must be checked against current official pricing. Under those assumptions 100 GB archive ~$1.67/month storage only; 1 TB ~$18.32. Example 8 GB DB + 100 GB archive + $10 backend = ~$36.67/mo before data licensing and other costs. Excludes requests, extra compute, backup, taxes and delivery. No vendor quote. Sources to refresh: https://supabase.com/pricing ; https://developers.cloudflare.com/r2/pricing/ .

## Validation plan

DB-01 row sizes; 02 bounded history import; 03 time-range queries; 04 idempotence; 05 gaps/out-of-order; 06 CSV vs Parquet; 07 DuckDB query; 08 real trade/option workload; 09 backup/restore/migration; 10 recomputation from versioned inputs. Only relevant POCs before decision. 8 GB laptop: bounded representative samples, no entire exchange downloads. High-cost upfront identity, time, units, revisions, source rights and provenance; defer index, host, cache selection until measured. No benchmark run in this package.
