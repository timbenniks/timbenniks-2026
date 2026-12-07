/**
 * Pure schedule helpers, safe to bundle into client scripts (no episode data).
 */
export interface Episode {
  title: string;
  url: string;
  /** ISO timestamp, or null when the source lists no premiere date. */
  premiere: string | null;
  slug?: string;
  summary?: string;
}
export interface ScheduleState {
  latest?: Episode;
  next?: Episode;
  /** Up to `count` episodes after `next`. */
  upcoming: Episode[];
}

export function scheduleAt(now: Date, list: Episode[], count = 2): ScheduleState {
  const dated = list.filter((e) => e.premiere).sort((a, b) => a.premiere!.localeCompare(b.premiere!));
  const t = now.getTime();
  const released = dated.filter((e) => Date.parse(e.premiere!) <= t);
  const future = dated.filter((e) => Date.parse(e.premiere!) > t);
  return {
    latest: released.at(-1),
    next: future[0],
    upcoming: future.slice(1, 1 + count),
  };
}

const dateFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Amsterdam',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});
const timeFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Amsterdam',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** "Tue 8 Dec, 16:00 CET" (all premieres are in Amsterdam winter time). */
export function formatPremiere(iso: string, withTime = true): string {
  const d = new Date(iso);
  const date = dateFmt.format(d).replace(',', '');
  return withTime ? `${date}, ${timeFmt.format(d)} CET` : date;
}
