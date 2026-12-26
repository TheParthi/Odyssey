import { Button, StateMessage } from '@odyssey/ui';
import { Suspense, lazy, useEffect, useState, type ReactNode } from 'react';
import { Quiet } from '../app/Quiet.js';
import { RouteLoading } from '../app/RouteLoading.js';
import { StudioBoundary } from '../app/StudioBoundary.js';
import { useAdmin } from '../admin/adminApi.js';
import { parseRoute } from '../app/route.js';
import { applyTheme, useThemeChoice } from '../app/theme.js';
import { HAS_SERVER } from './apiBase.js';
import { goOnWithout, retryLoading } from './cloud.js';
import { useSyncStatus } from './sync/status.js';
import { useProfile } from '../profile/model.js';
import { useChoice } from '../share/choice.js';
import { SHARING_ON } from './config.js';
import './Entry.css';
import { takeLink } from './link.js';
import { retrySession, useSession, type AccountUser } from './session.js';

/** `import.meta.env.DEV` written here, not only inside SHARING_ON, so a production build drops the sharing code from this file too. */
const SHARES = import.meta.env.DEV && SHARING_ON;

/**
 * Who sees what, in a build that has accounts (owner, 2026-12-16): a visitor sees the launch page,
 * the credits, the terms and the door; everything else is for somebody signed in with a confirmed email.
 *
 * This decides what is shown. It is not a lock on the files: the problems are in scripts anybody could
 * download. Nothing private is in them.
 */
const PublicCredits = lazy(() => import('./PublicCredits.js').then((m) => ({ default: m.PublicCredits })));
const PublicTerms = lazy(() => import('./PublicCredits.js').then((m) => ({ default: m.PublicTerms })));
const Entry = lazy(() => import('./Entry.js').then((m) => ({ default: m.Entry })));
const Confirm = lazy(() => import('./Entry.js').then((m) => ({ default: m.Confirm })));
const Keep = lazy(() => import('./Entry.js').then((m) => ({ default: m.Keep })));
const Finish = lazy(() => import('./Entry.js').then((m) => ({ default: m.Finish })));

// Progress sharing (ADR-0018) is off in production (see SHARING_ON); its pages are not even built then.
const sharing = SHARES
  ? {
      AskToShare: lazy(() => import('../share/Sharing.js').then((m) => ({ default: m.AskToShare }))),
      KeepCleared: lazy(() => import('../share/Sharing.js').then((m) => ({ default: m.KeepCleared }))),
      KeepShared: lazy(() => import('../share/Sharing.js').then((m) => ({ default: m.KeepShared }))),
    }
  : null;

const LinkPage = lazy(() => import('./LinkPage.js').then((m) => ({ default: m.LinkPage })));

/** Taken once, when the page opens: StrictMode runs an initialiser twice, and the address is clean after the first. */
const opened = takeLink();

function useHash(): string {
  const [hash, setHash] = useState(() => location.hash);
  useEffect(() => {
    const on = () => setHash(location.hash);
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return hash;
}

const wait = <RouteLoading label="Opening Odyssey…" />;

export function Gate({ children }: { children: ReactNode }) {
  const session = useSession();
  const route = parseRoute(useHash());
  const [choice] = useThemeChoice();
  // Outlives the form that set it: registering signs you in, which replaces the form.
  const [note, setNote] = useState<string | null>(null);
  const [link, setLink] = useState(opened);
  useEffect(() => applyTheme(choice), [choice]);

  if (link !== null) {
    return (
      <Suspense fallback={<div className="gate">{wait}</div>}>
        <LinkPage
          link={link}
          onLeave={(to) => {
            location.hash = to;
            setLink(null);
          }}
        />
      </Suspense>
    );
  }

  if (session.kind === 'checking') return <div className="gate">{wait}</div>;
  if (session.kind === 'failed') {
    return (
      <div className="gate">
        <StateMessage kind="fault" heading="The sign-in service did not load." next="Check your connection and try again. Your work in this browser is not affected." action={<Button onClick={retrySession}>Try again</Button>} />
      </div>
    );
  }
  if (session.kind === 'in') {
    return (
      <Suspense fallback={<div className="gate">{wait}</div>}>
        <Member key={session.user.uid} user={session.user} note={note} onNote={setNote}>
          {children}
        </Member>
      </Suspense>
    );
  }
  const part = route.view === 'studio' ? route.lessonId : null;
  const view = route.view === 'studio' && route.studioId === 'account' && (part === 'register' || part === 'reset') ? part : 'sign-in';
  return (
    <StudioBoundary key={route.view === 'studio' ? route.studioId : 'index'} studioTitle="sign-in" onHome={() => (location.hash = '#/')}>
      <Suspense fallback={<div className="gate">{wait}</div>}>
        {route.view === 'index' ? (
          <>{children}</>
        ) : route.studioId === 'credits' ? (
          <PublicCredits anchor={part} />
        ) : route.studioId === 'terms' ? (
          <PublicTerms />
        ) : (
          <Entry key={view} view={view} wanted={route.studioId !== 'account'} onNote={setNote} />
        )}
      </Suspense>
    </StudioBoundary>
  );
}

function Member({ user, note, onNote, children }: { user: AccountUser; note: string | null; onNote: (n: string | null) => void; children: ReactNode }) {
  const [profile] = useProfile(user.uid);
  const admin = useAdmin(user);
  const choice = useChoice(user.uid);
  const { phase } = useSyncStatus();
  if (!user.verified) return <Confirm user={user} note={note} onNote={onNote} />;
  // With a server, their saved work is brought in before any page reads the browser.
  if (HAS_SERVER && phase === 'off') return <div className="gate">{wait}</div>;
  if (HAS_SERVER && phase === 'loading') {
    return (
      <div className="gate">
        <RouteLoading label="Loading your saved work…" />
      </div>
    );
  }
  if (HAS_SERVER && phase === 'asking') return <Keep user={user} />;
  if (HAS_SERVER && (phase === 'unloaded' || phase === 'no-room')) {
    return (
      <div className="gate">
        <StateMessage
          kind="fault"
          heading={phase === 'no-room' ? 'This browser has no space left for your work.' : 'Odyssey did not load completely.'}
          next={
            phase === 'no-room'
              ? 'Your saved work is safe on the server, and nothing here was deleted. Free some space for this site, then try again, or use another browser.'
              : 'Your saved work is safe on the server. Check your connection and try again. If that does not help, reload the page.'
          }
          action={
            <Button variant="primary" onClick={retryLoading}>
              Try again
            </Button>
          }
        />
      </div>
    );
  }
  if (HAS_SERVER && phase === 'failed') {
    return (
      <div className="gate">
        <StateMessage
          kind="fault"
          heading="Your saved work could not be loaded."
          next="It is safe on the server. Check your connection and try again. You can also continue without it: what you do now is kept in this browser and added to your saved work later."
          action={
            <div className="acct__row">
              <Button variant="primary" onClick={retryLoading}>
                Try again
              </Button>
              <Button variant="secondary" onClick={goOnWithout}>
                Continue without it
              </Button>
            </div>
          }
        />
      </div>
    );
  }
  // The administrator is here to look after accounts, so the questions about college are not asked.
  if (profile === null && admin === 'asking') return <div className="gate">{wait}</div>;
  if (profile === null && admin === 'no') return <Finish user={user} />;
  if (sharing === null) return <>{children}</>;
  const { AskToShare, KeepCleared, KeepShared } = sharing;
  if (choice === null) return <AskToShare uid={user.uid} />;
  return (
    <>
      {(choice.on || !choice.cleared) && (
        <Quiet key={String(choice.on)}>
          <Suspense fallback={null}>
            {choice.on ? <KeepShared uid={user.uid} /> : <KeepCleared uid={user.uid} />}
          </Suspense>
        </Quiet>
      )}
      {children}
    </>
  );
}
