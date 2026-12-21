import { ACCOUNTS } from '../account/config.js';
import { loadClient } from '../account/session.js';
import { loadAttempts } from '../practice/model/attempts.js';
import { readChoice, saveChoice, theirs } from './choice.js';
import { EMPTY_SUMMARY, encodeOff, encodeSummary, merge, parseSummary, readOff, summarise, type Place } from './model.js';

/**
 * The only place learning progress leaves the browser (ADR-0018): one document for each person in the
 * site's own Firestore, holding the summary as text. `firestore.rules` lets a person reach their own
 * and nobody else's. Plain requests, because Firestore's SDK would be a large download for this.
 */
const FIRESTORE = 'https://firestore.googleapis.com';

function addressOf(uid: string): string {
  if (ACCOUNTS.kind !== 'on') throw new Error('Accounts are not configured.');
  const { database, projectId } = ACCOUNTS.config;
  return `${database === '' ? FIRESTORE : database}/v1/projects/${projectId}/databases/(default)/documents/summaries/${encodeURIComponent(uid)}`;
}

async function ask(method: 'GET' | 'PATCH', uid: string, body?: unknown): Promise<Response> {
  const token = await (await loadClient()).token();
  return fetch(addressOf(uid), {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

const keep = (uid: string, data: string) => ask('PATCH', uid, { fields: { data: { stringValue: data } } });

/** One at a time, so that a summary on its way cannot arrive after the request that removes it. */
let queue: Promise<unknown> = Promise.resolve();
function inTurn<T>(work: () => Promise<T>): Promise<T> {
  const p = queue.then(work, work);
  queue = p.catch(() => undefined);
  return p;
}

/** Add what this browser knows to what is kept. Sends nothing without a yes, or when nothing is new. */
export const sendSummary = (uid: string, opened: Place | null): Promise<void> =>
  inTurn(async () => {
    const choice = readChoice(uid);
    if (choice === null || !choice.on) return;
    const got = await ask('GET', uid);
    if (!got.ok && got.status !== 404) throw new Error(`The summary could not be read (${String(got.status)}).`);
    const kept = got.ok ? ((await got.json()) as { fields?: { data?: { stringValue?: string } } }).fields?.data?.stringValue : undefined;
    const off = readOff(kept ?? '');
    if (off !== null && off > choice.at) {
      // They said no in another browser after saying yes in this one.
      saveChoice(uid, { on: false, old: choice.old, at: off, cleared: true });
      return;
    }
    const next = encodeSummary(merge(parseSummary(kept ?? '') ?? EMPTY_SUMMARY, summarise(theirs(loadAttempts().log.attempts, uid, choice), opened)));
    // Asked again: they may have said no while the first request was out.
    if (next === kept || readChoice(uid)?.on !== true) return;
    const put = await keep(uid, next);
    if (!put.ok) throw new Error(`The summary could not be kept (${String(put.status)}).`);
  });

/** Put a bare "no" where the summary was. Without a database there was never a summary. */
export const removeSummary = (uid: string): Promise<void> =>
  inTurn(async () => {
    const res = await keep(uid, encodeOff(new Date().toISOString()));
    if (res.ok || res.status === 404) return;
    if (res.status === 403 && (await res.text()).includes('SERVICE_DISABLED')) return;
    throw new Error(`The summary could not be removed (${String(res.status)}).`);
  });

/** After a no: remove the copy, and remember that it is gone. Throws if it could not be, to be tried again. */
export async function clearShared(uid: string): Promise<void> {
  await removeSummary(uid);
  const c = readChoice(uid);
  if (c !== null && !c.on) saveChoice(uid, { ...c, cleared: true });
}
