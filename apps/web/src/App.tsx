import { Button, StateMessage } from '@odyssey/ui';
import { Suspense, lazy, useCallback, useEffect } from 'react';
import { RouteLoading } from './app/RouteLoading.js';
import { Shell } from './app/Shell.js';
import { StudioBoundary } from './app/StudioBoundary.js';
import { StudioIndex } from './app/StudioIndex.js';
import { ACCOUNTS_ON } from './account/config.js';
import { Gate } from './account/Gate.js';
import { useSession } from './account/session.js';
import { useRoute } from './app/route.js';
import { entryRoute, rememberVisit } from './app/studioEntry.js';
import { STUDIO_BY_ID } from './studios/registry.js';

/**
 * Studios are code-split, one chunk each.
 *
 * Not a micro-optimisation. A learner opens one studio; eagerly bundling all of them puts every
 * curriculum and every workspace into the entry chunk, and `ADR-0010`'s budget is what notices.
 * Measured on 2026-12-06: two eagerly-imported studios put initial JS at **120.3 KiB gzip**
 * against a 180 KiB budget, so the fourth studio would have broken it. Split, the entry chunk
 * carries the shell and the registry and nothing a learner has not asked for.
 *
 * Splitting makes opening a studio a network request, so it needs both of the states below:
 * `Suspense` while it arrives, and `StudioBoundary` for when it does not.
 */
const SqlStudio = lazy(() =>
  import('./studios/sql/SqlStudio.js').then((m) => ({ default: m.SqlStudio })),
);
const DsaStudio = lazy(() =>
  import('./studios/dsa/DsaStudio.js').then((m) => ({ default: m.DsaStudio })),
);
/**
 * The DSA problem bank is its own chunk, separate from the DSA studio: it carries the 1,594-record
 * catalogue (~600 KB of text before compression), which a learner reading lesson 1 never needs.
 */
const DsaBank = lazy(() =>
  import('./studios/dsa/bank/DsaBank.js').then((m) => ({ default: m.DsaBank })),
);
const InterviewBank = lazy(() =>
  import('./studios/interview/InterviewBank.js').then((m) => ({ default: m.InterviewBank })),
);
const LldBank = lazy(() =>
  import('./studios/lld/bank/LldBank.js').then((m) => ({ default: m.LldBank })),
);
const SdBank = lazy(() =>
  import('./studios/sysdesign/bank/SdBank.js').then((m) => ({ default: m.SdBank })),
);
const SqlBank = lazy(() =>
  import('./studios/sql/bank/SqlBank.js').then((m) => ({ default: m.SqlBank })),
);
/** The Programming page opens on this; its lessons are one click away. */
const Compiler = lazy(() => import('./studios/prog/compiler/Compiler.js').then((m) => ({ default: m.Compiler })));
const ProgStudio = lazy(() =>
  import('./studios/prog/ProgStudio.js').then((m) => ({ default: m.ProgStudio })),
);
const GitPage = lazy(() => import('./studios/eng/git/GitPage.js').then((m) => ({ default: m.GitPage })));
const EngStudio = lazy(() =>
  import('./studios/eng/EngStudio.js').then((m) => ({ default: m.EngStudio })),
);
const SysStudio = lazy(() =>
  import('./studios/sysdesign/SysStudio.js').then((m) => ({ default: m.SysStudio })),
);
const LldStudio = lazy(() =>
  import('./studios/lld/LldStudio.js').then((m) => ({ default: m.LldStudio })),
);
const ProjectStudio = lazy(() =>
  import('./studios/projects/ProjectStudio.js').then((m) => ({ default: m.ProjectStudio })),
);
/**
 * Split like a studio, and for a sharper reason: the dashboard reports progress across all six
 * curricula, so it imports all six. Measured on 2026-12-06, importing it eagerly took initial
 * JS from 73.7 KiB to **125.8 KiB** — every learner downloading every lesson's text to read the
 * front page. Lazy, that content lands in the dashboard's own chunk.
 */
/** Settings: app-wide choices (theme, the learner's own copy of their work). One small chunk. */
const Settings = lazy(() =>
  import('./app/Settings.js').then((m) => ({ default: m.Settings })),
);

/**
 * Credits: every source Odyssey read and every runtime that runs on the learner's device, in one
 * page (owner, 2026-12-11 — the lists must not repeat a source's name on every row). Its own small
 * chunk: a learner who never opens it downloads none of it.
 */
const Credits = lazy(() =>
  import('./app/Credits.js').then((m) => ({ default: m.Credits })),
);

/** What using the site allows, and what it keeps. Open to visitors, as the credits are. */
const Terms = lazy(() => import('./app/Terms.js').then((m) => ({ default: m.Terms })));

/** Accounts: reachable only in a build that has Firebase settings. The SDK is a further chunk. */
const ProfilePage = lazy(() => import('./profile/ProfilePage.js').then((m) => ({ default: m.ProfilePage })));
/** The admin page needs something to ask: the server that keeps saved work, or the local admin server (`npm run dev`). A build with neither leaves it out. */
const AdminPage = import.meta.env.DEV || (import.meta.env.VITE_API_BASE ?? '') !== '' ? lazy(() => import('./admin/AdminPage.js').then((m) => ({ default: m.AdminPage }))) : null;
const HomeDash = lazy(() => import('./app/HomeDash.js').then((m) => ({ default: m.HomeDash })));
const AccountPage = lazy(() => import('./account/AccountPage.js').then((m) => ({ default: m.AccountPage })));

const Dashboard = lazy(() =>
  import('./app/Dashboard.js').then((m) => ({ default: m.Dashboard })),
);

/** Practice pages (revision, timed practice, the attempt record): one small chunk. */
const RevisionPage = lazy(() => import('./practice/RevisionPage.js').then((m) => ({ default: m.RevisionPage })));
const PracticeRecord = lazy(() => import('./practice/PracticeRecord.js').then((m) => ({ default: m.PracticeRecord })));
const TimedPractice = lazy(() => import('./practice/TimedPractice.js').then((m) => ({ default: m.TimedPractice })));

/** With accounts, everything but the front page is for somebody signed in (owner, 2026-12-16). */
export function App() {
  return ACCOUNTS_ON ? (
    <Gate>
      <Site />
    </Gate>
  ) : (
    <Site />
  );
}

function Site() {
  // The launch page is for visitors; somebody signed in has a home page of their own.
  const visitor = useSession().kind !== 'in';
  const [route, setRoute] = useRoute();
  const isProjects = route.view === 'studio' && route.studioId === 'projects';
  const isDashboard = route.view === 'studio' && route.studioId === 'progress';
  const isRevision = route.view === 'studio' && route.studioId === 'revision';
  const isSettings = route.view === 'studio' && route.studioId === 'settings';
  const isAccount = ACCOUNTS_ON && route.view === 'studio' && route.studioId === 'account';
  const isAdmin = AdminPage !== null && ACCOUNTS_ON && route.view === 'studio' && route.studioId === 'admin';
  const isProfile = ACCOUNTS_ON && route.view === 'studio' && route.studioId === 'profile';
  const isTerms = route.view === 'studio' && route.studioId === 'terms';
  const isCredits = route.view === 'studio' && route.studioId === 'credits';
  const timed = route.view === 'studio' && route.studioId === 'timed' ? parseTimed(route.lessonId) : null;
  const isTimed = route.view === 'studio' && route.studioId === 'timed';
  const studio = route.view === 'studio' ? (STUDIO_BY_ID.get(route.studioId) ?? null) : null;
  const available = studio !== null && studio.status === 'available';
  const asked = route.view === 'studio' ? route.lessonId : null;
  // Resolved during render, so a studio's first lesson is never mounted on the way to its bank.
  const lessonId = route.view === 'studio' && available ? entryRoute(route.studioId, asked) : asked;

  function open(id: string) {
    const target = STUDIO_BY_ID.get(id);
    if (target === undefined || target.status !== 'available') return;
    setRoute({ view: 'studio', studioId: id, lessonId: null });
  }

  /**
   * Clicking a studio opens its PROBLEM BANK (the learning mandate §14, which replaced §2's "open
   * the workspace directly"): the categorised list, with progress above it and Continue learning
   * at its top. A row then opens the problem workspace with nothing in between.
   *
   * The address is replaced rather than pushed, so Back still leaves the studio instead of
   * bouncing through a redirect.
   */
  useEffect(() => {
    if (route.view !== 'studio' || lessonId === null || lessonId === route.lessonId) return;
    setRoute({ view: 'studio', studioId: route.studioId, lessonId }, { replace: true });
  }, [route, lessonId, setRoute]);

  // Where they are now is where Continue learning points, and where a studio without a bank reopens.
  useEffect(() => {
    if (route.view === 'studio' && route.lessonId !== null && available) rememberVisit(route.studioId, route.lessonId);
  }, [route, available]);

  const toProfile = useCallback(
    (part: string | null) => setRoute({ view: 'studio', studioId: 'profile', lessonId: part }),
    [setRoute],
  );

  const home = () => setRoute({ view: 'index' });
  const goToLesson = (studioId: string) => (id: string) =>
    setRoute({ view: 'studio', studioId, lessonId: id });

  const toProblem = (studioId: string, lesson: string) =>
    setRoute({ view: 'studio', studioId, lessonId: lesson === '' ? null : lesson });
  const toRevision = () => setRoute({ view: 'studio', studioId: 'revision', lessonId: null });

  return (
    <Shell studio={available ? studio : null} route={route} onNavigate={setRoute}>
      {isRevision ? (
        <StudioBoundary key="revision" studioTitle="Revision" onHome={home}>
          <Suspense fallback={<RouteLoading label="Loading your revision list…" />}>
            <RevisionPage onOpen={toProblem} />
          </Suspense>
        </StudioBoundary>
      ) : isTimed ? (
        <StudioBoundary key={`timed-${route.view === 'studio' ? (route.lessonId ?? '') : ''}`} studioTitle="Timed practice" onHome={home}>
          {timed === null ? (
            <StateMessage
              kind="lost"
              heading="That timed practice link does not name a problem."
              next="Open a studio and choose Timed practice on its problem bank."
              action={<Button onClick={home}>Open the studio index</Button>}
            />
          ) : (
            <Suspense fallback={<RouteLoading label="Loading timed practice…" />}>
              <TimedPractice
                studio={timed.studio}
                problemId={timed.id}
                onLeave={() => setRoute({ view: 'studio', studioId: timed.studio, lessonId: null })}
              >
                {timed.studio === 'dsa' ? (
                  <DsaBank route={`problem-${timed.id}`} onNavigate={(id) => toProblem('dsa', id)} />
                ) : timed.studio === 'sql' ? (
                  <SqlBank route={`problem-${timed.id}`} onNavigate={(id) => toProblem('sql', id)} />
                ) : timed.studio === 'lld' ? (
                  <LldBank route={`problem-${timed.id}`} onNavigate={(id) => toProblem('lld', id)} />
                ) : timed.id.startsWith('sd-') ? (
                  <SdBank route={`problem-${timed.id}`} onNavigate={(id) => toProblem('system-design', id)} />
                ) : (
                  <InterviewBank route={`interview-${timed.id}`} onNavigate={(id) => toProblem('system-design', id)} />
                )}
              </TimedPractice>
            </Suspense>
          )}
        </StudioBoundary>
      ) : isSettings ? (
        <StudioBoundary key="settings" studioTitle="Settings" onHome={home}>
          <Suspense fallback={<RouteLoading label="Loading settings…" />}>
            <Settings />
          </Suspense>
        </StudioBoundary>
      ) : isAccount ? (
        <StudioBoundary key="account" studioTitle="Account" onHome={home}>
          <Suspense fallback={<RouteLoading label="Loading your account…" />}>
            <AccountPage />
          </Suspense>
        </StudioBoundary>
      ) : isAdmin && AdminPage !== null ? (
        <StudioBoundary key="admin" studioTitle="Admin" onHome={home}>
          <Suspense fallback={<RouteLoading label="Loading the admin page…" />}>
            <AdminPage person={asked} />
          </Suspense>
        </StudioBoundary>
      ) : isProfile ? (
        <StudioBoundary key="profile" studioTitle="Profile" onHome={home}>
          <Suspense fallback={<RouteLoading label="Loading your profile…" />}>
            <ProfilePage editing={asked === 'edit'} onGo={toProfile} />
          </Suspense>
        </StudioBoundary>
      ) : isTerms ? (
        <StudioBoundary key="terms" studioTitle="Terms and privacy" onHome={home}>
          <Suspense fallback={<RouteLoading label="Loading the terms…" />}>
            <Terms />
          </Suspense>
        </StudioBoundary>
      ) : isCredits ? (
        <StudioBoundary key="credits" studioTitle="Credits" onHome={home}>
          <Suspense fallback={<RouteLoading label="Loading the credits…" />}>
            <Credits anchor={lessonId} />
          </Suspense>
        </StudioBoundary>
      ) : isDashboard ? (
        <StudioBoundary key="progress" studioTitle="Progress" onHome={home}>
          <Suspense fallback={<RouteLoading label="Loading your progress…" />}>
            <div className="app-progress">
              <Dashboard
                onOpenStudio={open}
                onOpenProjects={() =>
                  setRoute({ view: 'studio', studioId: 'projects', lessonId: null })
                }
              >
                <PracticeRecord onRevision={toRevision} />
              </Dashboard>
            </div>
          </Suspense>
        </StudioBoundary>
      ) : isProjects ? (
        <StudioBoundary key="projects" studioTitle="Project Lab" onHome={home}>
          <Suspense fallback={<RouteLoading label="Loading the Project Lab…" />}>
            <ProjectStudio />
          </Suspense>
        </StudioBoundary>
      ) : available && studio !== null ? (
        <StudioBoundary key={studio.id} studioTitle={studio.title} onHome={home}>
          <Suspense fallback={<RouteLoading label={loadingLabel(lessonId)} />}>
            {studio.id === 'dsa' && isBankRoute(lessonId) ? (
              <DsaBank
                route={lessonId ?? 'bank'}
                onNavigate={(id) =>
                  setRoute({ view: 'studio', studioId: 'dsa', lessonId: id === '' ? 'lessons' : id })
                }
              />
            ) : studio.id === 'sql' && isBankRoute(lessonId) ? (
              <SqlBank
                route={lessonId ?? 'bank'}
                onNavigate={(id) =>
                  setRoute({ view: 'studio', studioId: 'sql', lessonId: id === '' ? 'lessons' : id })
                }
              />
            ) : studio.id === 'system-design' && isInterviewRoute(lessonId) ? (
              <InterviewBank
                route={lessonId ?? 'interview'}
                onNavigate={(id) =>
                  setRoute({ view: 'studio', studioId: 'system-design', lessonId: id === '' ? 'lessons' : id })
                }
              />
            ) : studio.id === 'system-design' && isBankRoute(lessonId) ? (
              <SdBank
                route={lessonId ?? 'bank'}
                onNavigate={(id) =>
                  setRoute({ view: 'studio', studioId: 'system-design', lessonId: id === '' ? 'lessons' : id })
                }
              />
            ) : studio.id === 'lld' && isBankRoute(lessonId) ? (
              <LldBank
                route={lessonId ?? 'bank'}
                onNavigate={(id) =>
                  setRoute({ view: 'studio', studioId: 'lld', lessonId: id === '' ? 'lessons' : id })
                }
              />
            ) : studio.id === 'dsa' ? (
              <DsaStudio lessonId={lessonId} onLessonChange={goToLesson(studio.id)} />
            ) : studio.id === 'programming' && lessonId === 'compiler' ? (
              <Compiler onLessons={() => setRoute({ view: 'studio', studioId: 'programming', lessonId: 'lessons' })} />
            ) : studio.id === 'programming' ? (
              <ProgStudio lessonId={lessonId} onLessonChange={goToLesson(studio.id)} />
            ) : studio.id === 'engineering' && lessonId === 'git' ? (
              <GitPage onLessons={() => setRoute({ view: 'studio', studioId: 'engineering', lessonId: 'lessons' })} />
            ) : studio.id === 'engineering' ? (
              <EngStudio lessonId={lessonId} onLessonChange={goToLesson(studio.id)} />
            ) : studio.id === 'system-design' ? (
              <SysStudio lessonId={lessonId} onLessonChange={goToLesson(studio.id)} />
            ) : studio.id === 'lld' ? (
              <LldStudio lessonId={lessonId} onLessonChange={goToLesson(studio.id)} />
            ) : (
              <SqlStudio lessonId={lessonId} onLessonChange={goToLesson(studio.id)} />
            )}
          </Suspense>
        </StudioBoundary>
      ) : ACCOUNTS_ON && !visitor ? (
        <StudioBoundary key="home" studioTitle="Home" onHome={home}>
          <Suspense fallback={<RouteLoading label="Loading your home page…" />}>
            <HomeDash onNavigate={setRoute} />
          </Suspense>
        </StudioBoundary>
      ) : (
        <StudioIndex visitor={ACCOUNTS_ON} onOpen={open} onNavigate={setRoute} />
      )}
    </Shell>
  );
}

/**
 * Kept here, not imported from either bank, so deciding the route does not download a bank. The
 * DSA and SQL banks use the same two route shapes, each inside its own studio.
 */
function isBankRoute(lessonId: string | null): boolean {
  return lessonId === 'bank' || lessonId === 'sheet' || (lessonId?.startsWith('problem-') ?? false);
}

/** What is arriving, in the learner's words: the list, one problem, or the lessons. */
function loadingLabel(lessonId: string | null): string {
  if (lessonId === 'bank') return 'Loading the problems…';
  if (lessonId === 'sheet') return 'Loading the sheet…';
  if (lessonId === 'compiler') return 'Loading the compiler…';
  if (lessonId === 'git') return 'Loading the Git page…';
  if (lessonId === 'interview') return 'Loading the interview prompts…';
  if (lessonId !== null && (lessonId.startsWith('problem-') || lessonId.startsWith('interview-'))) return 'Loading the problem…';
  return 'Loading the lessons…';
}

/** Kept here for the same reason as isBankRoute: deciding the route must not download the prompts. */
function isInterviewRoute(lessonId: string | null): boolean {
  return lessonId === 'interview' || (lessonId?.startsWith('interview-') ?? false);
}

/**
 * `#/timed/<studio>:<problem id>`. The studio list is spelled out here rather than imported from
 * practice/, so deciding the route downloads nothing.
 */
function parseTimed(lessonId: string | null): { studio: 'dsa' | 'sql' | 'lld' | 'system-design'; id: string } | null {
  const m = /^(dsa|sql|lld|system-design):(.+)$/.exec(lessonId ?? '');
  if (m === null) return null;
  return { studio: m[1] as 'dsa' | 'sql' | 'lld' | 'system-design', id: m[2] ?? '' };
}
