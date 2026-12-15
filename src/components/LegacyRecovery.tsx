import { useT } from '../platform/i18n';
import { useState } from 'react';
import type { LegacyScenario, MigrationChoices } from '../storage/migration';
import type { PremiumMode } from '../domain/types';

export function LegacyRecovery({ legacy, recover, cancel }: {
  legacy: LegacyScenario; recover: (choices: MigrationChoices, asDraft: boolean) => void; cancel: () => void;
}) {
  const t = useT();
  const [fx, setFx] = useState('');
  const [btcCurrency, setBtc] = useState<'' | 'USD' | 'INR'>('');
  const [cashCurrency, setCash] = useState<'' | 'USD' | 'INR'>('');
  const [premiumMode, setPremium] = useState<'' | PremiumMode>('');
  const [reference, setReference] = useState('');
  const [error, setError] = useState('');

  return <form className="recovery scenario-box" onSubmit={event => {
    event.preventDefault();
    const asDraft = ((event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value === 'draft';
    try {
      const rate = Number(fx);
      if (!Number.isFinite(rate) || rate <= 0) throw new Error('Enter a positive INR per USD rate.');
      if (legacy.version === 1) recover({ fx: rate }, asDraft);
      else {
        if (!btcCurrency || !cashCurrency || !premiumMode) throw new Error('Select each original unit before converting.');
        recover({ fx: rate, btcCurrency, cashCurrency, premiumMode, referenceBtc: Number(reference) }, asDraft);
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Recovery could not be completed.'); }
  }}>
    <h3>{t("Recover")} {legacy.name}</h3>
    {legacy.version === 1
      ? <p>{t("The original V1 record used USD cash and per-BTC premiums. Confirm the FX rate used to express those amounts in INR.")}</p>
      : <p>{t("Confirm the units you actually entered. Use the original combined exit adjustment basis per BTC and the original fixed fee basis per contract. If the amounts used mixed cash currencies, keep the original and enter the scenario manually.")}</p>}
    <div className="fields two">
      <label>{t("INR per USD")}<input type="number" step="any" required value={fx} onChange={e => setFx(e.target.value)} /></label>
      {legacy.version === 2 && <>
        <label>{t("Original BTC prices")}<select required value={btcCurrency} onChange={e => setBtc(e.target.value as typeof btcCurrency)}>
          <option value="">{t("Select currency")}</option><option>USD</option><option>INR</option>
        </select></label>
        <label>{t("Original premium, capital and costs")}<select required value={cashCurrency} onChange={e => setCash(e.target.value as typeof cashCurrency)}>
          <option value="">{t("Select currency")}</option><option>USD</option><option>INR</option>
        </select></label>
        <label>{t("Original premium denomination")}<select required value={premiumMode} onChange={e => setPremium(e.target.value as typeof premiumMode)}>
          <option value="">{t("Select denomination")}</option><option value="perBtc">{t("Per BTC of exposure")}</option><option value="position">{t("Total for the quoted position")}</option>
        </select></label>
        {premiumMode === 'position' && <label>{t("BTC exposure covered by the original quote")}<input required type="number" step="any" value={reference} onChange={e => setReference(e.target.value)} /></label>}
      </>}
    </div>
    {error && <p role="alert">{t(error)}</p>}
    <div className="actions">
      <button type="submit" className="primary">{t("Convert and load")}</button>
      {!legacy.draft && <button type="submit" value="draft" className="outline">{t("Convert to editable draft")}</button>}
      <button type="button" className="outline" onClick={cancel}>{t("Cancel")}</button>
    </div>
  </form>;
}
