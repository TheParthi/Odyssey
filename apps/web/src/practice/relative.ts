/** "today", "yesterday", "in 3 days", "on Thu 10 Dec" — for YYYY-MM-DD dates in the learner's calendar. */
export function dayPhrase(date: string, today: string): string {
  const d = Date.parse(`${date}T00:00:00Z`);
  const t = Date.parse(`${today}T00:00:00Z`);
  const diff = Math.round((d - t) / 86_400_000);
  if (diff === 0) return 'today';
  if (diff === -1) return 'yesterday';
  if (diff === 1) return 'tomorrow';
  if (diff < 0 && diff > -7) return `${String(-diff)} days ago`;
  if (diff > 0 && diff < 7) return `in ${String(diff)} days`;
  const f = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  return `on ${f.format(new Date(d))}`;
}

/** "2 hours ago" from an ISO time. */
export function agoPhrase(iso: string, now: Date): string {
  const s = Math.round((now.getTime() - Date.parse(iso)) / 1000);
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  if (s < 60) return 'just now';
  if (s < 3600) return rtf.format(-Math.floor(s / 60), 'minute');
  if (s < 86_400) return rtf.format(-Math.floor(s / 3600), 'hour');
  return rtf.format(-Math.floor(s / 86_400), 'day');
}
