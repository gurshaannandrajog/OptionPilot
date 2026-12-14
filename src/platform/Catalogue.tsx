import { useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { Modal } from './Modal';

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
  const [query, setQuery] = useState('');
  const results = entries.filter(entry => entry.title.toLowerCase().includes(query.trim().toLowerCase()));
  return <Modal title={title} close={close}>
    <label className="op-search"><Search size={16} /><input data-autofocus value={query} onChange={event => setQuery(event.target.value)} aria-label={'Search ' + title.toLowerCase()} placeholder="Search…" /></label>
    {description && <p>{description}</p>}
    <ul className="op-results">
      {results.map(({ id, title: name, state, summary, secondary: action }) => <li key={id} className={action ? 'op-catalogue-split' : undefined}>
        <button onClick={() => change(id)} aria-label={(state === 'Displayed' ? hideVerb : showVerb) + ' ' + name}>
          <span>{name}</span><small>{summary ?? state}</small>{state === 'Displayed' ? <X size={15} /> : <Plus size={15} />}
        </button>
        {action && secondary && <button onClick={() => secondary(id)} aria-label={action + ' for ' + name}>{action}</button>}
      </li>)}
    </ul>
    {!results.length && <p role="status">No matching items.</p>}
    {notice && <p role="status">{notice}</p>}
  </Modal>;
}
