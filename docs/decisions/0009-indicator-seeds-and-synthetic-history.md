# ADR 0009 Technical indicator seeds and synthetic price history

14 December 2026 · Owner approved with OP-INC-01B v0.1 and OP-AES-TI v0.1 · CR-029

## Decision

Apply pure, versioned calculations to bounded, eligible CDF candle ranges using explicit seed, gap and anchor semantics. Store derived channels and input evidence separately from source bars. Use a stable calculation history independent of viewport and chart style. The price chart and its computed studies use the same coherent synthetic source. Distinct native fixture histories retain distinct identities.

## Alternatives and consequences

Renderer-local calculations would make seeds depend on viewport and couple results to the renderer. Reusing independent display waves would give calculated plots unrelated to the shown price history. Coherent fixtures and immutable, bounded data reuse increase preparation cost and preserve reproducibility and source isolation. UTC-day candle VWAP is an approximation. OBV needs complete input from its declared anchor. Both expose insufficient coverage.

[Approved implementation scope and IND-01–12](../increments/increment-01b-technical-indicator-engine.md) · [Approved mathematics](../analysis-engine/technical-indicators-v0.1.md)
