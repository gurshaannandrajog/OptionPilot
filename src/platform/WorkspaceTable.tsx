import { useT } from './i18n';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { compareReadings, tableColumns, tableDensities } from './tableSettings';
import type { SortableReading, TableColumn, TableSettings, TableSortKey } from './tableSettings';

export interface TableReading extends SortableReading {
  value: string;
  exact: string;
  change: string;
  trend?: ReactNode;
  source: string;
  time: string;
}

export interface TableRow extends TableReading {
  id: string;
  inspect?: () => void;
  actions: () => void;
}

const headings: Record<TableColumn, string> = {
  value: 'Value', unit: 'Unit', change: 'Change', trend: 'Trend',
  source: 'Source', status: 'Status', time: 'Observation time',
};

export function WorkspaceTable({ rows, settings, change, name }: {
  rows: TableRow[]; settings: TableSettings; change: (settings: TableSettings) => void; name: string;
}) {
  const t = useT();
  const [sort, setSort] = useState<{ key: TableSortKey; descending: boolean }>();
  const ordered = sort ? [...rows].sort((a, b) => compareReadings(
    { ...a, name: t(a.name), status: t(a.status) }, { ...b, name: t(b.name), status: t(b.status) }, sort.key, sort.descending,
  )) : rows;
  function header(label: string, key: TableSortKey) {
    return <th key={key} scope="col" aria-sort={sort?.key === key ? sort.descending ? 'descending' : 'ascending' : undefined}>
      <button type="button" onClick={() => setSort({ key, descending: sort?.key === key && !sort.descending })}>
        {t(label)} {sort?.key === key && (sort.descending ? '↓' : '↑')}
      </button>
    </th>;
  }
  function move(index: number, step: -1 | 1) {
    const columns = [...settings.columns];
    [columns[index], columns[index + step]] = [columns[index + step], columns[index]];
    change({ ...settings, columns });
  }
  return <div className="op-table" data-density={settings.density}>
    <details className="op-table-options">
      <summary>{t("Table options")}</summary>
      <label>{t("Row density")} <select value={settings.density} onChange={event => change({
        ...settings, density: event.target.value as TableSettings['density'],
      })}>{tableDensities.map(density => <option key={density} value={density}>
        {t({ interface: 'Interface', compact: 'Compact', standard: 'Standard', comfortable: 'Comfortable' }[density])}
      </option>)}</select></label>
      {[...settings.columns, ...tableColumns.filter(column => !settings.columns.includes(column))].map(column => {
        const index = settings.columns.indexOf(column);
        return <div className="op-actions" key={column}>
          <label><input type="checkbox" checked={index !== -1} onChange={() => change({ ...settings,
            columns: index === -1 ? [...settings.columns, column] : settings.columns.filter(value => value !== column),
          })} /> {t(headings[column])}</label>
          {index !== -1 && <>
            <button type="button" disabled={index === 0} aria-label={t('Move {name} earlier', { name: t(headings[column]) })} onClick={() => move(index, -1)}>↑</button>
            <button type="button" disabled={index === settings.columns.length - 1} aria-label={t('Move {name} later', { name: t(headings[column]) })} onClick={() => move(index, 1)}>↓</button>
          </>}
        </div>;
      })}
    </details>
    <div className="op-table-scroll" role="region" aria-label={t(name)} tabIndex={0}>
      <table>
        <caption className="op-visually-hidden">{t(name)}</caption>
        <thead><tr>{header('Metric', 'name')}{settings.columns.map(column =>
          column === 'value' ? header('Value', 'value')
            : column === 'status' ? header('Status', 'status')
              : <th scope="col" key={column}>{t(headings[column])}</th>
        )}<th scope="col">{t("Actions")}</th></tr></thead>
        <tbody>{ordered.map(row => <tr key={row.id}>
          <th scope="row">{row.inspect ? <button type="button" onClick={row.inspect}>{t(row.name)}</button> : t(row.name)}</th>
          {settings.columns.map(column => <td key={column} title={column === 'value' ? [row.exact, row.unit].filter(Boolean).join(' ') : undefined}>
            {(column === 'source' || column === 'status' || row[column] === 'Unavailable' ? t(String(row[column])) : row[column]) || '—'}
          </td>)}
          <td><button type="button" aria-label={t('Actions for {name}', { name: t(row.name) })} onClick={row.actions}>…</button></td>
        </tr>)}</tbody>
      </table>
    </div>
    {sort?.key === 'value' && <p>{t("Values sort within each unit. Unavailable values appear last.")}</p>}
  </div>;
}
