import type { GeneralPreferences } from './userPreferences';

export function makeDisplayTime({ region, timezone }: Pick<GeneralPreferences, 'region' | 'timezone'>) {
  const timeZone = timezone === 'system' ? undefined : timezone;
  const full = new Intl.DateTimeFormat(region, { timeZone, dateStyle: 'medium', timeStyle: 'short' });
  const date = new Intl.DateTimeFormat(region, { timeZone, month: 'short', day: 'numeric' });
  const time = new Intl.DateTimeFormat(region, { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const zone = timezone === 'Asia/Kolkata' ? 'IST' : full.resolvedOptions().timeZone;
  return {
    zone,
    full: (ms: number) => full.format(ms) + ' ' + zone,
    date: (ms: number) => date.format(ms),
    time: (ms: number) => time.format(ms),
  };
}
