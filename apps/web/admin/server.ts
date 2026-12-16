import { createSign } from 'node:crypto';
import { appendFile, mkdir, readFile, readdir } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { loadEnv, type Plugin } from 'vite';

/**
 * The administrator's side of accounts (ADR-0017): a part of the development server on the owner's
 * own computer. It is not in `npm run build`, so a hosted copy of the site has no admin address.
 *
 * Who may use it: the one email in ODYSSEY_ADMIN_EMAIL, signed in and confirmed. Every request
 * carries the person's sign-in token and Google itself is asked, every time, whose it is; nothing the
 * browser claims is believed. No password is kept or seen here.
 *
 * What it may do: list accounts, disable and enable one, send a password reset, and read the practice
 * summaries people agreed to share (ADR-0018). The key that allows
 * this is a file outside the project, read when needed and never sent anywhere but Google.
 */
interface Settings {
  readonly apiKey: string;
  readonly project: string;
  readonly adminEmail: string;
  /** Holds the key file and the log of what was done. */
  readonly folder: string;
  /** The local Auth emulator, for tests. It needs no key. */
  readonly emulator: string | null;
  /** Where the summaries are: Google's address, or a stand-in for tests. */
  readonly database: string;
}

interface Account {
  readonly localId: string;
  readonly email?: string;
  readonly displayName?: string;
  readonly emailVerified?: boolean;
  readonly disabled?: boolean;
  readonly createdAt?: string;
  readonly lastLoginAt?: string;
  readonly providerUserInfo?: ReadonlyArray<{ readonly providerId: string }>;
}

class Refused extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
  }
}

const BASE = '/admin-api/';
const LOCAL = new Set(['localhost', '127.0.0.1', '[::1]']);
/** More people than this and the page says the list is cut. */
const MAX_LISTED = 5000;

const api = (s: Settings, path: string) => `${s.emulator === null ? 'https:/' : s.emulator}/identitytoolkit.googleapis.com/v1/${path}`;

async function post<T>(url: string, body: unknown, bearer?: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(bearer === undefined ? {} : { Authorization: `Bearer ${bearer}` }) },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Refused(502, 'offline');
  }
  if (!res.ok) throw new Refused(502, 'google-refused');
  return (await res.json()) as T;
}

/* ---------------- who is asking ---------------- */

async function whoIsAsking(s: Settings, req: IncomingMessage): Promise<Account> {
  const token = /^Bearer ([\w.-]+)$/.exec(req.headers.authorization ?? '')?.[1];
  if (token === undefined) throw new Refused(401, 'signed-out');
  const { users } = await post<{ users?: Account[] }>(api(s, `accounts:lookup?key=${encodeURIComponent(s.apiKey)}`), { idToken: token }).catch((err: unknown) => {
    // Google refuses a token that is false, out of date, or from another project.
    throw err instanceof Refused && err.code === 'google-refused' ? new Refused(401, 'signed-out') : err;
  });
  const me = users?.[0];
  if (me === undefined || me.disabled === true) throw new Refused(401, 'signed-out');
  // Unconfirmed does not count: anybody can register with an address that is not theirs.
  if (s.adminEmail === '' || me.emailVerified !== true || me.email?.toLowerCase() !== s.adminEmail) throw new Refused(403, 'not-admin');
  return me;
}

/* ---------------- the key ---------------- */

interface Key {
  readonly type?: string;
  readonly project_id?: string;
  readonly client_email?: string;
  readonly private_key?: string;
}

async function readKey(s: Settings): Promise<{ email: string; key: string }> {
  const names = await readdir(s.folder).catch(() => []);
  for (const name of names.filter((n) => n.endsWith('.json'))) {
    try {
      const k = JSON.parse(await readFile(join(s.folder, name), 'utf8')) as Key;
      if (k.type === 'service_account' && k.project_id === s.project && k.client_email !== undefined && k.private_key !== undefined) return { email: k.client_email, key: k.private_key };
    } catch {
      // Not a key, or not readable: the next file may be.
    }
  }
  throw new Refused(409, 'no-key');
}

let held: { readonly token: string; readonly until: number } | null = null;

/** The key signs a short note; Google answers with a pass that lasts an hour. */
async function pass(s: Settings): Promise<string> {
  if (s.emulator !== null) return 'owner';
  const { email, key } = await readKey(s);
  if (held !== null && held.until > Date.now() + 60_000) return held.token;
  const now = Math.floor(Date.now() / 1000);
  const url = 'https://oauth2.googleapis.com/token';
  const part = (x: unknown) => Buffer.from(JSON.stringify(x)).toString('base64url');
  const note = `${part({ alg: 'RS256', typ: 'JWT' })}.${part({ iss: email, scope: 'https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/datastore', aud: url, iat: now, exp: now + 3600 })}`;
  let signed: string;
  try {
    signed = createSign('RSA-SHA256').update(note).sign(key, 'base64url');
  } catch {
    throw new Refused(409, 'bad-key');
  }
  const got = await post<{ access_token: string; expires_in: number }>(url, { grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${note}.${signed}` }).catch((err: unknown) => {
    throw err instanceof Refused && err.code === 'google-refused' ? new Refused(409, 'bad-key') : err;
  });
  held = { token: got.access_token, until: Date.now() + got.expires_in * 1000 };
  return held.token;
}

/* ---------------- what can be done ---------------- */

const day = (ms: string | undefined): string | null => (ms === undefined || ms === '0' ? null : new Date(Number(ms)).toISOString());

/** Only these fields leave: Google's own answer also holds password hashes. */
const told = (a: Account) => ({
  id: a.localId,
  email: a.email ?? '',
  name: a.displayName ?? '',
  confirmed: a.emailVerified === true,
  disabled: a.disabled === true,
  providers: (a.providerUserInfo ?? []).map((p) => p.providerId),
  created: day(a.createdAt),
  lastSignIn: day(a.lastLoginAt),
});

async function list(s: Settings) {
  const bearer = await pass(s);
  const all: Account[] = [];
  let next: string | undefined;
  do {
    const q = new URLSearchParams({ maxResults: '500', ...(next === undefined ? {} : { nextPageToken: next }) });
    const res = await fetch(api(s, `projects/${s.project}/accounts:batchGet?${q.toString()}`), { headers: { Authorization: `Bearer ${bearer}` } }).catch(() => {
      throw new Refused(502, 'offline');
    });
    if (!res.ok) throw new Refused(502, 'google-refused');
    const page = (await res.json()) as { users?: Account[]; nextPageToken?: string };
    all.push(...(page.users ?? []));
    next = page.users === undefined || page.nextPageToken === '' ? undefined : page.nextPageToken;
  } while (next !== undefined && all.length < MAX_LISTED);
  return { people: all.map(told), cut: next !== undefined };
}

interface Shared {
  readonly id: string;
  /** The summary exactly as that person's browser wrote it. The page checks it before use. */
  readonly data: string;
  readonly updated: string;
}

async function summaries(s: Settings): Promise<{ shared: ReadonlyArray<Shared> }> {
  const bearer = await pass(s);
  const shared: Shared[] = [];
  let next: string | undefined;
  do {
    const q = new URLSearchParams({ pageSize: '300', ...(next === undefined ? {} : { pageToken: next }) });
    const res = await fetch(`${s.database}/v1/projects/${s.project}/databases/(default)/documents/summaries?${q.toString()}`, { headers: { Authorization: `Bearer ${bearer}` } }).catch(() => {
      throw new Refused(502, 'offline');
    });
    if (!res.ok) {
      // Either Firestore was never switched on for the project, or no database has been made in it.
      const missing = res.status === 404 || (res.status === 403 && (await res.text()).includes('SERVICE_DISABLED'));
      throw missing ? new Refused(409, 'no-database') : new Refused(502, 'google-refused');
    }
    const page = (await res.json()) as { documents?: Array<{ name: string; updateTime: string; fields?: { data?: { stringValue?: string } } }>; nextPageToken?: string };
    for (const d of page.documents ?? []) shared.push({ id: d.name.slice(d.name.lastIndexOf('/') + 1), data: d.fields?.data?.stringValue ?? '', updated: d.updateTime });
    next = page.nextPageToken === '' ? undefined : page.nextPageToken;
  } while (next !== undefined && shared.length < MAX_LISTED);
  return { shared };
}

async function body(req: IncomingMessage): Promise<Record<string, unknown>> {
  let text = '';
  for await (const part of req) {
    text += String(part);
    if (text.length > 2000) throw new Refused(400, 'bad-request');
  }
  try {
    const v: unknown = JSON.parse(text);
    if (typeof v === 'object' && v !== null) return v as Record<string, unknown>;
  } catch {
    // Said below.
  }
  throw new Refused(400, 'bad-request');
}

async function change(s: Settings, me: Account, action: string, req: IncomingMessage) {
  const { id } = await body(req);
  if (typeof id !== 'string' || !/^[\w-]{1,128}$/.test(id)) throw new Refused(400, 'bad-request');
  if (id === me.localId && action !== 'reset') throw new Refused(400, 'yourself');
  const bearer = await pass(s);
  const find = async () => {
    const { users } = await post<{ users?: Account[] }>(api(s, `projects/${s.project}/accounts:lookup`), { localId: [id] }, bearer);
    const found = users?.[0];
    if (found === undefined) throw new Refused(404, 'no-such-person');
    return found;
  };
  const person = await find();
  // Written before it is done: an action with no record is worse than a record of a failed one.
  await mkdir(s.folder, { recursive: true });
  await appendFile(join(s.folder, 'admin-log.jsonl'), `${JSON.stringify({ at: new Date().toISOString(), action, id })}\n`);
  if (action === 'reset') {
    if (person.email === undefined) throw new Refused(400, 'bad-request');
    await post(api(s, `accounts:sendOobCode?key=${encodeURIComponent(s.apiKey)}`), { requestType: 'PASSWORD_RESET', email: person.email });
    return told(person);
  }
  const off = action === 'disable';
  // Disabling also ends the sessions that person has open.
  await post(api(s, `projects/${s.project}/accounts:update`), { localId: id, disableUser: off, ...(off ? { validSince: String(Math.floor(Date.now() / 1000)) } : {}) }, bearer);
  return told(await find());
}

async function answer(s: Settings, req: IncomingMessage): Promise<unknown> {
  const host = req.headers.host ?? '';
  const from = req.socket.remoteAddress ?? '';
  if (!LOCAL.has(host.replace(/:\d+$/, '')) || !/^(::1|(::ffff:)?127\.\d+\.\d+\.\d+)$/.test(from)) throw new Refused(403, 'not-here');
  if (req.headers.origin !== undefined && req.headers.origin !== `http://${host}`) throw new Refused(403, 'not-here');
  const me = await whoIsAsking(s, req);
  const what = `${req.method ?? ''} ${(req.url ?? '').slice(BASE.length)}`;
  switch (what) {
    case 'GET me':
      return { admin: true };
    case 'GET people':
      return { ...(await list(s)), me: me.localId };
    case 'GET summaries':
      return summaries(s);
    case 'POST disable':
    case 'POST enable':
    case 'POST reset':
      return change(s, me, what.slice(5), req);
    default:
      throw new Refused(404, 'not-found');
  }
}

export function adminServer(): Plugin {
  let settings: Settings | null = null;
  return {
    name: 'odyssey-admin',
    apply: 'serve',
    configResolved(config) {
      const env = loadEnv(config.mode, config.envDir === false ? config.root : config.envDir, '');
      settings = {
        apiKey: env['VITE_FIREBASE_API_KEY'] ?? '',
        project: env['VITE_FIREBASE_PROJECT_ID'] ?? '',
        adminEmail: (env['ODYSSEY_ADMIN_EMAIL'] ?? '').trim().toLowerCase(),
        folder: env['ODYSSEY_ADMIN_FOLDER'] ?? join(homedir(), '.odyssey'),
        emulator: env['VITE_FIREBASE_AUTH_EMULATOR'] ?? null,
        database: env['VITE_FIRESTORE_EMULATOR'] ?? 'https://firestore.googleapis.com',
      };
    },
    configureServer(server) {
      server.middlewares.use((req: IncomingMessage, res: ServerResponse, next: () => void) => {
        const s = settings;
        if (s === null || !(req.url ?? '').startsWith(BASE)) return next();
        const send = (status: number, value: unknown) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(value));
        };
        answer(s, req).then(
          (value) => send(200, value),
          (err: unknown) => (err instanceof Refused ? send(err.status, { error: err.code }) : send(500, { error: 'failed' })),
        );
      });
    },
  };
}
