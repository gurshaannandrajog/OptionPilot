import { useT } from './i18n';
import { useEffect, useImperativeHandle, useState } from 'react';
import type { Ref } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, LayoutDashboard, LayoutTemplate, Save } from 'lucide-react';
import type { NamedAssociation, Template, TemplateKind, Validator } from './templateStorage';
import { browserStorage, listTemplates, mutateTemplate, readAssociation, watchAssociations, writeAssociation } from './templateStorage';
import { ActionButton } from './GridControls';
import { Modal } from './Modal';

export function Templates<T>({ kind, page, scope, snapshot, valid, load, reset, legacy = [], builtIn, workingDirty, toolbarTarget, resetControl }: {
  kind: TemplateKind; page: string; scope: string; snapshot: () => T; valid: Validator<T>;
  load: (config: T) => boolean | void; reset: () => boolean | void; legacy?: Template<T>[]; toolbarTarget?: HTMLElement | null;
  resetControl?: Ref<() => void>;
  builtIn?: Template<T>;
  workingDirty?: () => boolean;
}) {
  const t = useT();
  const title = kind === 'chart' ? 'Chart templates' : kind === 'workspace' ? 'Workspace templates' : 'Dashboard templates';
  const [association, setAssociation] = useState(() => readAssociation(scope));
  const [menu, setMenu] = useState(false);
  const [browser, setBrowser] = useState(false);
  const [directory, setDirectory] = useState(page);
  const [filter, setFilter] = useState('');
  const [choice, setChoice] = useState('');
  const [name, setName] = useState('');
  const [notice, setNotice] = useState('');
  const [revision, refresh] = useState(0);
  const [switchTo, setSwitchTo] = useState<Template<T> | 'reset'>();
  const { templates, error } = association.id || menu || browser
    ? listTemplates(browserStorage, kind, page, valid, true) : { templates: [], error: undefined };
  const all = [...templates, ...legacy, ...(builtIn ? [builtIn] : [])];
  const entries = all.filter(item => item.directory === directory);
  const visibleEntries = entries.filter(item => item.id === choice || item.name.toLowerCase().includes(filter.trim().toLowerCase()));
  const selected = entries.find(item => item.id === choice);
  const selectedReadOnly = !!selected && (legacy.includes(selected) || selected.id === builtIn?.id);
  const active = templates.find(item => item.id === association.id);
  const current = active ? snapshot() : undefined;
  const savedSignature = active && JSON.stringify(active.config);
  const workingSignature = active && JSON.stringify(current);
  const dirty = !!active && savedSignature !== workingSignature;
  const dirs = [...new Set(all.map(item => item.directory))].filter(value => value !== page && value !== 'global');

  useEffect(() => watchAssociations(() => {
    setAssociation(readAssociation(scope));
    refresh(value => value + 1);
  }), [scope]);

  useEffect(() => {
    if (!dirty || !active || !association.autosave) return;
    const id = active.id;
    const timer = window.setTimeout(() => {
      const stored = readAssociation(scope);
      if (stored.id !== id || !stored.autosave) return;
      const record = listTemplates(browserStorage, kind, page, valid, true).templates.find(item => item.id === id);
      if (!record || JSON.stringify(record.config) !== savedSignature) {
        setNotice('The saved layout changed elsewhere. Use Save to update it explicitly.');
        return;
      }
      try {
        mutateTemplate(browserStorage, kind, id, { ...record, config: current as T });
        refresh(value => value + 1);
      } catch { setNotice('The named layout could not autosave.'); }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [active?.id, association.autosave, dirty, kind, page, revision, savedSignature, scope, workingSignature]);

  function associate(next: NamedAssociation) {
    try { writeAssociation(scope, next); }
    catch { setNotice('The working layout is active. Its named association could not be stored.'); }
    setAssociation(next);
  }

  function activate(id: string) {
    associate({ id, autosave: false, recent: id ? [id, ...association.recent.filter(value => value !== id)].slice(0, 6) : association.recent });
  }

  function write(replacement: Template<T>, message: string, remove = false) {
    if (!replacement.name.trim()) { setNotice('Enter a template name.'); return false; }
    if (!remove && all.some(item => item.directory === replacement.directory && item.id !== replacement.id
      && item.name.toLowerCase() === replacement.name.toLowerCase())) {
      setNotice('Choose a unique name in this directory.');
      return false;
    }
    try {
      mutateTemplate(browserStorage, kind, replacement.id, remove ? null : replacement);
      refresh(value => value + 1);
      setNotice(message);
      return true;
    } catch (failure) {
      setNotice(failure instanceof Error ? failure.message : 'Template could not be saved.');
      return false;
    }
  }

  function saveActive() {
    return !!active && write({ ...active, config: snapshot() }, 'Template saved.');
  }

  function saveAs(config: T, label: string, makeActive: boolean) {
    const replacement = { id: crypto.randomUUID(), name: label.trim(), directory, config };
    if (!write(replacement, 'Template saved.')) return;
    setChoice(replacement.id);
    setName(replacement.name);
    if (makeActive) activate(replacement.id);
  }

  function applySwitch(next: Template<T> | 'reset') {
    const success = next === 'reset' ? reset() : valid(next.config) && load(next.config);
    if (success === false) {
      setNotice('The layout could not be applied. The current configuration was kept.');
      return;
    }
    activate(next === 'reset' || next.id === builtIn?.id || legacy.includes(next) ? '' : next.id);
    setSwitchTo(undefined);
    setMenu(false);
    setNotice(next === 'reset' ? 'Current configuration reset.' : 'Template loaded.');
  }

  function requestSwitch(next: Template<T> | 'reset') {
    if (dirty) {
      if (next !== 'reset' && next.id === builtIn?.id) { setSwitchTo(next); return; }
      if (!association.autosave || !saveActive()) { setSwitchTo(next); return; }
    }
    if (!active && next !== 'reset' && next.id === builtIn?.id && workingDirty?.()) {
      setSwitchTo(next);
      return;
    }
    applySwitch(next);
  }

  useImperativeHandle(resetControl, () => () => requestSwitch('reset'));

  function openBrowser(action?: 'create' | 'copy' | 'rename') {
    setMenu(false);
    setFilter('');
    setNotice('');
    setDirectory(action === 'rename' && active ? active.directory : page);
    setChoice(action === 'rename' && active ? active.id : '');
    setName(action === 'rename' && active ? active.name : action === 'copy' && active ? active.name.slice(0, 48) + ' copy' : '');
    setBrowser(true);
  }

  const scopeLabel = kind === 'chart' ? undefined : kind === 'workspace' ? 'Workspace' : 'Dashboard';
  const ScopeIcon = kind === 'workspace' ? LayoutTemplate : LayoutDashboard;
  const scopeTooltip = scopeLabel && t(kind === 'workspace' ? 'Saved layouts for this workspace' : 'Saved layouts for the entire asset page');
  const statusLabel = t(active ? dirty ? 'Unsaved changes' : 'Saved layout' : 'Working configuration');
  const toolbar = <div className="op-named-layout">
      <button className="op-layout-chooser" type="button" title={scopeTooltip}
        aria-label={t(title)} aria-description={active ? active.name + ' · ' + statusLabel : statusLabel}
        aria-expanded={menu} onClick={() => setMenu(!menu)}>
        {scopeLabel && <span className="op-layout-scope"><ScopeIcon size={15} aria-hidden="true" />{t(scopeLabel)}</span>}
        <span className="op-layout-name" title={active?.name ? [scopeTooltip, active.name].filter(Boolean).join(' · ') : undefined}>
          {active?.name ?? t(kind === 'chart' ? title : 'Working layout')}
        </span>
        <ChevronDown size={13} aria-hidden="true" />
      </button>
      <span className="op-template-status" aria-label={statusLabel} title={statusLabel}>{active && <span data-dirty={dirty} />}</span>
      <ActionButton label={'Save ' + title.toLowerCase()} onClick={() => { if (active) saveActive(); else openBrowser('create'); }}><Save size={15} /></ActionButton>
      {!browser && notice && <span className="op-visually-hidden" role="status">{t(notice)}</span>}
      {menu && <div className="op-layout-menu" aria-label={t('{name} menu', { name: t(title) })} onKeyDown={event => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        setMenu(false);
        event.currentTarget.parentElement?.querySelector('button')?.focus();
      }}>
        <span>{t(active ? dirty ? 'Unsaved changes' : 'Saved' : 'Working configuration')}</span>
        <label><input type="checkbox" disabled={!active} checked={association.autosave}
          onChange={event => associate({ ...association, autosave: event.target.checked })} /> {t("Named-template autosave")}</label>
        <button onClick={() => openBrowser('create')}>{t("Create new layout")}</button>
        <button onClick={() => openBrowser('copy')}>{t("Make a copy")}</button>
        <button disabled={!active} onClick={() => openBrowser('rename')}>{t("Rename")}</button>
        <button onClick={() => openBrowser()}>{t("Browse all layouts")}</button>
        {builtIn && <button onClick={() => requestSwitch(builtIn)}>{t(builtIn.name)}</button>}
        {association.recent.some(id => templates.some(item => item.id === id)) && <span>{t("Recent layouts")}</span>}
        {association.recent.map(id => {
          const recent = templates.find(item => item.id === id);
          return recent && <button key={id} onClick={() => requestSwitch(recent)}>{recent.name}</button>;
        })}
      </div>}
    </div>;
  return <>
    {toolbarTarget === undefined ? toolbar : toolbarTarget && createPortal(toolbar, toolbarTarget)}
    {browser && <Modal title={title} close={() => { setBrowser(false); setSwitchTo(undefined); }}>
      <div className="op-template-fields">
        <label>{t("Directory")}<select value={directory} onChange={event => { setDirectory(event.target.value); setChoice(''); }}>
          <option value={page}>{t("This page")}</option><option value="global">{t("Global")}</option>
          {dirs.map(value => <option key={value} value={value}>{value}</option>)}
        </select></label>
        <label>{t("Search layouts")}<input type="search" value={filter} onChange={event => setFilter(event.target.value)} /></label>
        <label>{t("Saved template")}<select value={choice} onChange={event => {
          setChoice(event.target.value);
          setName(entries.find(item => item.id === event.target.value)?.name ?? '');
        }}><option value="">{t("Choose a compatible layout")}</option>
          {visibleEntries.map(item => <option value={item.id} key={item.id}>{item.id === builtIn?.id ? t(item.name) : item.name}</option>)}
        </select></label>
        <label>{t("Template name")}<input maxLength={60} value={name} onChange={event => setName(event.target.value)} /></label>
      </div>
      <div className="op-actions">
        <button disabled={!selected} onClick={() => { if (selected) requestSwitch(selected); }}>{t("Load")}</button>
        <button disabled={!active} onClick={saveActive}>{t("Save")}</button>
        <button onClick={() => saveAs(snapshot(), name, true)}>{t("Save as")}</button>
        <button disabled={!selected || selectedReadOnly} onClick={() => { if (selected) write({ ...selected, name: name.trim() }, 'Template renamed.'); }}>{t("Rename")}</button>
        <button disabled={!selected} onClick={() => {
          if (!selected) return;
          const base = selected.name.slice(0, 48);
          let label = base + ' copy';
          for (let i = 2; entries.some(entry => entry.name.toLowerCase() === label.toLowerCase()); i++) label = base + ' copy ' + i;
          saveAs(selected.config, label, false);
        }}>{t("Duplicate")}</button>
        <button disabled={!selected || selectedReadOnly} onClick={() => {
          if (!selected || !window.confirm(t('Delete the saved template “{name}”?', { name: selected.name }))) return;
          if (!write(selected, 'Template deleted.', true)) return;
          if (selected.id === association.id) activate('');
          setChoice('');
          setName('');
        }}>{t("Delete")}</button>
        <button onClick={() => requestSwitch('reset')}>{t("Reset current")}</button>
      </div>
      {error && <p>{t(error)}</p>}
      {notice && <p role="status">{t(notice)}</p>}
    </Modal>}
    {switchTo && <Modal title={active ? 'Save changes to the named layout?' : 'Replace the current working dashboard?'} close={() => setSwitchTo(undefined)}>
      <p>{active ? t('{name} has unsaved changes.', { name: active.name }) : t('The built-in template replaces the current working layout.')}</p>
      <div className="op-actions">
        {active && <button onClick={() => { if (saveActive()) applySwitch(switchTo); }}>{t("Save and switch")}</button>}
        <button onClick={() => applySwitch(switchTo)}>{t("Discard and switch")}</button>
        <button onClick={() => setSwitchTo(undefined)}>{t("Cancel")}</button>
      </div>
      {notice && <p role="status">{t(notice)}</p>}
    </Modal>}
  </>;
}
