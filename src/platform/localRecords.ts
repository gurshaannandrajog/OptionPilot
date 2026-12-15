import { maxPreferenceBytes, validAppearance, validPreferences } from './userPreferences';
import type { NotificationCategory } from './userPreferences';

export const profileKey = 'optionpilot.platform.profile.v1';
export const notificationsKey = 'optionpilot.platform.notifications.v1';
export const emptyProfile = { version: 1, name: '', handle: '', avatar: '' } as const;
export interface Profile { version: 1; name: string; handle: string; avatar: string }
export const avatarTypes = ['image/png', 'image/jpeg', 'image/webp'] as const;
const dataImage = /^data:image\/(?:webp|png);base64,[a-z0-9+/]+={0,2}$/i;

export function validProfile(value: unknown): value is Profile {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 4) return false;
  const { version, name, handle, avatar } = value as Partial<Profile>;
  return version === 1 && typeof name === 'string' && name.length <= 60 && !/[\x00-\x1f\x7f]/.test(name)
    && typeof handle === 'string' && handle.length <= 32 && /^[\p{L}\p{M}\p{N}_.-]*$/u.test(handle)
    && typeof avatar === 'string' && avatar.length <= 128_000 && (avatar === '' || dataImage.test(avatar));
}

export const eventMessages = {
  'preference-import': { category: 'application', message: 'Preferences imported.' },
  'preference-reset': { category: 'application', message: 'Preferences reset to defaults.' },
  'profile-saved': { category: 'application', message: 'Local profile saved.' },
  'settings-storage': { category: 'workspace', message: 'Preferences could not be saved in this browser.' },
  'settings-read': { category: 'workspace', message: 'Stored preferences could not be read. Safe defaults are active until recovered.' },
  'settings-unavailable': { category: 'workspace', message: 'Browser storage is unavailable. Safe defaults are active.' },
  'settings-version': { category: 'workspace', message: 'These preferences were saved by a newer version. Use that version to edit them.' },
  'settings-oversized': { category: 'workspace', message: 'Stored preferences exceed the supported size and were preserved. Safe defaults are active.' },
  'dashboard-recovery': { category: 'workspace', message: 'Stored dashboard could not be read. Original data was preserved.' },
  'dashboard-session': { category: 'workspace', message: 'Workspace edits are active for this session only.' },
  'chart-data-unavailable': { category: 'data-health', message: 'A selected chart study is unavailable. See the chart settings for the reason.' },
} satisfies Record<string, { category: NotificationCategory; message: string }>;

export type EventCode = keyof typeof eventMessages;
export interface LocalNotification { id: string; code: EventCode; at: number; read: boolean }
export const maxNotifications = 40;

export function readStored<T>(key: string, fallback: T, validate: (value: unknown) => value is T): { value: T; failed?: true } {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return { value: fallback };
    const value: unknown = JSON.parse(raw);
    if (validate(value)) return { value };
  } catch { /* The caller renders the storage status. */ }
  return { value: fallback, failed: true };
}

export function validNotifications(value: unknown): value is LocalNotification[] {
  return Array.isArray(value) && value.length <= maxNotifications && value.every((candidate: Partial<LocalNotification> | null) =>
    candidate && typeof candidate.id === 'string' && candidate.id.length <= 50 && typeof candidate.read === 'boolean'
    && typeof candidate.at === 'number' && Number.isFinite(candidate.at) && candidate.at >= 0 && candidate.at <= 8.64e15
    && typeof candidate.code === 'string' && Object.hasOwn(eventMessages, candidate.code));
}

export function addNotification(current: LocalNotification[], code: EventCode, at: number, id: string) {
  if (current.some(entry => entry.code === code && Math.abs(at - entry.at) < 60_000)) return current;
  return [{ id, code, at, read: false }, ...current].slice(0, maxNotifications);
}

export function parsePreferenceFile(raw: string) {
  if (new TextEncoder().encode(raw).length > maxPreferenceBytes) return;
  try {
    const data: unknown = JSON.parse(raw);
    if (validPreferences(data)) return { kind: 'preferences' as const, value: data };
    if (data && typeof data === 'object' && Object.keys(data).length === 2 && Object.hasOwn(data, 'appearance')) {
      const { version, appearance } = data as { version?: unknown; appearance?: unknown };
      if (version === 1 && validAppearance(appearance)) return { kind: 'theme' as const, value: appearance };
    }
  } catch { /* Invalid JSON is reported by the import UI. */ }
}

export function storageOverview() {
  const owned = /^optionpilot\./;
  let keys = 0, bytes = 0;
  try {
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (!key || !owned.test(key)) continue;
      keys++;
      bytes += (key.length + (localStorage.getItem(key)?.length ?? 0)) * 2;
    }
    return { keys, bytes };
  } catch { return undefined; }
}

export async function resizeAvatar(file: File) {
  if (!avatarTypes.some(type => type === file.type) || file.size <= 0 || file.size > 2_000_000) throw new Error('Invalid image');
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const signature = String.fromCharCode(...bytes);
  const png = bytes[0] === 137 && signature.slice(1, 4) === 'PNG';
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const webp = signature.startsWith('RIFF') && signature.slice(8, 12) === 'WEBP';
  if ((file.type === 'image/png' && !png) || (file.type === 'image/jpeg' && !jpeg) || (file.type === 'image/webp' && !webp)) {
    throw new Error('Invalid image');
  }
  const image = await createImageBitmap(file);
  try {
    if (!image.width || !image.height || image.width > 8192 || image.height > 8192) throw new Error('Image dimensions');
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Image processing unavailable');
    const side = Math.min(image.width, image.height);
    context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 128, 128);
    const avatar = canvas.toDataURL('image/webp', .82);
    if (!validProfile({ ...emptyProfile, avatar })) throw new Error('Image could not be saved');
    return avatar;
  } finally { image.close(); }
}
