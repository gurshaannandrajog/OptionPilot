import { useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { Modal } from './Modal';
import { controlLabel, useT } from './i18n';

export interface CatalogueEntry {
  id: string;
  title: string;
  state?: 'Displayed' | 'Hidden' | 'Available';
  summary?: string;
  secondary?: string;
}

export function Catalogue({ title, entries, change, close, notice, secondary, showVerb = 'Show', hideVerb = 'Hide', description }: {
  title: string; entries: readonly CatalogueEntry[]; change: (id: string) => void; close: () => void; notice?: string;
  secondary?: (id: string) => void; showVerb?: string; hideVerb?: string; description?: string;
}) {
  const t = useT();
  const [query, setQuery] = useState('');
  const results = entries.filter(entry => [entry.title, t(entry.title)].some(name => name.toLowerCase().includes(query.trim().toLowerCase())));
  return <Modal title={title} close={close}>
    <label className="op-search"><Search size={16} /><input data-autofocus value={query} onChange={event => setQuery(event.target.value)} aria-label={controlLabel(t, 'Search ' + title.toLowerCase())} placeholder={t('Search…')} /></label>
    {description && <p>{t(description)}</p>}
    <ul className="op-results">
      {results.map(({ id, title: name, state, summary, secondary: action }) => <li key={id} className={action ? 'op-catalogue-split' : undefined}>
        <button onClick={() => change(id)} aria-label={controlLabel(t, (state === 'Displayed' ? hideVerb : showVerb) + ' ' + name)}>
          <span>{t(name)}</span><small>{summary ? controlLabel(t, summary) : state && t(state)}</small>{state === 'Displayed' ? <X size={15} /> : <Plus size={15} />}
        </button>
        {action && secondary && <button onClick={() => secondary(id)} aria-label={t('{action} for {name}', { action: t(action), name: t(name) })}>{t(action)}</button>}
      </li>)}
    </ul>
    {!results.length && <p role="status">{t('No matching items.')}</p>}
    {notice && <p role="status">{t(notice)}</p>}
  </Modal>;
}
