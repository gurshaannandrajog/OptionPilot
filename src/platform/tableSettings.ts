export const tableColumns = ['value', 'unit', 'change', 'trend', 'source', 'status', 'time'] as const;
export type TableColumn = typeof tableColumns[number];
export const tableDensities = ['interface', 'compact', 'standard', 'comfortable'] as const;
export interface TableSettings {
  columns: TableColumn[];
  density: typeof tableDensities[number];
}

export const defaultTable: TableSettings = {
  columns: ['value', 'unit', 'change', 'trend'],
  density: 'interface',
};

export function validTable(value: unknown): value is TableSettings {
  if (!value || typeof value !== 'object') return false;
  const { columns, density } = value as Partial<TableSettings>;
  return Array.isArray(columns) && columns.every(column => tableColumns.includes(column))
    && new Set(columns).size === columns.length && density !== undefined && tableDensities.includes(density);
}

export interface SortableReading { name: string; raw: number | null; unit: string; status: string }
export type TableSortKey = 'name' | 'value' | 'status';

export function compareReadings(a: SortableReading, b: SortableReading, key: TableSortKey, descending: boolean) {
  const direction = descending ? -1 : 1;
  if (key === 'value') {
    if (a.raw === null || b.raw === null) {
      return Number(a.raw === null) - Number(b.raw === null) || a.name.localeCompare(b.name);
    }
    return a.unit.localeCompare(b.unit) || direction * (a.raw - b.raw) || a.name.localeCompare(b.name);
  }
  return direction * (key === 'status' ? a.status.localeCompare(b.status) : a.name.localeCompare(b.name));
}
