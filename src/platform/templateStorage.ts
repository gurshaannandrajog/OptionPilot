export type TemplateKind = 'dashboard' | 'dashboard-v2' | 'workspace' | 'chart';
export interface Template<T> { id: string; name: string; directory: string; config: T }
export type Validator<T> = (value: unknown) => value is T;
type StorageAccess = Pick<Storage, 'getItem' | 'setItem'>;
const key = (kind: TemplateKind, group: 'templates' | 'last') => kind === 'dashboard-v2'
  ? 'optionpilot.platform.dashboard.' + group + '.v2'
  : 'optionpilot.platform.' + kind + '.' + group + '.v1';
const lastKey = (kind: TemplateKind, scope: string) => key(kind, 'last') + ':' + scope;

function read(storage: StorageAccess, keyName: string): { value?: unknown; error?: string } {
  try {
    const raw = storage.getItem(keyName);
    return raw === null ? {} : { value: JSON.parse(raw) as unknown };
  } catch {
    return { error: 'Stored configuration could not be read. Defaults are available.' };
  }
}

export function readLast<T>(storage: StorageAccess, kind: TemplateKind, scope: string, validate: Validator<T>, fallback: T) {
  const { value, error } = read(storage, lastKey(kind, scope));
  if (validate(value)) return { config: value };
  return { config: fallback, error: error ?? (value !== undefined ? 'Stored configuration is invalid. Defaults are shown.' : undefined) };
}

export function writeLast<T>(storage: StorageAccess, kind: TemplateKind, scope: string, config: T) {
  storage.setItem(lastKey(kind, scope), JSON.stringify(config));
}

function decode(value: unknown): Template<unknown> | undefined {
  if (!value || typeof value !== 'object') return;
  const item = value as Partial<Template<unknown>>;
  if (typeof item.id === 'string' && typeof item.name === 'string' && item.name.trim() !== '' && item.name.length <= 60
    && typeof item.directory === 'string' && 'config' in item) return item as Template<unknown>;
}

function readList(storage: StorageAccess, kind: TemplateKind): { entries: unknown[]; error?: string } {
  const result = read(storage, key(kind, 'templates'));
  if (result.error || (result.value !== undefined && !Array.isArray(result.value))) {
    return { entries: [], error: 'The template directory is unreadable. Its stored value has been preserved.' };
  }
  return { entries: (result.value ?? []) as unknown[] };
}

export function listTemplates<T>(storage: StorageAccess, kind: TemplateKind, directory: string, valid: Validator<T>, includePages = false) {
  const { entries, error } = readList(storage, kind);
  const templates: Template<T>[] = [];
  let invalid = false;
  const seen = new Set<string>();
  for (const raw of entries) {
    const item = decode(raw);
    if (!item || seen.has(item.id)) { invalid = true; continue; }
    seen.add(item.id);
    if ((includePages || item.directory === directory || item.directory === 'global') && valid(item.config)) {
      templates.push({ ...item, config: item.config });
    } else if (item.directory === directory) invalid = true;
  }
  return { templates, error: error ?? (invalid ? 'Some saved entries could not be read. Their data has been preserved.' : undefined) };
}

export function mutateTemplate<T>(storage: StorageAccess, kind: TemplateKind, id: string, replacement: Template<T> | null) {
  const { entries, error } = readList(storage, kind);
  if (error) throw new Error(error);
  const index = entries.findIndex(entry => decode(entry)?.id === id);
  if (index === -1 && replacement) entries.push(replacement);
  if (index !== -1 && replacement) entries[index] = replacement;
  if (index !== -1 && !replacement) entries.splice(index, 1);
  storage.setItem(key(kind, 'templates'), JSON.stringify(entries));
}

export const browserStorage: StorageAccess = {
  getItem: name => localStorage.getItem(name),
  setItem: (name, value) => localStorage.setItem(name, value),
};

export interface NamedAssociation {
  id: string;
  autosave: boolean;
  recent: string[];
}

const associationPrefix = 'optionpilot.platform.named-layout.v1:';
const associationEvent = 'optionpilot:named-layout';
const associationKey = (scope: string) => associationPrefix + scope;
const emptyAssociation = (): NamedAssociation => ({ id: '', autosave: false, recent: [] });

export function readAssociation(scope: string): NamedAssociation {
  try {
    const raw = localStorage.getItem(associationKey(scope));
    const value = raw === null ? undefined : JSON.parse(raw) as NamedAssociation;
    if (value && typeof value.id === 'string' && typeof value.autosave === 'boolean' && Array.isArray(value.recent)
      && value.recent.every(id => typeof id === 'string')) return value;
  } catch { /* Working configuration remains available without an association. */ }
  return emptyAssociation();
}

export function writeAssociation(scope: string, value: NamedAssociation) {
  localStorage.setItem(associationKey(scope), JSON.stringify(value));
  window.dispatchEvent(new CustomEvent(associationEvent, { detail: scope }));
}

export function watchAssociations(listener: () => void) {
  window.addEventListener(associationEvent, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(associationEvent, listener);
    window.removeEventListener('storage', listener);
  };
}

export function clearNamedChildren(scope: string) {
  const prefix = associationKey(scope + ':');
  const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index));
  for (const name of keys) {
    if (!name?.startsWith(prefix)) continue;
    const child = name.slice(associationPrefix.length);
    const stored = readAssociation(child);
    if (stored.id || stored.autosave) writeAssociation(child, { ...stored, id: '', autosave: false });
  }
}
