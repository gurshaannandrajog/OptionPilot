import { indicatorIds } from './chartConfig';
import type { IndicatorId } from './chartConfig';

export const categories = [
  { id: 'indian', title: 'Indian markets', icon: 'landmark' },
  { id: 'us', title: 'US markets', icon: 'chart' },
  { id: 'crypto', title: 'Crypto', icon: 'bitcoin' },
  { id: 'commodities', title: 'Commodities', icon: 'box' },
  { id: 'metals', title: 'Metals', icon: 'layers' },
  { id: 'coming-soon', title: 'Coming soon', icon: 'clock' },
] as const;

export interface Metric {
  id: string;
  title: string;
  unit?: string;
  chart?: boolean;
  study?: IndicatorId;
  detail?: string;
}

export interface WorkspacePage {
  id: string;
  path: string;
  title: string;
  navigation?: string;
  group: string;
  metrics: string[];
  panels: string[];
  calculator?: boolean;
}

export interface Asset {
  id: string;
  title: string;
  category: typeof categories[number]['id'];
  symbols: readonly string[];
  quote: string;
  metrics: readonly Metric[];
  markets: readonly Metric[];
  indicators?: readonly IndicatorId[];
  pages: readonly WorkspacePage[];
  defaults: { timeframe: string; chart: string; watchlistSize: number };
}

const metric = (id: string, title: string, unit?: string, detail?: string): Metric => ({
  id, title, unit, chart: !!unit, detail,
});

const metrics = [
  metric('price', 'Bitcoin price', 'USD', 'overview'),
  metric('oi', 'Open interest', 'USD', 'futures'),
  metric('funding', 'Funding rate', '%', 'futures'),
  metric('spot-cvd', 'Spot CVD', 'BTC', 'spot'),
  metric('futures-cvd', 'Futures CVD', 'BTC', 'futures'),
  metric('liquidations', 'Liquidations', 'USD', 'futures'),
  metric('iv', 'ATM implied volatility', '%', 'options'),
  metric('etf-flow', 'ETF net flows', 'USD', 'etf'),
  metric('volume', 'Trading volume', 'BTC', 'spot'),
  metric('bias', 'Directional bias', undefined, 'analysis'),
  metric('regime', 'Market regime', undefined, 'analysis'),
  metric('levels', 'Critical levels', undefined, 'levels'),
  metric('scenarios', 'Conditional scenarios', undefined, 'levels'),
  metric('catalysts', 'Upcoming catalysts', undefined, 'events'),
  metric('news', 'Bitcoin news', undefined, 'events'),
  metric('expiry', 'Options expiries', undefined, 'options'),
  metric('max-pain', 'Max pain', 'USD', 'options'),
  metric('strike-oi', 'Strike concentration', 'USD', 'options'),
  metric('expected', 'Expected move', 'USD', 'options-buying'),
  metric('greeks', 'Options Greeks', undefined, 'options-buying'),
  metric('spread', 'Bid–ask spread', 'USD', 'options-buying'),
  metric('iv-term', 'IV term structure', '%', 'options'),
  metric('etf-in', 'ETF inflows', 'USD', 'etf'),
  metric('etf-out', 'ETF outflows', 'USD', 'etf'),
  metric('etf-cumulative', 'Cumulative ETF flows', 'USD', 'etf'),
  metric('etf-streak', 'ETF flow streak', undefined, 'etf'),
  metric('risk', 'Trade risk', undefined, 'futures-trading'),
  metric('leverage', 'Margin and leverage', undefined, 'futures-trading'),
  metric('zones', 'Accumulation zones', undefined, 'spot-accumulation'),
  metric('drawdown', 'Historical drawdown', '%', 'spot-accumulation'),
  metric('inflation', 'Inflation', '%', 'macro'),
  metric('yields', 'US Treasury yields', '%', 'macro'),
  metric('dollar', 'US Dollar Index', 'index', 'macro'),
  metric('rates', 'Policy rates', '%', 'macro'),
  metric('employment', 'Employment data', undefined, 'macro'),
  metric('confidence', 'Analysis confidence', undefined, 'analysis'),
  metric('freshness', 'Data freshness'),
];

const markets = [
  ['eth', 'Ethereum', 'USD'], ['eth-btc', 'ETH / BTC', 'BTC'],
  ['gold', 'Gold', 'USD'], ['silver', 'Silver', 'USD'], ['oil', 'Crude oil', 'USD'],
  ['ndx', 'Nasdaq 100', 'index'], ['spx', 'S&P 500', 'index'], ['nvda', 'Nvidia', 'USD'],
  ['dxy', 'US Dollar Index', 'index'], ['vix', 'VIX', 'index'],
  ['us2y', 'US 2Y Treasury yield', '%'], ['us10y', 'US 10Y Treasury yield', '%'],
].map(([id, title, unit]) => metric(id, title, unit, 'macro'));

const pages: WorkspacePage[] = [
  { id: 'overview', path: '', title: 'Bitcoin Overview', navigation: 'Overview', group: 'Workspace',
    metrics: ['price', 'oi', 'funding', 'spot-cvd', 'futures-cvd', 'liquidations', 'iv', 'etf-flow', 'bias', 'regime', 'levels', 'scenarios', 'catalysts', 'news', 'expiry', 'freshness'],
    panels: ['Market structure', 'Order flow', 'Key insights', 'ETF flow summary', 'News & catalysts', 'Levels & scenarios', 'Source coverage'] },
  { id: 'analysis', path: 'analysis', title: 'Comprehensive Analysis', group: 'Workspace',
    metrics: ['bias', 'regime', 'levels', 'scenarios', 'confidence', 'freshness', 'price'],
    panels: ['Executive summary', 'Changes since last report', 'Market structure', 'Spot and futures', 'Options positioning', 'Macro, ETF and news', 'Levels and scenarios', 'Events and monitoring', 'Data quality and sources'] },
  { id: 'futures', path: 'markets/futures', title: 'Futures', group: 'Market intelligence',
    metrics: ['oi', 'funding', 'futures-cvd', 'liquidations', 'price', 'volume'],
    panels: ['Positioning', 'Liquidation detail', 'Combined patterns', 'Changes and sources'] },
  { id: 'spot', path: 'markets/spot', title: 'Spot', group: 'Market intelligence',
    metrics: ['price', 'spot-cvd', 'volume'], panels: ['Spot order flow', 'Volume structure', 'Changes and sources'] },
  { id: 'options', path: 'markets/options', title: 'Options', group: 'Market intelligence',
    metrics: ['iv', 'oi', 'iv-term', 'expiry', 'max-pain', 'strike-oi', 'greeks', 'spread', 'expected'],
    panels: ['Volatility term structure', 'Strike positioning', 'Expiry calendar', 'Changes and sources'] },
  { id: 'macro', path: 'markets/macro', title: 'Macro', group: 'Market intelligence',
    metrics: ['dollar', 'yields', 'rates', 'inflation', 'employment', 'catalysts'],
    panels: ['Rates and currency', 'Equities and commodities', 'Cross-market context', 'Changes and sources'] },
  { id: 'etf', path: 'markets/etf', title: 'ETF Flows', group: 'Market intelligence',
    metrics: ['etf-flow', 'etf-in', 'etf-out', 'etf-cumulative', 'etf-streak'],
    panels: ['Daily flows', 'Cumulative trend', 'Flow streak', 'Changes and sources'] },
  { id: 'events', path: 'markets/events', title: 'News & Events', group: 'Market intelligence',
    metrics: ['news', 'catalysts', 'expiry'], panels: ['Bitcoin news', 'Economic events', 'Options expiries'] },
  { id: 'options-buying', path: 'strategies/options', title: 'Options Buying', group: 'Strategies', calculator: true,
    metrics: ['bias', 'expected', 'iv', 'expiry', 'greeks', 'spread', 'levels', 'scenarios'],
    panels: ['Trading suitability', 'Conditional setups', 'Risk review'] },
  { id: 'futures-trading', path: 'strategies/futures', title: 'Futures Trading', group: 'Strategies',
    metrics: ['price', 'oi', 'funding', 'futures-cvd', 'liquidations', 'risk', 'leverage'],
    panels: ['Market conditions', 'Position sizing and risk', 'Conditional trade planning'] },
  { id: 'spot-accumulation', path: 'strategies/spot', title: 'Spot Accumulation', group: 'Strategies',
    metrics: ['price', 'etf-flow', 'levels', 'zones', 'drawdown'],
    panels: ['Higher-timeframe structure', 'Potential accumulation zones', 'Capital allocation'] },
  { id: 'analysis-history', path: 'history/analysis', title: 'Analysis History', group: 'Research',
    metrics: ['confidence', 'bias', 'regime'], panels: ['Historical reports', 'Report comparisons', 'Conclusion tracking'] },
  { id: 'market-history', path: 'history/market', title: 'Historical Market Data', group: 'Research',
    metrics: ['price', 'volume', 'oi', 'funding'], panels: ['Historical observations', 'Source coverage'] },
  { id: 'levels', path: 'research/levels', title: 'Levels & Scenarios', group: 'Research',
    metrics: ['price', 'levels', 'scenarios', 'max-pain'], panels: ['Level lifecycle', 'Scenario lifecycle', 'Supporting observations'] },
];

export const assets: readonly Asset[] = [{
  id: 'bitcoin', title: 'Bitcoin', category: 'crypto', symbols: ['BTC', 'BTC/USD'], quote: 'USD',
  metrics, markets, pages, indicators: indicatorIds, defaults: { timeframe: '1h', chart: 'price', watchlistSize: 6 },
}];

export const utilities = [
  { path: '/calculators', title: 'Calculators', group: 'Utilities' },
  { path: '/alerts', title: 'Alerts', group: 'Utilities' },
  { path: '/data-health', title: 'Data Health', group: 'Utilities' },
  { path: '/profile', title: 'Profile', group: 'Account' },
  { path: '/settings', title: 'Settings', group: 'Account' },
];

export const categoryPath = (id: string) => '/category/' + id;
export const assetPath = (asset: Asset, page?: WorkspacePage) =>
  '/assets/' + asset.id + (page?.path ? '/' + page.path : '');

export function resolveAsset(assetId: string | undefined, path = '') {
  const asset = assets.find(candidate => candidate.id === assetId);
  const page = asset?.pages.find(candidate => candidate.path === path.replace(/\/$/, ''));
  return asset && page ? { asset, page } : undefined;
}
