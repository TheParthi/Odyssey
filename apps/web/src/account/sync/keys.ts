/**
 * Which of the browser's `odyssey:` keys are saved to a person's account, and how two copies of
 * one are brought together. One list, read by the sync engine, the sign-out wipe and the tests.
 *
 * Three scopes:
 *
 *  - `device`: about this browser, not the person (a panel width, the engine opt-in). Never sent,
 *    never wiped.
 *  - `pref`: the person's taste (theme, last language). Sent, but left in place at sign-out so the
 *    page does not change its look under the next visitor.
 *  - `person`: their work. Sent, and removed from the browser after a sign-out that saved it.
 *
 * A key nobody has listed is `person` and travels as one whole document: a store added later is
 * saved from its first day, and the worst a missing rule can do is make two devices take turns.
 */
import { BANK_KEYS } from '../../app/bankKeys.js';

export const PREFIX = 'odyssey:';

export type Scope = 'device' | 'pref' | 'person';

/** How two copies of one key are brought together. See merge.ts. */
export type Kind =
  /** One document: the newer edit wins whole, the other copy is kept in the server's history. */
  | 'doc'
  /** A document that carries its own save time (`savedAt`): the later one wins. */
  | 'clocked'
  | 'attempts'
  | 'progress'
  | 'bank'
  | 'notes'
  | 'submissions'
  /** A map of name -> text, merged entry by entry. */
  | 'textmap'
  /** `{ dismissed: [...] }`, only ever grows. */
  | 'dismissed'
  /** A JSON string of space-separated ids, only ever grows. */
  | 'words'
  /** A JSON list of ids that can be ticked and unticked. */
  | 'idset'
  | 'profile';

export interface Rule {
  readonly scope: Scope;
  readonly kind: Kind;
}

const DEVICE: Rule = { scope: 'device', kind: 'doc' };
const doc = (scope: Scope): Rule => ({ scope, kind: 'doc' });
const person = (kind: Kind): Rule => ({ scope: 'person', kind });

const EXACT: Readonly<Record<string, Rule>> = {
  'odyssey:engine-optin': DEVICE,
  'odyssey:ui:sidebar': DEVICE,
  'odyssey:ui:list:v1': DEVICE,
  'odyssey:share-old-tries': DEVICE,
  'odyssey:theme': doc('pref'),
  'odyssey:ide:v1:language': doc('pref'),
  'odyssey:program:compiler-language': doc('pref'),
  'odyssey:lld-way': doc('pref'),
  'odyssey:attempts': person('attempts'),
  'odyssey:progress': person('progress'),
  [BANK_KEYS.dsa]: person('bank'),
  [BANK_KEYS.sql]: person('bank'),
  [BANK_KEYS.sd]: person('bank'),
  [BANK_KEYS.lld]: person('bank'),
  'odyssey:problem:notes': person('notes'),
  'odyssey:problem:submissions': person('submissions'),
  'odyssey:project-work': person('textmap'),
  'odyssey:project-journal': person('textmap'),
  'odyssey:place:v1': person('textmap'),
  'odyssey:walkthroughs:v1': person('dismissed'),
  'odyssey:program:git-done': person('words'),
};

const DEVICE_PREFIXES = ['odyssey:problem:split:v1:', 'odyssey:test:', 'odyssey:fire:', 'odyssey:share:'];

/** The rule for one key. `uid` is the account in use: somebody else's profile is not this person's. */
export function ruleFor(key: string, uid: string): Rule | null {
  if (!key.startsWith(PREFIX)) return null;
  const exact = EXACT[key];
  if (exact !== undefined) return exact;
  // The copy a store sets aside when it cannot read its own data: a rescue, not work to merge.
  if (key.endsWith(':unreadable')) return DEVICE;
  if (DEVICE_PREFIXES.some((p) => key.startsWith(p))) return DEVICE;
  if (key.startsWith('odyssey:profile:')) return key === profileKey(uid) ? person('profile') : DEVICE;
  if (key.startsWith('odyssey:lld-tried:')) return person('idset');
  if (key.startsWith('odyssey:workspace:')) return person('clocked');
  return person('doc');
}

export const profileKey = (uid: string): string => `odyssey:profile:${uid}`;

/** True for a key whose value goes to the server. */
export function isSaved(key: string, uid: string): boolean {
  const r = ruleFor(key, uid);
  return r !== null && r.scope !== 'device';
}

/**
 * A key that only says "there was work here once", written beside the work itself. It must reach
 * the browser after its work and leave before it, or a half-finished round would tell the person
 * their work was lost.
 */
export const isCrumb = (key: string): boolean => key === 'odyssey:progress-seen' || key.startsWith('odyssey:breadcrumb:');

/** Work before its crumb. */
export function writeOrder(a: string, b: string): number {
  return Number(isCrumb(a)) - Number(isCrumb(b));
}

/* ------------------------------------------------------------ names outside `odyssey:` */

/** Whose work the `person` keys in this browser are. Absent: nobody's yet. */
export const OWNER_KEY = 'odyssey-sync-owner';
/** What this browser and the server last agreed on, for one account. */
export const stateKey = (uid: string): string => `odyssey-sync:${uid}`;
/** Work set aside for an account while somebody else uses the browser. */
export const heldKey = (uid: string, key: string): string => `odyssey-held:${uid}:${key}`;
export const heldPrefix = (uid: string): string => `odyssey-held:${uid}:`;
/** Stands in for an account that nobody has named: work found here that the person said is not theirs. */
export const NOBODY = '?';
/** This account has already said that about this browser: it is not asked again. */
export const notMineKey = (uid: string): string => `odyssey-sync-not-mine:${uid}`;
/** When a sign-out last cleared this browser, so its other tabs can clear what they write after it. */
export const LEFT_KEY = 'odyssey-sync-left';
