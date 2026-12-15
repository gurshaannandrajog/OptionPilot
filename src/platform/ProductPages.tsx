import { useState } from 'react';
import { ArrowRight, BookOpen, ChartNoAxesCombined, ChevronRight, Shield } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { useT } from './i18n';

export const productLinks = [
  { path: '/about', title: 'About OptionPilot' },
  { path: '/roadmap', title: 'Roadmap' },
  { path: '/methodology', title: 'Data and methodology' },
  { path: '/academy', title: 'Academy' },
  { path: '/login', title: 'Sign in' },
  { path: '/register', title: 'Register' },
] as const;

const topics = [
  { id: 'glossary', group: 'Glossary', title: 'Reading price and volume', draft: 'A price is a quoted value for an asset in a specific currency. Base volume measures the quantity of the asset in a period. A price observation and a volume observation have different units and should not be added or compared as equivalent amounts.' },
  { id: 'sma', group: 'Technical indicators', title: 'Simple moving average (SMA)', draft: 'An SMA is the arithmetic mean of the trailing closing prices over the chosen period. The first complete result requires a full window of eligible bars. Longer windows react more slowly to the most recent close.' },
  { id: 'rsi', group: 'Technical indicators', title: 'Relative strength index (RSI)', draft: 'OptionPilot applies Wilder smoothing to gains and losses in closing prices. The normalized measure is displayed on a scale from 0 to 100. Missing input and unavailable results stay visible as gaps.' },
  { id: 'vwap', group: 'Technical indicators', title: 'Volume-weighted average price (VWAP)', draft: 'OptionPilot weights the typical candle price, the mean of high, low and close, by base volume. Its intraday anchor is 00:00 UTC. The result is a candle approximation and depends on eligible history from the anchor.' },
  { id: 'futures', group: 'Futures', title: 'Open interest and funding' },
  { id: 'spot', group: 'Spot', title: 'Spot market observations' },
  { id: 'options', group: 'Options', title: 'Option premiums and scenario risk' },
] as const;
export const academyLinks = topics.map(topic => ({ path: '/academy/' + topic.id, title: topic.title }));

export function topicForMetric(id: string) {
  switch (id) {
    case 'price':
    case 'volume': return 'glossary';
    case 'indicator:sma': return 'sma';
    case 'indicator:rsi': return 'rsi';
    case 'indicator:vwap': return 'vwap';
  }
}

function PageHeading({ title }: { title: string }) {
  const t = useT();
  return <header className="op-section-title"><h1>{t(title)}</h1></header>;
}

const information = {
  about: {
    title: 'About OptionPilot',
    sections: [
      ['Markets and scenario tools', 'OptionPilot combines configurable market dashboards with local BTC options scenario analysis. The current dashboards use synthetic data for exploring layouts and chart behavior.'],
      ['Product vision', 'OptionPilot is being developed around explainable market analysis, practical risk tools and financial education. The roadmap records the status of those capabilities.'],
    ],
  },
  roadmap: {
    title: 'Roadmap',
    sections: [
      ['Released in v3.1.0', 'The Common Data Feed and technical indicator engine provide source-aware synthetic Bitcoin candles and supported indicator calculations. The options calculator and saved plans remain available locally.'],
      ['Planned', 'Broader market coverage, researched analysis modules and online account infrastructure require further specification and verification.'],
      ['Deferred', 'Live data access, cloud synchronization and billing are outside this increment.'],
    ],
  },
  methodology: {
    title: 'Data and methodology',
    sections: [
      ['Demonstration data', 'The workspace uses coherent synthetic candle history and, for selected displays, separately labelled fictional fixtures. These values are not live or historical market observations. Empty mode shows unavailable states.'],
      ['Technical indicators', 'Supported candle studies use eligible input history, explicit seed and anchor rules, and keep unavailable values as gaps. Chart and metric source labels distinguish computed series from display fixtures.'],
      ['Options calculator', 'Calculator estimates depend on the inputs, USD/INR rate and modelling assumptions you provide. Review the formula assumptions and limitations in the calculator before interpreting a scenario.'],
      ['Local data', 'OptionPilot stores preferences, layouts and scenarios in this browser. The workspace calculates from bundled demo inputs. Online accounts and cloud synchronization are unavailable.'],
    ],
  },
} as const;

export function InformationPage({ page }: { page: keyof typeof information }) {
  const t = useT();
  const { title, sections } = information[page];
  return <><PageHeading title={title} /><article className="op-content-page op-information-page">
    {sections.map(([label, body]) => <section key={label}><h2>{t(label)}</h2><p>{t(body)}</p></section>)}
    <div className="op-content-links">
      <Link to="/methodology">{t('Data and methodology')}<ArrowRight size={16} /></Link>
      <Link to="/academy">{t('Academy')}<ArrowRight size={16} /></Link>
    </div>
  </article></>;
}

export function Academy() {
  const t = useT();
  const { topic: selected } = useParams();
  const topic = topics.find(item => item.id === selected);
  const [query, setQuery] = useState('');
  const term = query.trim().toLocaleLowerCase();
  const matches = topics.filter(item => [item.title, item.group, t(item.title), t(item.group)]
    .some(value => value.toLocaleLowerCase().includes(term)));
  return <><PageHeading title={t("Academy")} /><div className="op-content-page op-academy">
    {selected ? <article className="op-content-card">
      <Link to="/academy">{t('All Academy topics')}</Link>
      {topic ? <>
        <p>{t(topic.group)}</p>
        <h2>{t(topic.title)}</h2>
        {'draft' in topic ? <><p className="op-topic-status">{t('Draft article · English')}</p><p lang="en">{topic.draft}</p></>
          : <p>{t('This topic is planned.')}</p>}
        <Link to="/methodology">{t('Data and methodology')}</Link>
      </> : <p role="status">{t('Academy topic unavailable.')}</p>}
    </article> : <>
      <label className="op-academy-search"><BookOpen size={19} aria-hidden="true" />
        <input type="search" aria-label={t('Search Academy topics')} placeholder={t('Search Academy topics')}
          value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      <div className="op-academy-topics">{matches.map(item => <Link key={item.id} to={'/academy/' + item.id} className="op-content-card">
        <span>{t(item.group)}</span><h2>{t(item.title)}</h2>
        <span className="op-topic-status">{t('draft' in item ? 'Draft article · English' : 'Planned')}</span><ChevronRight size={17} aria-hidden="true" />
      </Link>)}</div>
      {!matches.length && <p role="status">{t('No matching Academy topics.')}</p>}
    </>}
  </div></>;
}

export function AccountPreview({ registration = false }: { registration?: boolean }) {
  const t = useT();
  return <section className="op-content-page op-account-preview">
    <div className="op-account-intro">
      <ChartNoAxesCombined size={30} aria-hidden="true" />
      <h1>{t(registration ? 'Create an OptionPilot account' : 'Sign in to OptionPilot')}</h1>
      <p>{t('Your market workspace and BTC options calculator are available as a guest.')}</p>
    </div>
    <div className="op-content-card op-guest-card">
      <Shield size={22} aria-hidden="true" />
      <h2>{t('Online accounts are unavailable')}</h2>
      <p>{t('Continue with the data and layouts saved in this browser.')}</p>
      <Link className="op-continue" to="/">{t('Continue as guest')}<ArrowRight size={17} aria-hidden="true" /></Link>
      <Link to={registration ? '/login' : '/register'}>{t(registration ? 'Sign-in preview' : 'Registration preview')}</Link>
    </div>
  </section>;
}

export function ProductFooter({ variant }: { variant: 'full' | 'compact' | 'minimal' }) {
  const t = useT();
  return <footer className={'op-product-footer op-footer-' + variant}>
    <div><Link to="/about">OptionPilot</Link>
      {variant !== 'minimal' && <p>{t('Educational and analytical tools. Demonstration data is synthetic.')}</p>}
    </div>
    <nav aria-label={t('Footer navigation')}>
      {variant === 'full' && <Link to="/">{t('Markets')}</Link>}
      {productLinks.filter(({ path }) => path !== '/register' && (variant === 'full' || ['/methodology', '/academy'].includes(path)))
        .map(link => <Link key={link.path} to={link.path}>{t(link.title)}</Link>)}
    </nav>
  </footer>;
}
