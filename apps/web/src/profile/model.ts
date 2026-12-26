import { accept, isRecord, readLocal, reject, writeLocal, type Decoder } from '@odyssey/persistence';
import { useCallback, useEffect, useState } from 'react';

/**
 * What a person says about themselves, beyond what signing in needs.
 *
 * It is kept in this browser, under their own account id, like everything else they do here: the
 * sign-in service has no place for a college or a year, and there is no Odyssey server. The name is
 * not here: that belongs to the account.
 */
export const STATUSES = [
  { id: 'school', label: 'In school' },
  { id: 'college', label: 'In college' },
  { id: 'fresher', label: 'Fresher (finished college)' },
  { id: 'working', label: 'Working' },
  { id: 'other', label: 'Something else' },
] as const;
export type Status = (typeof STATUSES)[number]['id'];

export const COLLEGE_YEARS = ['1st year', '2nd year', '3rd year', '4th year', '5th year', 'Postgraduate'] as const;

export interface Profile {
  readonly status: Status;
  /** The college, or the school for somebody still in one. */
  readonly college: string;
  /** "3rd year" in college; the year they finished for a fresher or somebody working. */
  readonly year: string;
  readonly phone: string;
  readonly headline: string;
  readonly about: string;
  readonly city: string;
  readonly skills: ReadonlyArray<string>;
  readonly github: string;
  readonly linkedin: string;
  readonly website: string;
}

export const EMPTY: Profile = { status: 'college', college: '', year: '', phone: '', headline: '', about: '', city: '', skills: [], github: '', linkedin: '', website: '' };

const TEXTS = ['college', 'year', 'phone', 'headline', 'about', 'city', 'github', 'linkedin', 'website'] as const;

export const decodeProfile: Decoder<Profile> = (raw) => {
  if (!isRecord(raw)) return reject('The stored profile is not an object.');
  const status = STATUSES.find((s) => s.id === raw['status'])?.id;
  if (status === undefined) return reject('The stored profile has no status this version knows.');
  const out: Record<string, unknown> = { status };
  for (const k of TEXTS) out[k] = typeof raw[k] === 'string' ? raw[k] : '';
  out['skills'] = Array.isArray(raw['skills']) ? raw['skills'].filter((x): x is string => typeof x === 'string') : [];
  return accept(out as unknown as Profile);
};

const keyOf = (uid: string) => `odyssey:profile:${uid}`;
export const PROFILE_CHANGE_EVENT = 'odyssey:profile-changed';

export function readProfile(uid: string): Profile | null {
  const d = readLocal(keyOf(uid), decodeProfile);
  return d.kind === 'ok' ? d.value : null;
}

export function saveProfile(uid: string, p: Profile): boolean {
  const ok = writeLocal(keyOf(uid), p) === 'written';
  dispatchEvent(new Event(PROFILE_CHANGE_EVENT));
  return ok;
}

export function useProfile(uid: string): [Profile | null, (p: Profile) => boolean] {
  const [profile, setProfile] = useState(() => readProfile(uid));
  useEffect(() => {
    const again = () => setProfile(readProfile(uid));
    again();
    addEventListener(PROFILE_CHANGE_EVENT, again);
    addEventListener('storage', again);
    return () => {
      removeEventListener(PROFILE_CHANGE_EVENT, again);
      removeEventListener('storage', again);
    };
  }, [uid]);
  return [profile, useCallback((p: Profile) => saveProfile(uid, p), [uid])];
}

/* ---------------- checking what was typed ---------------- */

/** An Indian mobile number written any usual way, or any number with its country code. Null if neither. */
export function readPhone(text: string): string | null {
  const t = text.replace(/[\s().-]/g, '');
  const india = /^(?:\+?91|0)?([6-9]\d{9})$/.exec(t);
  if (india !== null) return `+91 ${(india[1] ?? '').slice(0, 5)} ${(india[1] ?? '').slice(5)}`;
  return /^\+(?!91)[1-9]\d{6,14}$/.test(t) ? t : null;
}

/** A full web address, from what people really type: a whole link, or (for a known site) a user name. */
export function readLink(text: string, site?: string): string | null {
  const t = text.trim();
  if (t === '') return '';
  const whole = site !== undefined && /^@?[\w-]+$/.test(t) ? `https://${site}${t.replace(/^@/, '')}` : /^https?:\/\//i.test(t) ? t : `https://${t}`;
  try {
    const u = new URL(whole);
    if ((u.protocol !== 'https:' && u.protocol !== 'http:') || !u.hostname.includes('.')) return null;
    if (site !== undefined) {
      const host = site.split('/')[0] ?? '';
      if (u.hostname !== host && !u.hostname.endsWith(`.${host}`)) return null;
    }
    return u.href.replace(/\/$/, '');
  } catch {
    return null;
  }
}

export interface Problem {
  readonly field: string;
  readonly text: string;
}

const THIS_YEAR = () => new Date().getFullYear();

/** The study and phone answers every account gives. Either what is wrong, or the tidy values. */
export function readBasics(v: { status: string; college: string; year: string; phone: string }): Problem | Pick<Profile, 'status' | 'college' | 'year' | 'phone'> {
  const status = STATUSES.find((s) => s.id === v.status)?.id;
  if (status === undefined) return { field: 'status', text: 'Choose what you are doing now.' };
  const college = v.college.trim();
  const asks = status !== 'other';
  if (asks && college.length < 2) return { field: 'college', text: status === 'school' ? 'Enter the name of your school.' : 'Enter the name of your college.' };
  let year = v.year.trim();
  if (status === 'college' && !COLLEGE_YEARS.some((y) => y === year)) return { field: 'year', text: 'Choose which year you are in.' };
  if (status === 'fresher' || status === 'working') {
    const n = Number(year);
    if (!/^\d{4}$/.test(year) || n < 1960 || n > THIS_YEAR() + 1) return { field: 'year', text: `Enter the year you finished, such as ${String(THIS_YEAR())}.` };
  }
  if (status === 'school' || status === 'other') year = '';
  const phone = readPhone(v.phone);
  if (phone === null) return { field: 'phone', text: 'Enter a 10-digit mobile number, or a number that starts with + and its country code.' };
  return { status, college, year, phone };
}

/** "3rd year, Anna University": one line that says where somebody is. */
export function studyLine(p: Profile): string {
  const at = p.college;
  if (p.status === 'college') return [p.year, at].filter((x) => x !== '').join(', ');
  if (p.status === 'fresher') return `Fresher, ${at}${p.year === '' ? '' : `, finished ${p.year}`}`;
  if (p.status === 'working') return `Working, studied at ${at}${p.year === '' ? '' : ` until ${p.year}`}`;
  return at;
}
