import { useCallback, useState } from 'react';
import { Button, Icon, Select } from '@odyssey/ui';
import {
  collectExport,
  exportFilename,
  outcomeMessage,
  persistMessage,
  requestPersistentStorage,
  toExportText,
  type LoadOutcome,
} from '@odyssey/persistence';
import { HAS_SERVER } from '../account/apiBase.js';
import { ACCOUNTS_ON } from '../account/config.js';
import { BrowserStore } from './browserStore.js';
import { resolveTheme, useThemeChoice, type ThemeChoice } from './theme.js';
import './page.css';
import './Settings.css';

/**
 * Settings: the one place for choices about the whole app, rather than about one studio.
 *
 * The export and "keep this in my browser" controls used to sit beside the SQL editor, where
 * they competed with the learner's actual task (LEARNING-EXPERIENCE-MANDATE §14). They are the
 * same controls and the same honest messages — a browser may refuse to keep the work, and a
 * refusal is reported as one — only now they are where a learner looks for them.
 */
export function Settings() {
  const [choice, setChoice] = useThemeChoice();
  const [said, setSaid] = useState<string | null>(null);
  const [busy, setBusy] = useState<'none' | 'export' | 'persist'>('none');
  const [storage, setStorage] = useState<LoadOutcome | null>(null);

  const onExport = useCallback(async () => {
    setBusy('export');
    try {
      const bundle = await collectExport(new BrowserStore());
      const name = exportFilename(bundle.exportedAt);
      const blob = new Blob([toExportText(bundle, HAS_SERVER)], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
      URL.revokeObjectURL(url);
      setSaid(
        bundle.snapshots.length === 0
          ? `Downloaded ${name}. This browser holds no SQL from your lessons yet, so the file explains that rather than being empty.`
          : `Downloaded ${name} with ${String(bundle.snapshots.length)} ${bundle.snapshots.length === 1 ? 'lesson' : 'lessons'} of queries.`,
      );
    } catch {
      setSaid('The download did not start. Your work is still here; copy the editor contents if you need it now.');
    } finally {
      setBusy('none');
    }
  }, []);

  const onPersist = useCallback(async () => {
    setBusy('persist');
    const outcome = await requestPersistentStorage(navigator.storage);
    setSaid(persistMessage(outcome));
    setStorage(null);
    setBusy('none');
  }, []);

  return (
    <div className="settings pg">
      <div className="settings__inner pg__inner">
        <header className="settings__head pg__head">
          <p className="pg__mark">
            <span>Settings</span>
            <span>Theme: {resolveTheme(choice)}</span>
            <span>{HAS_SERVER ? 'Saved to your account' : 'Kept in this browser'}</span>
          </p>
          <h1 className="settings__title pg__title">Settings</h1>
          <p className="settings__lede pg__lede">
            {HAS_SERVER
              ? 'Your theme and languages are saved to your account. Panel sizes stay in this browser.'
              : `Everything here stays in this browser, on this device. ${ACCOUNTS_ON ? 'None of these settings is sent anywhere.' : 'Odyssey sends nothing anywhere.'}`}
          </p>
        </header>

        <section className="settings__group pg__sec" aria-labelledby="set-appearance">
          <h2 className="settings__h2 pg__h" id="set-appearance">
            Appearance
          </h2>
          <div className="pg__body">
          <p className="settings__note pg__text">
            System follows the setting on your device, which right now is {resolveTheme('system')}.
          </p>
          <Select
            label="Theme"
            value={choice}
            onChange={(v: ThemeChoice) => setChoice(v)}
            options={[
              { value: 'system', label: `System (${resolveTheme('system')})` },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
          />
          </div>
        </section>

        <section className="settings__group pg__sec" aria-labelledby="set-work">
          <h2 className="settings__h2 pg__h" id="set-work">
            Your work
          </h2>
          <div className="pg__body">
          <p className="settings__note pg__text">
            {HAS_SERVER
              ? 'Your queries, programs and progress are saved to your account, with a copy in this browser while you are signed in. If the browser clears its copy, it comes back the next time you open Odyssey. Your account page says whether everything is saved.'
              : 'Your queries, programs and progress live in this browser’s storage. Clearing site data removes them, and a browser short of space may clear them without asking. Asking the browser to keep the work can be refused, and a refusal is reported as one.'}
          </p>
          {/* This button's file holds the saved SQL and nothing else, and says so: the full copy is a
              different file, made on the Progress page. */}
          <p className="settings__note pg__text">
            <strong>Export my queries</strong> downloads the SQL from your lessons, as a .sql file. For a
            copy of everything, including progress, programs and project work, use{' '}
            <a className="settings__inline pg__link" href="#/progress">
              Export all my data on the Progress page
            </a>
            .
          </p>
          {storage !== null && (
            <p className="settings__storage" data-lost={storage.kind === 'lost' ? 'true' : undefined} aria-live="polite">
              {outcomeMessage(storage, HAS_SERVER)}
            </p>
          )}
          <div className="settings__controls">
            <Button variant="secondary" onClick={() => void onExport()} disabled={busy !== 'none'}>
              {busy === 'export' ? 'Preparing the file…' : 'Export my queries'}
            </Button>
            <Button variant="secondary" onClick={() => void onPersist()} disabled={busy !== 'none'}>
              {busy === 'persist' ? 'Asking the browser…' : 'Keep this in my browser'}
            </Button>
          </div>
          <p className="settings__said" role="status" aria-live="polite">
            {said ?? ''}
          </p>
          </div>
        </section>

        <section className="settings__group pg__sec" aria-labelledby="set-credits">
          <h2 className="settings__h2 pg__h" id="set-credits">
            About
          </h2>
          <div className="pg__body">
          <p className="settings__note pg__text">
            Every practice list and runtime Odyssey draws on, what was used from it, and its licence.
          </p>
          <a className="settings__link pg__go" href="#/credits">
            Sources and credits
            <span className="pg__go-mark" aria-hidden="true">
              <Icon name="chevron" size={16} />
            </span>
          </a>
          <a className="settings__link pg__go" href="#/terms">
            Terms and privacy
            <span className="pg__go-mark" aria-hidden="true">
              <Icon name="chevron" size={16} />
            </span>
          </a>
          </div>
        </section>
      </div>
    </div>
  );
}
