// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readAccountsSetting, readSharing } from './config.js';
import { explain, explainPasswordChange } from './errors.js';

const FULL = {
  VITE_FIREBASE_API_KEY: 'k',
  VITE_FIREBASE_AUTH_DOMAIN: 'd',
  VITE_FIREBASE_PROJECT_ID: 'p',
  VITE_FIREBASE_APP_ID: 'a',
};

describe('the accounts setting', () => {
  it('is off with nothing set, blank values included', () => {
    expect(readAccountsSetting({})).toEqual({ kind: 'off' });
    expect(readAccountsSetting({ VITE_FIREBASE_API_KEY: ' ' })).toEqual({ kind: 'off' });
  });

  it('is off and names what is missing when only some are set', () => {
    expect(readAccountsSetting({ ...FULL, VITE_FIREBASE_APP_ID: '' })).toEqual({ kind: 'incomplete', missing: ['VITE_FIREBASE_APP_ID'] });
  });

  it('uses the emulator in development only', () => {
    const env = { ...FULL, VITE_FIREBASE_AUTH_EMULATOR: 'http://127.0.0.1:9099' };
    expect(readAccountsSetting({ ...env, DEV: true })).toMatchObject({ kind: 'on', config: { emulator: 'http://127.0.0.1:9099' } });
    expect(readAccountsSetting({ ...env, DEV: false })).toMatchObject({ kind: 'on', config: { emulator: null } });
  });

  it('carries no Firestore address: only a development stand-in, and only when one is set', () => {
    expect(readAccountsSetting({ ...FULL, DEV: false, VITE_FIRESTORE_EMULATOR: 'http://127.0.0.1:8099' })).toMatchObject({ config: { database: '' } });
    expect(readAccountsSetting({ ...FULL, DEV: true })).toMatchObject({ config: { database: '' } });
    expect(readAccountsSetting({ ...FULL, DEV: true, VITE_FIRESTORE_EMULATOR: 'http://127.0.0.1:8099' })).toMatchObject({ config: { database: 'http://127.0.0.1:8099' } });
  });
});

describe('progress sharing (off at launch: Firebase Authentication only)', () => {
  it('is off when the setting is missing or is anything but "on"', () => {
    for (const v of [undefined, '', 'true', '1', 'ON', ' on', 'yes']) expect(readSharing({ DEV: true, VITE_PROGRESS_SHARING: v }), String(v)).toBe(false);
  });

  it('is never on in a production build, even when asked for', () => {
    expect(readSharing({ DEV: false, VITE_PROGRESS_SHARING: 'on' })).toBe(false);
    expect(readSharing({ VITE_PROGRESS_SHARING: 'on' })).toBe(false);
  });

  it('is on only in development, asked for explicitly', () => {
    expect(readSharing({ DEV: true, VITE_PROGRESS_SHARING: 'on' })).toBe(true);
  });
});

describe('what went wrong, in words', () => {
  const err = (code: string) => Object.assign(new Error('raw server text'), { code });

  it('gives a wrong password and an unknown address the same answer', () => {
    expect(explain(err('auth/wrong-password'))).toBe(explain(err('auth/user-not-found')));
    expect(explain(err('auth/wrong-password'))).toBe(explain(err('auth/invalid-credential')));
  });

  it('never shows a raw code or the server’s own text', () => {
    for (const e of [err('auth/something-new'), new Error('boom'), null, 'x']) expect(explain(e)).not.toMatch(/auth\/|raw|boom/);
  });

  it('speaks of the current password when changing it', () => {
    expect(explainPasswordChange(err('auth/invalid-credential'))).toContain('current password');
    expect(explainPasswordChange(err('auth/too-many-requests'))).toContain('Too many tries');
  });
});

describe('the frame, with and without accounts', () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
    location.hash = '#/account';
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    vi.doUnmock('./client.js');
    location.hash = '';
  });

  async function frame() {
    const { Shell } = await import('../app/Shell.js');
    render(
      <Shell studio={null} route={{ view: 'studio', studioId: 'account', lessonId: null }} onNavigate={() => undefined}>
        <p>page</p>
      </Shell>,
    );
  }

  it('has no account entry when nothing is configured, even with a leftover session', async () => {
    localStorage.setItem('firebase:authUser:k:[DEFAULT]', '{}');
    const loaded = vi.fn();
    vi.doMock('./client.js', () => {
      loaded();
      return { start: () => Promise.resolve() };
    });
    await frame();
    expect(screen.queryByRole('button', { name: 'Sign in', hidden: true })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Account', hidden: true })).toBeNull();
    expect(loaded).not.toHaveBeenCalled();
  });

  it('loads the SDK only when a session is stored', async () => {
    for (const [k, v] of Object.entries(FULL)) vi.stubEnv(k, v);
    const start = vi.fn(() => Promise.resolve());
    vi.doMock('./client.js', () => ({ start }));
    await frame();
    expect(screen.getByRole('button', { name: 'Sign in', hidden: true })).toBeInTheDocument();
    expect(start).not.toHaveBeenCalled();

    cleanup();
    vi.resetModules();
    localStorage.setItem('firebase:authUser:k:[DEFAULT]', '{}');
    await frame();
    expect(screen.getByRole('button', { name: 'Account', hidden: true })).toBeInTheDocument();
    await vi.waitFor(() => expect(start).toHaveBeenCalledTimes(1));
  });
});
