import { Button } from '@odyssey/ui';
import { useEffect, useState } from 'react';
import { Door } from '../account/Entry.js';
import { Outcome, type Said } from '../account/forms.js';
import { parseRoute } from '../app/route.js';
import { readLastVisit } from '../app/studioEntry.js';
import { ATTEMPTS_CHANGE_EVENT } from '../practice/record.js';
import { saveChoice, unnamedTries, useChoice } from './choice.js';
import type { Place } from './model.js';
import { clearShared, sendSummary } from './send.js';
import './Sharing.css';

const FULL = 'This browser is not letting Odyssey keep anything. Allow storage for this site, then try again.';

/** What is seen and what is not, in the same words wherever it is asked or explained. */
function WhatIsSeen() {
  return (
    <dl className="share__what">
      <div>
        <dt>They can see</dt>
        <dd>Your streak and the days you practised, the problems you passed, your last tries, and the last page you opened.</dd>
      </div>
      <div>
        <dt>They cannot see</dt>
        <dd>Your code, your notes, your phone number or your college.</dd>
      </div>
    </dl>
  );
}

/** Asked before anything is sent, once for each account in each browser. */
export function AskToShare({ uid }: { uid: string }) {
  const [unnamed] = useState(unnamedTries);
  const [mine, setMine] = useState(false);
  const [said, setSaid] = useState<Said>(null);
  const answer = (on: boolean) => {
    if (!saveChoice(uid, { on, old: on && mine })) setSaid({ kind: 'fault', text: FULL });
  };
  return (
    <Door title="Share your progress?" lede="The person who runs Odyssey would like to see how everybody is getting on.">
      <WhatIsSeen />
      {unnamed > 0 && (
        <label className="share__old">
          <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} />
          <span>
            {unnamed === 1 ? 'The 1 earlier try' : `The ${unnamed.toLocaleString('en')} earlier tries`} saved in this browser {unnamed === 1 ? 'is' : 'are'} mine. Include {unnamed === 1 ? 'it' : 'them'}.
          </span>
        </label>
      )}
      <div className="acct__row">
        <Button variant="primary" onClick={() => answer(true)}>
          Share my progress
        </Button>
        <Button variant="secondary" onClick={() => answer(false)}>
          Keep it private
        </Button>
      </div>
      <Outcome said={said} />
      <p className="acct__hint">Everything works the same either way. Your latest answer counts in every browser, and you can change it on your Account page.</p>
    </Door>
  );
}

/** The same choice, on the account page. */
export function ShareSetting({ uid }: { uid: string }) {
  const choice = useChoice(uid);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<Said>(null);
  const on = choice?.on === true;
  const start = () => setSaid(saveChoice(uid, { on: true, old: choice?.old ?? false }) ? { kind: 'done', text: 'Your progress is shared again.' } : { kind: 'fault', text: FULL });
  const stop = () => {
    // Off first, so that nothing more is sent while the copy is being removed.
    if (!saveChoice(uid, { on: false, old: choice?.old ?? false })) {
      setSaid({ kind: 'fault', text: FULL });
      return;
    }
    setBusy(true);
    setSaid(null);
    clearShared(uid)
      .then(
        () => setSaid({ kind: 'done', text: 'Sharing is off, and what was shared has been deleted.' }),
        () => setSaid({ kind: 'fault', text: 'Nothing more will be sent, but what you shared before could not be deleted yet. Odyssey tries again each time you open it.' }),
      )
      .finally(() => setBusy(false));
  };
  return (
    <>
      <p className="pg__text">
        <strong>{on ? 'The person who runs Odyssey can see your progress.' : choice?.cleared === true ? 'Your progress is private.' : 'Sharing is off.'}</strong>
        {!on && choice?.cleared === true && ' Nobody but you can see it.'}
      </p>
      <WhatIsSeen />
      <div className="acct__row">
        <Button variant="secondary" loading={busy} onClick={on ? stop : start}>
          {busy ? 'Deleting the copy…' : on ? 'Stop sharing and delete the copy' : 'Share my progress'}
        </Button>
      </div>
      <Outcome said={said} />
    </>
  );
}

const SOON_MS = 4_000;
/** Moving between pages is not worth a request each time. */
const PLACE_MS = 30_000;

/** Sends the summary a little after something changes. A failure is quiet and the next change tries again: nothing is lost, because the browser holds the original. */
export function KeepShared({ uid }: { uid: string }) {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let due = Infinity;
    let opened: Place | null = null;
    const soon = (ms: number) => {
      const at = Date.now() + ms;
      if (at >= due) return;
      if (timer !== null) clearTimeout(timer);
      due = at;
      timer = setTimeout(() => {
        due = Infinity;
        sendSummary(uid, opened).catch(() => undefined);
      }, ms);
    };
    const look = () => {
      const r = parseRoute(location.hash);
      const v = readLastVisit();
      if (r.view !== 'studio' || v === null || r.studioId !== v.studioId || r.lessonId !== v.lessonId) return false;
      opened = { studio: v.studioId, lesson: v.lessonId, at: new Date().toISOString() };
      return true;
    };
    // The visit is written just after the address changes.
    const moved = () => void setTimeout(() => look() && soon(PLACE_MS), 0);
    const tried = () => soon(SOON_MS);
    moved();
    soon(SOON_MS);
    addEventListener('hashchange', moved);
    addEventListener(ATTEMPTS_CHANGE_EVENT, tried);
    addEventListener('online', tried);
    return () => {
      if (timer !== null) clearTimeout(timer);
      removeEventListener('hashchange', moved);
      removeEventListener(ATTEMPTS_CHANGE_EVENT, tried);
      removeEventListener('online', tried);
    };
  }, [uid]);
  return null;
}

/** After a no, the copy must go even if the first attempt failed: tried each time the site opens, and when the connection returns. */
export function KeepCleared({ uid }: { uid: string }) {
  useEffect(() => {
    const clear = () => void clearShared(uid).catch(() => undefined);
    clear();
    addEventListener('online', clear);
    return () => removeEventListener('online', clear);
  }, [uid]);
  return null;
}
