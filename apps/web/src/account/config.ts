/**
 * Whether this copy of Odyssey has accounts, decided at build time from public Firebase settings.
 *
 * With none of them set there are no accounts: no page, no sidebar entry, no SDK and no request.
 * These four values are public by design (they name the project, they do not open it). A secret has
 * no place here: anything beginning VITE_ is copied into the files every visitor downloads.
 */
export interface AccountsConfig {
  readonly apiKey: string;
  readonly authDomain: string;
  readonly projectId: string;
  readonly appId: string;
  /** Development only: the address of the local Auth emulator, such as http://127.0.0.1:9099. */
  readonly emulator: string | null;
  /** Where the shared summaries are kept: Google's address, or in development a stand-in. */
  readonly database: string;
}

export type AccountsSetting =
  | { readonly kind: 'off' }
  | { readonly kind: 'incomplete'; readonly missing: ReadonlyArray<string> }
  | { readonly kind: 'on'; readonly config: AccountsConfig };

const NAMES = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
] as const;

export function readAccountsSetting(env: Readonly<Record<string, unknown>>): AccountsSetting {
  const value = (name: string): string => {
    const raw = env[name];
    return typeof raw === 'string' ? raw.trim() : '';
  };
  const missing = NAMES.filter((n) => value(n) === '');
  if (missing.length === NAMES.length) return { kind: 'off' };
  if (missing.length > 0) return { kind: 'incomplete', missing };
  const emulator = env['DEV'] === true ? value('VITE_FIREBASE_AUTH_EMULATOR') : '';
  const database = env['DEV'] === true ? value('VITE_FIRESTORE_EMULATOR') : '';
  return {
    kind: 'on',
    config: {
      apiKey: value('VITE_FIREBASE_API_KEY'),
      authDomain: value('VITE_FIREBASE_AUTH_DOMAIN'),
      projectId: value('VITE_FIREBASE_PROJECT_ID'),
      appId: value('VITE_FIREBASE_APP_ID'),
      emulator: emulator === '' ? null : emulator,
      database: database === '' ? 'https://firestore.googleapis.com' : database,
    },
  };
}

export const ACCOUNTS: AccountsSetting = readAccountsSetting(import.meta.env);

/** True only when all four settings are present. Every account feature hangs on this. */
export const ACCOUNTS_ON = ACCOUNTS.kind === 'on';

if (ACCOUNTS.kind === 'incomplete') {
  console.warn(`Odyssey accounts are off: ${ACCOUNTS.missing.join(', ')} not set. See docs/FIREBASE-SETUP.md.`);
}
