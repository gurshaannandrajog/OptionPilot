import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Activity, ChevronDown, Download, HelpCircle, Languages, Menu, Moon, Settings, Sun, User, Wallet, Upload, X, Monitor } from 'lucide-react';
import { DEFAULT_SCENARIO } from './domain/types';
import type { Greeks, GreekBasis, GreekMode, PremiumMode, Scenario } from './domain/types';
import { validateDraft } from './domain/validation';
import { calculateDashboard } from './risk/calculator';
import {
  clearCalculatorData, deleteSaved, exportScenario, libraryKey, parseScenarioImport,
  readDraftRecord, readLibrary, recoverSaved, writeDraft, writeSaved,
} from './storage/scenarios';
import type { SavedScenario, ScenarioMetadata } from './storage/scenarios';
import { migrateScenario } from './storage/migration';
import type { LegacyScenario, MigrationChoices } from './storage/migration';
import { CalculatorResults, formatRange } from './components/CalculatorResults';
import { LegacyRecovery } from './components/LegacyRecovery';
import { number } from './utils/format';
import { readTheme } from './platform/preferences';
import type { Theme } from './platform/preferences';
import { controlLabel, useT } from './platform/i18n';

type NumericKey = { [K in keyof Scenario]: Scenario[K] extends number | null ? K : never }[keyof Scenario];

function safe<T>(read: () => T, fallback: T): T {
  try { return read(); } catch { return fallback; }
}

function NumericField({ label, unit, value, change, hint, blank }: {
  label: string; unit: string; value: number | null; change: (v: number | null) => void; hint?: string; blank?: null | 0;
}) {
  const t = useT();
  const [edit, setEdit] = useState<{ source: number | null; text: string }>();
  const display = edit && Object.is(edit.source, value) ? edit.text : value === null || Number.isNaN(value) ? '' : String(value);
  return <label className="field">
    <span>{controlLabel(t, label)}</span>
    <div><input inputMode="decimal" value={display} onChange={e => {
      const text = e.target.value;
      const next = text.trim() === '' ? blank === undefined ? NaN : blank
        : /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(text.trim()) ? Number(text) : NaN;
      setEdit({ source: next, text });
      change(next);
    }} /><small>{t(unit)}</small></div>
    {hint && <small className="field-hint">{t(hint)}</small>}
  </label>;
}

function Step({ number: step, title, children, description }: {
  number: number; title: string; children: ReactNode; description: string;
}) {
  const t = useT();
  return <section className="panel step" aria-labelledby={`step-${step}`}>
    <div className="step-head"><span className="step-num" aria-hidden="true">{step}</span><div>
      <h2 id={`step-${step}`}>{t(title)}</h2><p>{t(description)}</p>
    </div></div>
    {children}
  </section>;
}

function App({ embeddedTheme }: { embeddedTheme?: Theme }) {
  const t = useT();
  const [initialDraft] = useState(() => safe(readDraftRecord, null));
  const [scenario, setScenario] = useState(initialDraft?.scenario ?? DEFAULT_SCENARIO);
  const draftMetadata = useRef<ScenarioMetadata>(initialDraft?.metadata ?? {});
  const [draftRevision, setDraftRevision] = useState(0);
  const [theme, setTheme] = useState(readTheme);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [settings, setSettings] = useState(false);
  const [notice, setNotice] = useState('');
  const [library, setLibrary] = useState(() => safe(readLibrary, { saved: [], pending: [] }));
  const [name, setName] = useState(draftMetadata.current.name ?? '');
  const [recovering, setRecovering] = useState<LegacyScenario | null>(null);
  const mobileButton = useRef<HTMLButtonElement>(null);
  const sidebarClose = useRef<HTMLButtonElement>(null);

  function closeMobile(restoreFocus = true) {
    setMobileOpen(false);
    if (restoreFocus) mobileButton.current?.focus();
  }

  useEffect(() => {
    if (!mobileOpen) return;
    sidebarClose.current?.focus();
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        mobileButton.current?.focus();
      }
    };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [mobileOpen]);

  function persist(next: Scenario, message?: string) {
    setScenario(next);
    try {
      writeDraft(next, undefined, draftMetadata.current);
      if (message) setNotice(message);
    } catch {
      setNotice('Browser storage is unavailable. Export completed scenarios to keep a copy.');
    }
  }

  function update<K extends keyof Scenario>(key: K, value: Scenario[K]) {
    persist({ ...scenario, [key]: value });
  }

  function load(next: Scenario, title: string, metadata: ScenarioMetadata, message = 'Scenario loaded.') {
    draftMetadata.current = { ...metadata, name: title };
    setName(title);
    setDraftRevision(value => value + 1);
    persist(next, message);
  }

  function act(action: () => void) {
    try { action(); }
    catch (error) { setNotice(error instanceof Error ? error.message : 'This action could not be completed.'); }
  }

  const validation = useMemo(() => validateDraft(scenario), [scenario]);
  const calculation = useMemo(() => {
    if (validation.errors.length || validation.missing.length) return { result: null, failure: '' };
    try { return { result: calculateDashboard(scenario), failure: '' }; }
    catch (error) { return { result: null, failure: error instanceof Error ? error.message : 'Calculation failed. Review the inputs.' }; }
  }, [scenario, validation]);
  const { result } = calculation;
  const positionExposure = scenario.quantity * scenario.exposureBtc;
  const showManual = scenario.greekMode === 'manual' || Object.values(scenario.manualGreeks).some(value => !Number.isFinite(value));

  function field(key: NumericKey, label: string, unit: string, options?: { blank?: null | 0; hint?: string }) {
    return <NumericField label={label} unit={unit} value={scenario[key]} change={v => update(key, v)} {...options} />;
  }

  function band(low: NumericKey, high: NumericKey, label: string, unit: string) {
    return <fieldset className="range-input"><legend>{t(label)}</legend><div>
      {field(low, `Low ${label.toLowerCase()}`, unit)}{field(high, `High ${label.toLowerCase()}`, unit)}
    </div></fieldset>;
  }

  function changePremiumMode(mode: PremiumMode) {
    const reference = scenario.premiumReferenceBtc > 0 ? scenario.premiumReferenceBtc : positionExposure;
    if (mode === scenario.premiumMode) return;
    if (Number.isFinite(reference) && reference > 0) {
      const factor = mode === 'position' ? reference : 1 / reference;
      const low = scenario.entryPremiumLow * factor, high = scenario.entryPremiumHigh * factor;
      if ((!Number.isFinite(low) && !Number.isNaN(low)) || (!Number.isFinite(high) && !Number.isNaN(high))) {
        setNotice('The quote cannot be converted at that BTC reference. Check the premium and exposure.');
        return;
      }
      persist({ ...scenario, premiumMode: mode, premiumReferenceBtc: reference, entryPremiumLow: low, entryPremiumHigh: high });
    } else {
      // Require an explicit new quote when the previous basis cannot be converted.
      persist({ ...scenario, premiumMode: mode, premiumReferenceBtc: 0, entryPremiumLow: 0, entryPremiumHigh: 0 },
        'Enter the premium in the new denomination and set its BTC reference when required.');
    }
  }

  function changeGreekBasis(basis: GreekBasis) {
    if (basis === scenario.greekBasis) return;
    const oldExposure = scenario.greekBasis === 'perBtc' ? 1 : scenario.greekReferenceBtc;
    const newExposure = basis === 'perBtc' ? 1 : basis === 'contract' ? scenario.exposureBtc : positionExposure;
    const convertible = oldExposure > 0 && newExposure > 0 && Number.isFinite(newExposure);
    const values = { ...scenario.manualGreeks };
    for (const key of Object.keys(values) as (keyof Greeks)[]) values[key] = convertible ? values[key] / oldExposure * newExposure : NaN;
    if (Object.values(values).some(value => value === Infinity || value === -Infinity)) {
      setNotice('The Greeks cannot be converted at that exposure. Check the exposure and Greek values.');
      return;
    }
    persist({ ...scenario, greekBasis: basis, greekReferenceBtc: basis !== 'perBtc' && convertible ? newExposure : 0, manualGreeks: values },
      convertible ? undefined : 'Enter the manual Greeks in the new basis and set their BTC reference.');
  }

  function save() {
    if (!result) return;
    act(() => {
      const item: SavedScenario = { id: crypto.randomUUID(), name: name.trim() || 'Scenario', createdAt: new Date().toISOString(), scenario };
      writeSaved([item, ...readLibrary().saved]);
      setLibrary(readLibrary());
      setNotice('Scenario saved on this device.');
    });
  }

  function rename(item: SavedScenario) {
    const next = window.prompt(t('Rename scenario'), item.name)?.trim();
    if (!next) return;
    act(() => {
      writeSaved(readLibrary().saved.map(x => libraryKey(x) === libraryKey(item) ? { ...x, name: next } : x));
      setLibrary(readLibrary());
      setNotice('Scenario renamed.');
    });
  }

  async function importFile(file?: File) {
    if (!file) return;
    try {
      const data = parseScenarioImport(await file.text());
      if (data.kind === 'legacy') {
        setRecovering(data.legacy);
        document.getElementById('saved-plans')?.scrollIntoView?.();
      } else load(data.scenario, data.name, data.metadata, 'Scenario imported and loaded.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to import this scenario.');
    }
  }

  function recover(choices: MigrationChoices, asDraft: boolean) {
    if (!recovering) return;
    const savedRecord = !asDraft && !recovering.draft && recovering.origin !== 'import';
    const item = savedRecord ? recoverSaved(recovering, choices) : null;
    const converted = item?.scenario ?? migrateScenario({ ...recovering, draft: asDraft || recovering.draft }, choices);
    const { id, createdAt, exportedAt } = recovering;
    load(converted, recovering.name, { id: id === 'import' ? undefined : id, createdAt, exportedAt }, 'Legacy scenario converted and loaded. The original was retained.');
    setRecovering(null);
    setLibrary(readLibrary());
  }

  function exportFile() {
    act(() => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([exportScenario(scenario, name.trim() || 'OptionPilot scenario')], { type: 'application/json' }));
      link.download = 'optionpilot-v2.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    });
  }

  async function copy() {
    if (!result) return;
    const lines = [
      `OptionPilot · ${name.trim() || 'Scenario'} · ${scenario.optionType.toUpperCase()}`,
      `BTC entry (USD): ${scenario.spotLow} to ${scenario.spotHigh} · strike: ${scenario.strike}`,
      `BTC target / stop (USD): ${scenario.targetSpotLow} to ${scenario.targetSpotHigh} / ${scenario.stopSpotLow} to ${scenario.stopSpotHigh}`,
      `Exposure: ${number(result.totalExposure, 12)} BTC · FX: ${scenario.usdInr} INR/USD`,
      `Observed premium (position): ${formatRange(result.totalEntryPremium)}`,
      `TP / SL simulated premium (position): ${formatRange(result.tp.simulatedTotal)} / ${formatRange(result.sl.simulatedTotal)}`,
      `TP / SL net P&L (position): ${formatRange(result.tp.totalNet)} / ${formatRange(result.sl.totalNet)}`,
      `BTC stop loss (position): ${formatRange(result.totalStopLoss)} · sizing: ${result.sizedContracts ?? 'Unavailable'} contracts`,
      'Hypothetical scenario from entered assumptions.',
    ];
    try { await navigator.clipboard.writeText(lines.join('\n')); setNotice('Scenario summary copied.'); }
    catch { setNotice('Clipboard access is unavailable. Export the scenario to keep a copy.'); }
  }

  const Content = embeddedTheme ? 'section' : 'main';
  return <div className={`shell ${embeddedTheme ? 'calculator-embedded' : desktopCollapsed ? 'sidebar-collapsed' : ''}`} data-theme={embeddedTheme ?? theme}>
    {!embeddedTheme && <>
    <aside id="calculator-navigation" className={`sidebar ${mobileOpen ? 'open' : ''}`}>
      <div className="side-brand"><b aria-hidden="true">OP</b><span>OptionPilot<small>BTC OPTIONS</small></span>
        <button ref={sidebarClose} className="side-close" onClick={() => closeMobile()} aria-label={t("Close navigation")}><X /></button>
      </div>
      <nav aria-label={t("Calculator navigation")}>
        <button className="nav-active" aria-current="page" onClick={() => { document.getElementById('calculator-top')?.focus(); closeMobile(false); }}><Activity />{t("Calculator")}</button>
        <button onClick={() => { setSettings(value => !value); closeMobile(); }} aria-expanded={settings} aria-controls="calculator-settings"><Settings />{t("Settings")}</button>
        <button onClick={() => { document.getElementById('saved-plans')?.focus(); closeMobile(false); }}><Wallet />{t("Saved plans")}</button>
        <button disabled><User />{t("Profile")}<span className="soon">{t("Inactive")}</span></button>
        <button onClick={() => { document.getElementById('calculator-help')?.focus(); closeMobile(false); }}><HelpCircle />{t("Help")}</button>
      </nav>
      <div className="side-foot">{t("Local calculator")}</div>
    </aside>
    <div className="backdrop" aria-hidden="true" onClick={() => closeMobile()} />
    </>}
    <Content className="content" id="calculator-top" tabIndex={-1}>
      {!embeddedTheme && <header className="header">
        <button ref={mobileButton} className="menu" aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={mobileOpen} aria-controls="calculator-navigation" onClick={() => mobileOpen ? closeMobile() : setMobileOpen(true)}><Menu /></button>
        <button className="desktop-menu" aria-label={desktopCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!desktopCollapsed} aria-controls="calculator-navigation" onClick={() => setDesktopCollapsed(value => !value)}><Menu /></button>
        <div className="crumb">{t("Calculator")} <span>/</span> {t("Scenario")}</div><span className="local">{t("Local only")}</span>
      </header>}
      <div className="page">
        <div className="title-row"><div><h1>{t("Plan an option scenario")}</h1><p>{t("Model a BTC option with USD price ranges and INR premiums and P&L.")}</p></div></div>
        {embeddedTheme && <nav className="op-calculator-links" aria-label={t("Calculator sections")}>
          <a href="#saved-plans" onClick={event => { event.preventDefault(); document.getElementById('saved-plans')?.focus(); }}>{t("Saved plans")}</a>
          <a href="#calculator-help" onClick={event => { event.preventDefault(); document.getElementById('calculator-help')?.focus(); }}>{t("Calculation assumptions")}</a>
        </nav>}
        <section id="calculator-settings" className="settings panel" hidden={!settings}>
          <div className="section-title"><h2>{t("Settings")}</h2><button className="close" onClick={() => setSettings(false)} aria-label={t("Close settings")}><X /></button></div>
          <div className="setting-row"><b>{t("Theme")}</b><div className="theme-options" role="group" aria-label={t("Theme")}>
            {(['light', 'dark', 'system'] as const).map(t => <button key={t} aria-pressed={theme === t} className={theme === t ? 'chosen' : ''}
              onClick={() => { setTheme(t); act(() => localStorage.setItem('optionpilot.theme', t)); }}>
              {t === 'light' ? <Sun /> : t === 'dark' ? <Moon /> : <Monitor />}{t[0].toUpperCase() + t.slice(1)}
            </button>)}
          </div></div>
          <div className="setting-row"><b>{t("Language")}</b><label className="language"><Languages aria-hidden="true" /><select aria-label="Language (English only)" disabled><option>English</option></select></label></div>
        </section>
        {notice && <div className="notice" role="status">{controlLabel(t, notice)}<button onClick={() => setNotice('')} aria-label={t("Dismiss notification")}><X /></button></div>}

        <div key={draftRevision}>
          <Step number={1} title="Contract details" description="Use USD for BTC prices and INR for the observed option premium.">
            <div className="option-toggle" role="group" aria-label={t("Option type")}>
              {(['call', 'put'] as const).map(type => <button key={type} aria-pressed={scenario.optionType === type}
                className={scenario.optionType === type ? 'sel' : ''} onClick={() => update('optionType', type)}>{t(type.toUpperCase())}</button>)}
            </div>
            <div className="fields two">
              {band('spotLow', 'spotHigh', 'BTC entry', 'USD / BTC')}
              {field('strike', 'Strike price', 'USD / BTC')}
              <label className="select-field">{t("Premium denomination")}<select value={scenario.premiumMode} onChange={e => changePremiumMode(e.target.value as PremiumMode)}>
                <option value="perBtc">{t("INR per BTC of exposure")}</option><option value="position">{t("INR total for quoted exposure")}</option>
              </select></label>
              {band('entryPremiumLow', 'entryPremiumHigh', 'Observed premium', scenario.premiumMode === 'position' ? 'INR total' : 'INR / BTC')}
              {scenario.premiumMode === 'position' && <div>
                {field('premiumReferenceBtc', 'BTC exposure covered by the quote', 'BTC', { blank: 0, hint: 'Changing planned quantity leaves this quote reference fixed. Editing the reference reinterprets the quote.' })}
                <button className="outline" disabled={!Number.isFinite(positionExposure) || positionExposure <= 0}
                  onClick={() => update('premiumReferenceBtc', positionExposure)}>{t("Use planned BTC exposure as quote reference")}</button>
              </div>}
              {field('usdInr', 'USD/INR conversion rate', 'INR / USD', { hint: 'Enter INR for one USD. Used for theoretical premiums and Greek changes. BTC levels stay in USD.' })}
              {field('currentIvPct', 'Current IV', '%')}
              {field('remainingHours', 'Time to expiry', 'hours')}
              {field('atmIvPct', 'ATM IV for expected move', '%')}
              {field('expectedHours', 'Expected move horizon', 'hours')}
            </div>
            <details><summary>{t("Pricing assumptions and Greeks")} <ChevronDown /></summary>
              <div className="fields two">
                {field('riskFreePct', 'Risk-free rate', '% / year', { blank: 0 })}{field('carryPct', 'Carry / yield', '% / year', { blank: 0 })}
                <label className="select-field">{t("Greek estimate mode")}<select value={scenario.greekMode} onChange={e => update('greekMode', e.target.value as GreekMode)}>
                  <option value="model">{t("Black–Scholes-derived")}</option><option value="manual">{t("Manual")}</option>
                </select></label>
                {showManual && <label className="select-field">{t("Manual Greek basis")}<select value={scenario.greekBasis} onChange={e => changeGreekBasis(e.target.value as GreekBasis)}>
                  <option value="perBtc">{t("Per BTC of exposure")}</option><option value="contract">{t("Per contract")}</option><option value="position">{t("For the quoted position")}</option>
                </select></label>}
              </div>
              {showManual && <>
                <p>{t("Enter USD-based Greeks. Delta uses a USD BTC move, gamma is the change in delta per USD move, vega uses one IV percentage point, and theta uses one elapsed day.")}</p>
                {scenario.greekBasis !== 'perBtc' && <div>
                  {field('greekReferenceBtc', 'BTC exposure covered by these Greeks', 'BTC', { blank: 0, hint: 'Use the original exposure for the quoted contract or position.' })}
                  <button className="outline" disabled={!(scenario.greekBasis === 'contract' ? scenario.exposureBtc > 0 : positionExposure > 0 && Number.isFinite(positionExposure))}
                    onClick={() => update('greekReferenceBtc', scenario.greekBasis === 'contract' ? scenario.exposureBtc : positionExposure)}>{t("Use current exposure as Greek reference")}</button>
                </div>}
                <div className="fields two">{([
                  ['delta', 'Delta', 'USD / USD'], ['gamma', 'Gamma', 'delta / USD'],
                  ['vegaPerIvPoint', 'Vega', 'USD / IV point'], ['thetaPerDay', 'Theta', 'USD / day'],
                ] as const).map(([key, label, unit]) => <NumericField key={key} label={label} unit={unit} value={scenario.manualGreeks[key]}
                  change={value => update('manualGreeks', { ...scenario.manualGreeks, [key]: value })} />)}</div>
              </>}
            </details>
          </Step>
          <Step number={2} title="Set your BTC exit levels" description="Each USD exit range has its own time and volatility assumptions.">
            <div className="scenario-columns">
              {([['target', 'Take profit'], ['stop', 'Stop loss']] as const).map(([key, label]) => <section className="scenario-box" key={key}>
                <h3>{t(label)}</h3>
                {band(`${key}SpotLow`, `${key}SpotHigh`, `BTC ${key}`, 'USD / BTC')}
                {field(`${key}ElapsedHours`, `${label} elapsed time`, 'hours')}
                {field(`${key}IvChangePp`, `${label} IV change`, 'percentage points', { blank: null, hint: 'Blank keeps current IV. A negative change is allowed if resulting IV is nonnegative.' })}
              </section>)}
            </div>
          </Step>
          <Step number={3} title="Exposure, capital and costs" description="Planned BTC exposure equals contract quantity × BTC per contract.">
            <div className="fields three">
              {field('quantity', 'Contract quantity', 'contracts')}{field('exposureBtc', 'BTC multiplier per contract', 'BTC / contract')}
              {field('lotSize', 'Quantity increment', 'contracts')}{field('accountCapital', 'Available capital', 'INR')}
              {field('maxRiskPct', 'Risk budget', '% of capital')}{field('premiumStopPct', 'Premium stop assumption', '% below entry')}
            </div>
            <details><summary>{t("Optional spread, slippage and fees")} <ChevronDown /></summary>
              <p>{t("Enter the estimated reduction to the exit quote for spread and slippage. The same percentage and fixed fee apply once on each side. This fee model is hypothetical and has not been verified against CoinDCX.")}</p>
              <div className="fields two">
                {field('spread', 'Spread deduction at exit', 'INR / BTC', { blank: null })}
                {field('slippage', 'Slippage deduction at exit', 'INR / BTC', { blank: null })}
                {field('feePctPerSide', 'Fee per side', '% of transaction premium', { blank: null })}
                {field('fixedFeePerSide', 'Fixed fee per side', 'INR / contract', { blank: null })}
              </div>
            </details>
          </Step>
          <Step number={4} title="Results" description="Compare hypothetical scenario outcomes at the entered assumptions.">
            {result ? <CalculatorResults result={result} scenario={scenario} />
              : <div className="empty-results">
                <strong>{t(calculation.failure || validation.errors.length ? 'Review the calculation inputs.' : 'Complete the scenario to calculate.')}</strong>
                {calculation.failure && <p role="alert">{t(calculation.failure)}</p>}
                {!!validation.errors.length && <ul role="alert">{validation.errors.map(e => <li key={e}>{controlLabel(t, e)}</li>)}</ul>}
                {!!validation.missing.length && <ul>{validation.missing.map(e => <li key={e}>{controlLabel(t, e)}</li>)}</ul>}
              </div>}
          </Step>
        </div>

        <section className="panel" id="saved-plans" tabIndex={-1}>
          <h2>{t("Saved plans")}</h2>
          {library.savedIssue && <p className="warning-panel storage-warning" role="alert">{controlLabel(t, library.savedIssue)}</p>}
          <div className="save-row">
            <label className="scenario-name"><span>{t("Scenario name")}</span><input value={name} onChange={e => {
              const title = e.target.value;
              setName(title);
              draftMetadata.current = { ...draftMetadata.current, name: title };
              act(() => writeDraft(scenario, undefined, draftMetadata.current));
            }} placeholder={t("Optional")} /></label>
            <button className="primary" onClick={save} disabled={!result}>{t("Save scenario")}</button>
            <button className="outline" onClick={exportFile} disabled={!result}><Download /> {t("Export")}</button>
            <label className="outline upload"><Upload /> {t("Import JSON")}<input type="file" accept="application/json,.json" onChange={e => {
              const input = e.currentTarget;
              void importFile(input.files?.[0]);
              input.value = '';
            }} /></label>
            <button className="outline" onClick={() => void copy()} disabled={!result}>{t("Copy summary")}</button>
          </div>
          {library.saved.length === 0 && <p>{t("No saved plans yet.")}</p>}
          {library.saved.length > 0 && <ul className="plan-list">{library.saved.map(item => <li key={libraryKey(item)}>
            <button className="outline" onClick={() => load(item.scenario, item.name, { id: item.id, createdAt: item.createdAt })}>{item.name}</button>
            <button className="outline" onClick={() => rename(item)} aria-label={t('Rename {name}', { name: item.name })}>{t("Rename")}</button>
            <button className="outline" aria-label={t('Delete {name}', { name: item.name })} onClick={() => {
              if (window.confirm(t('Delete "{name}" from saved plans?', { name: item.name }))) act(() => {
                deleteSaved(item); setLibrary(readLibrary()); setNotice('Saved plan removed.');
              });
            }}>{t("Delete")}</button>
          </li>)}</ul>}
          {library.pending.length > 0 && <details><summary>{t("Recover older plans or drafts")}</summary>
            <ul className="plan-list">{library.pending.map(item => <li key={item.origin}>
              <button className="outline" onClick={() => setRecovering(item)}>{t("Recover")} {item.name} {item.draft ? '' : `(V${item.version})`}</button>
            </li>)}</ul>
          </details>}
          {recovering && <LegacyRecovery key={recovering.origin} legacy={recovering} recover={recover} cancel={() => setRecovering(null)} />}
          <button className="outline clear-button" onClick={() => {
            if (!window.confirm(t('Clear all saved OptionPilot plans and drafts on this device, including legacy copies? Theme settings will be kept.'))) return;
            act(() => {
              clearCalculatorData();
              setLibrary(readLibrary());
              setScenario(DEFAULT_SCENARIO);
              setDraftRevision(value => value + 1);
              draftMetadata.current = {};
              setName('');
              setRecovering(null);
              setNotice('Local calculator data cleared.');
            });
          }}>{t("Clear local calculator data")}</button>
        </section>

        <section className="panel" id="calculator-help" tabIndex={-1}>
          <h2>{t("Calculation assumptions")}</h2>
          <p>{t("Black–Scholes models European exercise under constant volatility, rates and carry. Entry calibration adds a constant premium offset. Greek estimates are local approximations. Verify contract denomination, exposure, Greek units and fee terms before using exchange quotes.")}</p>
        </section>
        <footer>{t("OptionPilot · Local calculator · No live quotes or order execution")}</footer>
      </div>
    </Content>
  </div>;
}

export default App;
