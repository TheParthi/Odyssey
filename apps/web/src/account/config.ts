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
  /**
   * Development only: a stand-in for the store of shared summaries, such as http://127.0.0.1:8099.
   * Empty otherwise. Google's own address lives in share/send.ts, so a build without sharing does
   * not carry it (owner, 2026-12-21: Firebase Authentication only at launch, no Firestore).
   */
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
  // `import.meta.env.DEV` first, so a production build does not even carry the setting's name.
  const database = import.meta.env.DEV && env['DEV'] === true ? value('VITE_FIRESTORE_EMULATOR') : '';
  return {
    kind: 'on',
    config: {
      apiKey: value('VITE_FIREBASE_API_KEY'),
      authDomain: value('VITE_FIREBASE_AUTH_DOMAIN'),
      projectId: value('VITE_FIREBASE_PROJECT_ID'),
      appId: value('VITE_FIREBASE_APP_ID'),
      emulator: emulator === '' ? null : emulator,
      database,
    },
  };
}

export const ACCOUNTS: AccountsSetting = readAccountsSetting(import.meta.env);

/** True only when all four settings are present. Every account feature hangs on this. */
export const ACCOUNTS_ON = ACCOUNTS.kind === 'on';

/**
 * Whether learners may share a progress summary across devices (ADR-0018). Off unless a development
 * build asks for it with VITE_PROGRESS_SHARING=on; any other value, or none, is off.
 */
export function readSharing(env: Readonly<Record<string, unknown>>): boolean {
  return env['DEV'] === true && env['VITE_PROGRESS_SHARING'] === 'on';
}

/**
 * Sharing is off in every production build (owner, 2026-12-21): progress stays in the browser and
 * Firestore is never contacted. `import.meta.env.DEV` is replaced with `false` when building for
 * production, so this is a constant there whatever the environment says, and the sharing code is
 * left out of the build (`scripts/build-live.mjs` fails if any of it is found).
 */
export const SHARING_ON: boolean = import.meta.env.DEV && ACCOUNTS_ON && readSharing(import.meta.env);

if (ACCOUNTS.kind === 'incomplete') {
  console.warn(`Odyssey accounts are off: ${ACCOUNTS.missing.join(', ')} not set. See docs/FIREBASE-SETUP.md.`);
}
