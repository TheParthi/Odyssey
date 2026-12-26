import type { SyncStatus } from './sync/status.js';

/** What the account page says about saving, one plain sentence for each thing worth knowing. */
export function savingWords(s: SyncStatus): { readonly ok: boolean; readonly now: string; readonly more: ReadonlyArray<string> } {
  const p = s.problems;
  const items = (n: number) => (n === 1 ? 'One item' : `${n.toLocaleString('en')} items`);
  const more: string[] = [];
  if (p.tooLarge.length > 0) more.push(`${items(p.tooLarge.length)} ${p.tooLarge.length === 1 ? 'is' : 'are'} too large to save, so ${p.tooLarge.length === 1 ? 'it stays' : 'they stay'} in this browser only. Export your data to keep a copy.`);
  if (p.full) more.push('Your account has no space left, so new work stays in this browser only. Delete drafts you no longer need, or export your data to keep a copy.');
  if (p.unreadable.length > 0) more.push(`${items(p.unreadable.length)} could not be read by this version of the page, so ${p.unreadable.length === 1 ? 'it was' : 'they were'} left as ${p.unreadable.length === 1 ? 'it is' : 'they are'}. Reload the page to get the newest version.`);
  if (p.noRoom) more.push('This browser has no room for all of your saved work. Free some space or allow storage for this site, then reload the page.');
  if (s.fromElsewhere > 0) more.push('Work from another device arrived since you opened this page. Reload if something looks old.');
  switch (s.saving) {
    case 'saved':
      return { ok: more.length === 0 || (s.fromElsewhere > 0 && more.length === 1), now: more.length > 0 && !(s.fromElsewhere > 0 && more.length === 1) ? 'Saved, except what is listed here' : 'Everything is saved', more };
    case 'pending':
      return { ok: true, now: 'Saving your latest changes…', more };
    case 'offline':
      return { ok: false, now: 'The server cannot be reached. Your changes are kept in this browser and saved when it can.', more };
    case 'error':
      return { ok: false, now: 'The last save did not go through. Your changes are kept in this browser, and saving is tried again.', more };
    case 'signed-out':
      return { ok: false, now: 'Your session has ended, so changes are kept in this browser only. Sign out, then sign in again to save them.', more };
  }
}

/** Something the person should know wherever they are: work is staying in this browser. */
export const notSaving = (s: SyncStatus): boolean =>
  s.phase === 'ready' && (s.saving === 'offline' || s.saving === 'error' || s.saving === 'signed-out' || s.problems.full || s.problems.noRoom || s.problems.tooLarge.length > 0);
