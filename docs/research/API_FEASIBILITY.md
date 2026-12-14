# API provider feasibility — research consolidation

14 Dec 2026 · Preliminary candidate inventory, not a tested integration or licence clearance. Endpoint names and commercial plan references from prior discussions are leads; re-check current official documentation and terms before collecting or buying. No requests or live integration executed for this package.

| Candidate | Technical lead | Primary gap |
|---|---|---|
| Binance spot | `/api/v3/klines`, aggTrades, depth; Binance Vision historical files | Taker-buy volume semantics, history, live and bulk terms distinct |
| Binance derivatives | `/fapi/v1/klines`, openInterest, `/futures/data/openInterestHist`, fundingRate | History window, weights, linear/inverse conventions |
| Bybit | v5 market kline/instruments-info/open-interest/funding/history/tickers, publicTrade.{symbol}, allLiquidation.{symbol} | Liquidation batching and bankruptcy vs execution price; coverage/rights |
| OKX | v5 market candles/history-candles/history-trades, public open-interest/funding-rate-history/instruments | Contract size and settlement conventions; restrictions |
| Deribit | public/get_instruments, get_book_summary_by_currency, ticker, get_historical_volatility, get_volatility_index_data; markprice.options.{index_name} | Option multipliers, quote/settlement, IV/Greeks, rights |
| CoinDCX | Spot/futures docs; calculator-specific options chain/Greeks to verify | Options endpoints, fees and contract conventions unverified; redistribution restrictions |
| CoinGlass | Aggregated OI/funding/liquidations, CVD, heatmaps, options | Competing-product restrictions, derived data/retention rights, history by plan |
| CoinGecko | Prices, caps, supply, dominance | Commercial attribution and distribution agreement |
| Coinbase/Kraken | Spot market observations | Coverage and terms |
| On-chain | Coin Metrics, Glassnode, CryptoQuant; DefiLlama for ecosystem liquidity | Metric definitions, plan/rights, chain coverage |
| Macro | BLS, BEA, Treasury, NY Fed, FRED/ALFRED, RBI; issuer ETF disclosures | Release vintage, data-specific notices and revisions |
| India | NSE/BSE authorized data vendors, TrueData, Global Datafeeds; broker API candidates | Broker licence not public redistribution, exchange permissions |
| US | Massive, Databento, Alpaca, Twelve Data, Finnhub, FMP, Tiingo | Exchange/business licensing and actual instrument coverage |

Official starting points: https://developers.binance.com/ ; https://github.com/binance/binance-public-data ; https://bybit-exchange.github.io/docs/v5/intro ; https://www.okx.com/docs-v5/en/ ; https://docs.deribit.com/ ; https://docs.coindcx.com/ ; https://www.coinglass.com/pricing ; https://www.coingecko.com/en/api/pricing ; https://fred.stlouisfed.org/ . Links are research leads, not freshly revalidated here.

## POC gates

API-01 metadata BTC/ETH/SOL; 02 candle timestamp and units; 03 historical coverage/gaps; 04 signed volume/CVD compare; 05 OI contract/notional; 06 funding duration/sign; 07 chain instrument identity/multiplier; 08 reconnect and sequence gaps; 09 batching/weighted limits/backoff; 10 storage and bandwidth measurement; 11 display/derived/retention/redistribution rights; 12 independent source comparison. Select only tests needed for current risk. No unauthorized capture. No API keys in client. REST history/snapshot, streaming events, bulk backfill via distinct adapters. Collect once, shared cache, retry/backoff, gap recovery; no browser-per-user polling. Discrepancy is evidence of differing coverage, not automatically provider error.

Request model: 8 endpoints × 3 instruments × 60 × 24 × 30 = 1,036,800 calls/month at one-minute separate polling. Excludes weights, pagination and retries. Match cadence to source (CPI monthly, funding events, candles closed vs current). Fallback requires comparable coverage, unit and permission; label source change. Live POC only by separate authorization; production acquisition increment 5.
