import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { readLocal } from '@odyssey/persistence';
import { Dialog, Icon, ProvenanceMark, Select, Tooltip } from '@odyssey/ui';
import { STUDIOS, STUDIO_BY_ID, type Studio } from '../studios/registry.js';
import { decodeBank } from '../studios/dsa/bank/bankStore.js';
import { BANK_CHANGE_EVENT, BANK_KEYS } from './bankKeys.js';
import { ACCOUNTS_ON } from '../account/config.js';
import { notSaving } from '../account/savingWords.js';
import { useSession } from '../account/session.js';
import { useSyncStatus } from '../account/sync/status.js';
import type { Route } from './route.js';
import { useAdmin } from '../admin/adminApi.js';
import { StreakFire } from '../streak/StreakFire.js';
import { Logo } from './Logo.js';
import { StudioIcon } from './StudioIcon.js';
import { useDueCount } from '../practice/useDueCount.js';
import { applyTheme, resolveTheme, useThemeChoice, type ThemeChoice } from './theme.js';
import './Shell.css';

/** Dispatched on `window` to open the "How we know" dialog from outside the shell. */
export const OPEN_KEY_EVENT = 'odyssey:open-key';

const PROVENANCE_KEY = [
  { p: 'real' as const, title: 'From the engine', body: 'The engine did this, and Odyssey recorded which engine and when.' },
  { p: 'derived' as const, title: 'Worked out from the engine', body: 'Odyssey reasoned this from what the engine reported, and it reconciles with a node in the engine’s own plan.' },
  { p: 'modelled' as const, title: 'Our model', body: 'Odyssey’s own construction, shown with the reason a model stands in here.' },
  { p: 'curated' as const, title: 'Written by a person', body: 'A human wrote it. The source is named, and so is the reviewer — or the fact that there is not one yet.' },
  { p: 'refused' as const, title: 'Not shown: the engine skipped this step', body: 'The engine did not take this step, so there is nothing to show. Odyssey marks the gap instead of filling it.' },
];

export const SIDEBAR_KEY = 'odyssey:ui:sidebar';

/** The practice lists, in the order the sidebar shows them. Each is a real route. */
const BANKS: ReadonlyArray<{ id: string; studio: string; title: string; bankKey: keyof typeof BANK_KEYS }> = [
  { id: 'bank-dsa', studio: 'dsa', title: 'DSA problems', bankKey: 'dsa' },
  { id: 'bank-sql', studio: 'sql', title: 'SQL problems', bankKey: 'sql' },
  { id: 'bank-sd', studio: 'system-design', title: 'System Design problems', bankKey: 'sd' },
  { id: 'bank-lld', studio: 'lld', title: 'LLD problems', bankKey: 'lld' },
];

type Place =
  | { kind: 'index' }
  | { kind: 'progress' }
  | { kind: 'revision' }
  | { kind: 'timed' }
  | { kind: 'projects' }
  | { kind: 'settings' }
  | { kind: 'credits' }
  | { kind: 'terms' }
  | { kind: 'account' }
  | { kind: 'profile' }
  | { kind: 'admin' }
  | { kind: 'lesson'; studio: Studio }
  | { kind: 'sheet' }
  | { kind: 'bank'; studio: Studio; problem: boolean; fromSheet: boolean }
  | { kind: 'interview'; prompt: boolean };

function placeOf(route: Route): Place {
  if (route.view === 'index') return { kind: 'index' };
  if (route.studioId === 'progress') return { kind: 'progress' };
  if (route.studioId === 'revision') return { kind: 'revision' };
  if (route.studioId === 'timed') return { kind: 'timed' };
  if (route.studioId === 'projects') return { kind: 'projects' };
  if (route.studioId === 'settings') return { kind: 'settings' };
  if (route.studioId === 'credits') return { kind: 'credits' };
  if (route.studioId === 'terms') return { kind: 'terms' };
  if (ACCOUNTS_ON && route.studioId === 'account') return { kind: 'account' };
  if (ACCOUNTS_ON && route.studioId === 'profile') return { kind: 'profile' };
  if (ACCOUNTS_ON && route.studioId === 'admin') return { kind: 'admin' };
  const studio = STUDIO_BY_ID.get(route.studioId);
  if (studio === undefined || studio.status !== 'available') return { kind: 'index' };
  const l = route.lessonId;
  if (studio.id === 'dsa' && l === 'sheet') return { kind: 'sheet' };
  if (studio.id === 'system-design' && (l === 'interview' || (l?.startsWith('interview-') ?? false)))
    return { kind: 'interview', prompt: l !== 'interview' };
  if (l === 'bank' || (l?.startsWith('problem-') ?? false)) return { kind: 'bank', studio, problem: l !== 'bank', fromSheet: false };
  return { kind: 'lesson', studio };
}

interface Crumb {
  readonly label: string;
  readonly to?: Route;
  readonly studioDot?: boolean;
}

function crumbsOf(place: Place): ReadonlyArray<Crumb> {
  const home: Crumb = { label: 'Odyssey', to: { view: 'index' } };
  const studioCrumb = (s: Studio, current: boolean): Crumb => ({
    label: s.title,
    studioDot: true,
    ...(current ? {} : { to: { view: 'studio', studioId: s.id, lessonId: null } as const }),
  });
  switch (place.kind) {
    case 'index':
      return [{ label: 'Home' }];
    case 'progress':
      return [home, { label: 'Progress' }];
    case 'revision':
      return [home, { label: 'Revision' }];
    case 'timed':
      return [home, { label: 'Timed practice' }];
    case 'projects':
      return [home, { label: 'Project Lab' }];
    case 'settings':
      return [home, { label: 'Settings' }];
    case 'credits':
      return [home, { label: 'Credits' }];
    case 'terms':
      return [home, { label: 'Terms and privacy' }];
    case 'account':
      return [home, { label: 'Account' }];
    case 'profile':
      return [home, { label: 'Profile' }];
    case 'admin':
      return [home, { label: 'Admin' }];
    case 'lesson':
      return [home, studioCrumb(place.studio, true)];
    case 'sheet': {
      const dsa = STUDIO_BY_ID.get('dsa');
      return dsa === undefined ? [home, { label: 'Odyssey Sheet' }] : [home, studioCrumb(dsa, false), { label: 'Odyssey Sheet' }];
    }
    case 'interview': {
      const sd = STUDIO_BY_ID.get('system-design');
      const trail: Crumb[] = [home];
      if (sd !== undefined) trail.push(studioCrumb(sd, false));
      if (!place.prompt) return [...trail, { label: 'Interview prompts' }];
      return [...trail, { label: 'Interview prompts', to: { view: 'studio', studioId: 'system-design', lessonId: 'interview' } }, { label: 'Prompt' }];
    }
    case 'bank': {
      const trail: Crumb[] = [home, studioCrumb(place.studio, false)];
      if (!place.problem) return [...trail, { label: 'Problem bank' }];
      return [...trail, { label: 'Problem bank', to: { view: 'studio', studioId: place.studio.id, lessonId: 'bank' } }, { label: 'Problem' }];
    }
  }
}

/** The learner's own ticks across every list, read from storage. Never a fake bar. */
type Tally = { kind: 'ok'; done: number } | { kind: 'error'; bank: (typeof BANKS)[number] };

function readTally(): Tally {
  let done = 0;
  for (const b of BANKS) {
    const d = readLocal(BANK_KEYS[b.bankKey], decodeBank);
    if (d.kind === 'malformed') return { kind: 'error', bank: b };
    if (d.kind === 'ok') done += d.value.done.length;
  }
  return { kind: 'ok', done };
}

function readCollapsed(): boolean {
  try {
    const v = localStorage.getItem(SIDEBAR_KEY);
    if (v === 'collapsed') return true;
    if (v === 'expanded') return false;
  } catch {
    /* Storage refused: fall back to the width default. */
  }
  return typeof innerWidth === 'number' && innerWidth < 1280;
}

/** How far the home page moves before the floating chrome takes its bar (CSS pixels of scroll, not a size). */
const SCROLLED_AFTER = 8;
const MOBILE = '(max-width: 767px)';

/**
 * The global frame: a grouped sidebar, a thin header with the breadcrumb trail, and the
 * workspace. One interface for every studio. The only thing a studio changes is `--c-accent`,
 * set on the root element here.
 *
 * The sidebar is ordered by whose it is: the learner's own places (Home, Progress, Revision),
 * then the studios, then the other ways to practise, with settings, credits, the provenance key
 * and the theme at the foot. The home page has no header on a wide screen: it has no trail to show.
 *
 * ≥1280 the sidebar is expanded by default; 768–1279 it is collapsed to icons; below 768 it is
 * a drawer behind a menu button. The learner's collapse choice is kept in `odyssey:ui:sidebar`.
 *
 * A problem page takes the whole window at every width: the sidebar is the same drawer there,
 * opened from the menu button in the header (owner, 2026-12-13).
 */
export function Shell({
  studio,
  route,
  onNavigate,
  children,
}: {
  studio: Studio | null;
  route: Route;
  onNavigate: (next: Route) => void;
  children: ReactNode;
}) {
  // Lazy initialiser, NOT an effect. Reading the stored choice in an effect left a window in
  // which the first render's default ('system') was written back over the learner's saved
  // preference before the read landed — a real clobber, found by the reload test.
  const [choice, setChoice] = useThemeChoice();
  const [keyOpen, setKeyOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(readCollapsed);
  const [mobile, setMobile] = useState<boolean>(() => typeof matchMedia === 'function' && matchMedia(MOBILE).matches);
  const [drawer, setDrawer] = useState(false);
  const place = placeOf(route);
  const onProblem = (place.kind === 'bank' && place.problem) || (place.kind === 'interview' && place.prompt);
  // Home is a landing page: it takes the whole window under a slim bar, and the sidebar is the drawer.
  // The launch page. Somebody signed in has a home page like any other page instead.
  const session = useSession();
  const visitor = session.kind !== 'in';
  const admin = useAdmin(session.kind === 'in' ? session.user : null) === 'yes';
  const onHome = place.kind === 'index' && (!ACCOUNTS_ON || visitor);
  const overlay = mobile || onProblem || onHome;
  const due = useDueCount();
  const [banksOpen, setBanksOpen] = useState<boolean>(place.kind === 'bank');
  const [tally, setTally] = useState<Tally>(readTally);
  const navRef = useRef<HTMLElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  /** Home only: the page has moved under the floating name and menu, so they take a bar of their own. */
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    applyTheme(choice);
    if (choice !== 'system' || typeof matchMedia !== 'function') return;
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [choice]);

  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const mq = matchMedia(MOBILE);
    const onChange = () => {
      setMobile(mq.matches);
      if (!mq.matches) setDrawer(false);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Re-count on every write in this tab and on writes from another tab.
  useEffect(() => {
    const recount = () => setTally(readTally());
    addEventListener(BANK_CHANGE_EVENT, recount);
    addEventListener('storage', recount);
    return () => {
      removeEventListener(BANK_CHANGE_EVENT, recount);
      removeEventListener('storage', recount);
    };
  }, []);
  useEffect(() => setTally(readTally()), [route]);
  // Browser Back with the drawer open must not leave it open over the next page.
  useEffect(() => setDrawer(false), [route]);

  // A scroll does not bubble, so it is caught on its way down to the home page's own scroller.
  useEffect(() => {
    setScrolled(false);
    const root = shellRef.current;
    if (!onHome || root === null) return;
    const onScroll = (e: Event) => {
      const t = e.target;
      if (t instanceof HTMLElement && t.classList.contains('index')) setScrolled(t.scrollTop > SCROLLED_AFTER);
    };
    root.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => root.removeEventListener('scroll', onScroll, { capture: true });
  }, [onHome]);

  // At a short window the current entry can sit below the sidebar's scroll edge: bring it into view.
  useEffect(() => {
    const current = navRef.current?.querySelector<HTMLElement>('.rail__scroll [aria-current="page"]');
    const scroller = current?.closest<HTMLElement>('.rail__scroll');
    if (!current || !scroller) return;
    const item = current.getBoundingClientRect();
    const box = scroller.getBoundingClientRect();
    if (item.bottom > box.bottom) scroller.scrollTop += item.bottom - box.bottom;
    else if (item.top < box.top) scroller.scrollTop -= box.top - item.top;
  }, [route, banksOpen, collapsed, drawer]);

  const closeDrawer = useCallback((restoreFocus: boolean) => {
    setDrawer(false);
    if (restoreFocus) queueMicrotask(() => menuRef.current?.focus());
  }, []);

  // The drawer: focus moves in, Tab is trapped, Escape closes and returns focus to the button.
  useEffect(() => {
    if (!drawer || !overlay) return;
    const nav = navRef.current;
    const focusables = () =>
      nav === null ? [] : [...nav.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], select, [tabindex]:not([tabindex="-1"])')];
    focusables()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeDrawer(true);
        return;
      }
      if (e.key !== 'Tab') return;
      const list = focusables();
      const first = list[0];
      const last = list[list.length - 1];
      if (first === undefined || last === undefined) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawer, overlay, closeDrawer]);

  const go = (next: Route) => {
    if (overlay) setDrawer(false);
    onNavigate(next);
  };
  const toggleCollapsed = () => {
    setCollapsed((c) => {
      const next = !c;
      try {
        localStorage.setItem(SIDEBAR_KEY, next ? 'collapsed' : 'expanded');
      } catch {
        /* Storage refused. The choice holds for this visit. */
      }
      return next;
    });
  };

  const isCurrent = (match: boolean) => (match ? ('page' as const) : undefined);
  const crumbs = crumbsOf(place);
  // One control, in one of two places: the header where the sidebar is a drawer (a phone, and
  // every problem page), the foot of the sidebar where the sidebar is always on screen.
  // The landing page's footer has its own "How we know": it asks for the same dialog.
  useEffect(() => {
    const open = () => setKeyOpen(true);
    window.addEventListener(OPEN_KEY_EVENT, open);
    return () => window.removeEventListener(OPEN_KEY_EVENT, open);
  }, []);
  const dark = resolveTheme(choice) === 'dark';
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

  const keyButton = (
    <button className="shell__key" type="button" onClick={() => setKeyOpen(true)} title="How Odyssey marks what it knows">
      <span className="shell__key-mark">
        <ProvenanceMark provenance="real" />
      </span>
      <span className="shell__key-word">How we know</span>
    </button>
  );

  return (
    <div
      className="shell"
      ref={shellRef}
      // Outside a studio the accent is the one action colour, which is also SQL's (the palette decision of 2026-12-14).
      data-studio={studio?.accent ?? 'sql'}
      data-rail={collapsed && !overlay ? 'collapsed' : 'expanded'}
      data-drawer={overlay ? (drawer ? 'open' : 'closed') : undefined}
      data-landing={onHome ? 'true' : undefined}
      data-scrolled={onHome && scrolled ? 'true' : undefined}
    >
      {/* The router reads the hash, so following `#workspace` would navigate. Move focus instead. */}
      <a
        className="shell__skip"
        href="#workspace"
        onClick={(e) => {
          e.preventDefault();
          // A problem page puts Run and Submit in the header's row, before the workspace in Tab
          // order: skipping past them would leave no way forward to them, so land on that row.
          (document.querySelector<HTMLElement>('#shell-bar-slot .plyt__bar') ?? document.getElementById('workspace'))?.focus();
        }}
      >
        Skip to the workspace
      </a>

      {overlay && drawer && <button className="shell__scrim" type="button" tabIndex={-1} aria-label="Close the menu" onClick={() => closeDrawer(true)} />}

      <nav className="rail" id="app-sidebar" aria-label="Odyssey" ref={navRef}>
        <div className="rail__top">
          <button className="rail__brand" type="button" onClick={() => go({ view: 'index' })}>
            <Logo className="rail__brand-mark" size={28} />
            <span className="rail__brand-name">Odyssey</span>
          </button>
          {overlay ? (
            <button className="rail__toggle" type="button" onClick={() => closeDrawer(true)} aria-label="Close the menu">
              <Icon name="close" />
            </button>
          ) : (
            <button
              className="rail__toggle"
              type="button"
              onClick={toggleCollapsed}
              aria-expanded={!collapsed}
              aria-controls="app-sidebar"
              aria-label={collapsed ? 'Expand the sidebar' : 'Collapse the sidebar'}
            >
              <Icon name="sidebar" size={18} />
            </button>
          )}
        </div>

        <div className="rail__scroll">
          {/* The learner's own three places first. Not `.rail__list`: that name is the studio
              list's, and the Practice list's, which tests count. Neither this group nor the foot
              declares `data-studio`, so their active mark is the action green, never a studio's. */}
          <ul className="rail__group">
            <li>
              <RailItem label="Home" tip="Home" icon={<Icon name="home" size={18} />} current={place.kind === 'index'} onClick={() => go({ view: 'index' })} />
            </li>
            {admin && (
              <li>
                <RailItem
                  label="Admin"
                  tip="Everybody who has an account"
                  icon={<Icon name="checklist" size={18} />}
                  current={place.kind === 'admin'}
                  onClick={() => go({ view: 'studio', studioId: 'admin', lessonId: null })}
                />
              </li>
            )}
            {ACCOUNTS_ON && !visitor && (
              <li>
                <RailItem
                  label="Profile"
                  tip="Your profile: your streak, your year and your details"
                  icon={<Icon name="user" size={18} />}
                  current={place.kind === 'profile'}
                  onClick={() => go({ view: 'studio', studioId: 'profile', lessonId: null })}
                />
              </li>
            )}
            <li>
              <RailItem
                label="Progress"
                tip="Where you are, across every studio"
                icon={<Icon name="chart" size={18} />}
                current={place.kind === 'progress'}
                onClick={() => go({ view: 'studio', studioId: 'progress', lessonId: null })}
              >
                <TallyCount tally={tally} />
              </RailItem>
            </li>
            <li>
              <RailItem
                label="Revision"
                tip="Problems due for revision, on a plain schedule"
                icon={<Icon name="reset" size={18} />}
                current={place.kind === 'revision'}
                onClick={() => go({ view: 'studio', studioId: 'revision', lessonId: null })}
              >
                {due > 0 && (
                  <span className="rail__due">{due} due</span>
                )}
              </RailItem>
            </li>
          </ul>

          <p className="rail__section">Studios</p>
          <ul className="rail__list">
            {STUDIOS.map((s) => {
              const planned = s.status === 'planned';
              return (
                <li key={s.id} data-studio={s.accent}>
                  <RailItem
                    label={s.title}
                    tip={planned ? `${s.title}: not built yet` : s.title}
                    icon={<StudioIcon studio={s.accent} />}
                    // The studio button also leads to its bank. With the bank list folded away it
                    // is the one marker of where the learner is.
                    current={(place.kind === 'lesson' || (place.kind === 'bank' && !banksOpen)) && place.studio.id === s.id}
                    disabled={planned}
                    onClick={() => go({ view: 'studio', studioId: s.id, lessonId: null })}
                  >
                    {planned && <span className="rail__soon">Soon</span>}
                  </RailItem>
                </li>
              );
            })}
          </ul>

          <p className="rail__section">Practice</p>
          <ul className="rail__list rail__list--plain">
            <li>
              <RailItem
                label="Odyssey Sheet"
                tip="Odyssey Sheet"
                icon={<Icon name="checklist" size={18} />}
                current={place.kind === 'sheet'}
                onClick={() => go({ view: 'studio', studioId: 'dsa', lessonId: 'sheet' })}
              />
            </li>
            <li>
              <Tooltip label="Problem banks">
                <button
                  className="rail__item rail__item--group"
                  type="button"
                  data-active={place.kind === 'bank' || undefined}
                  aria-expanded={banksOpen}
                  aria-controls="rail-banks"
                  onClick={() => {
                    if (collapsed && !overlay) {
                      // Collapsed, a disclosure has nowhere to open: expand the sidebar to show it.
                      toggleCollapsed();
                      setBanksOpen(true);
                    } else setBanksOpen((o) => !o);
                  }}
                >
                  <span className="rail__icon">
                    <Icon name="book" size={18} />
                  </span>
                  <span className="rail__name">Problem banks</span>
                  <span className="rail__chev" aria-hidden="true">
                    <Icon name="chevron" size={16} />
                  </span>
                </button>
              </Tooltip>
              {banksOpen && (
                <ul className="rail__sub" id="rail-banks">
                  {BANKS.map((b) => (
                    <li key={b.id}>
                      <button
                        className="rail__item rail__item--sub"
                        type="button"
                        aria-current={isCurrent(place.kind === 'bank' && place.studio.id === b.studio)}
                        onClick={() => go({ view: 'studio', studioId: b.studio, lessonId: 'bank' })}
                      >
                        <span className="rail__name">{b.title}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
            <li>
              <RailItem
                label="Interview prompts"
                tip="Interview prompts"
                icon={<Icon name="note" size={18} />}
                current={place.kind === 'interview'}
                onClick={() => go({ view: 'studio', studioId: 'system-design', lessonId: 'interview' })}
              />
            </li>
            <li>
              {/* Not a studio, so it declares no `data-studio` and claims no studio accent. */}
              <RailItem
                label="Project Lab"
                tip="Project Lab: build something end to end"
                icon={<Icon name="flask" size={18} />}
                current={place.kind === 'projects'}
                onClick={() => go({ view: 'studio', studioId: 'projects', lessonId: null })}
              />
            </li>
          </ul>
        </div>

        <div className="rail__foot">
          <TallyFault tally={tally} onOpenBank={(b) => go({ view: 'studio', studioId: b.studio, lessonId: 'bank' })} />
          {ACCOUNTS_ON && <AccountItem current={place.kind === 'account'} onClick={() => go({ view: 'studio', studioId: 'account', lessonId: null })} />}
          {/* Settings: theme and the learner's own copy of their work (mandate §14). Credits: every
              source and runtime, in one page (owner, 2026-12-11). Both sit at the foot: present,
              never competing with a studio. */}
          <RailItem
            label="Settings"
            tip="Settings: theme, and your copy of your work"
            icon={<Icon name="settings" size={18} />}
            current={place.kind === 'settings'}
            onClick={() => go({ view: 'studio', studioId: 'settings', lessonId: null })}
          />
          <RailItem
            label="Credits"
            tip="Credits: the sources Odyssey read, and the software that runs your code"
            icon={<Icon name="book" size={18} />}
            current={place.kind === 'credits'}
            onClick={() => go({ view: 'studio', studioId: 'credits', lessonId: null })}
          />
          {(!overlay || onHome) && keyButton}
          <Select
            label="Theme"
            value={choice}
            hideLabel
            leading={<Icon name="contrast" size={18} />}
            onChange={(v: ThemeChoice) => setChoice(v)}
            options={[
              // The icon rail has room for one short word.
              { value: 'system', label: collapsed && !overlay ? 'Auto' : `System (${resolveTheme('system')})` },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
          />
        </div>
      </nav>

      <div className="shell__col">
        <header
          className="shell__bar"
          // Progress is laid out on the centred column, so its trail starts on that column's edge.
          data-column={!overlay && place.kind === 'progress' ? 'true' : undefined}
        >
          {/* A studio page's top-level heading. The studio index renders its own visible <h1>; a
              studio page's visible hierarchy starts at an <h2>, so without this it had none. Hidden
              because the studio name is already in the breadcrumb. First in the header, so that the
              problem title in the header row follows it in order. G-F / AC-MVP-23. */}
          {studio !== null && <h1 className="u-visually-hidden">{studio.title} studio</h1>}
          {onHome ? (
            <>
              <a className="shell__brand" href="#/" aria-current="page">
                <Logo size={32} />
                <span className="shell__brand-name">Odyssey</span>
              </a>
              {/* Nothing fills the slot on home; it is kept so the header has one shape on every page. */}
              <div id="shell-bar-slot" className="shell__slot" />
              {ACCOUNTS_ON ? (
                <>
                  <a className="shell__signin" href="#/account">
                    Sign in
                  </a>
                  <a className="shell__pill" href="#/account/register">
                    Create account
                  </a>
                </>
              ) : (
                <a className="shell__pill" href="#/dsa/bank">
                  Problems
                  <Icon name="chevron" size={16} />
                </a>
              )}
              <button
              ref={menuRef}
              className="shell__menu"
              type="button"
              aria-label="Open the menu"
              aria-expanded={drawer}
              aria-controls="app-sidebar"
              onClick={() => setDrawer(true)}
            >
              <Icon name="menu" />
            </button>
            </>
          ) : (
            <>
              {overlay && (
                <button
              ref={menuRef}
              className="shell__menu"
              type="button"
              aria-label="Open the menu"
              aria-expanded={drawer}
              aria-controls="app-sidebar"
              onClick={() => setDrawer(true)}
            >
              <Icon name="menu" />
            </button>
              )}
              <Breadcrumbs crumbs={crumbs} compact={mobile} onGo={go} />
              {/* A problem page renders its problem row here (a portal), so the breadcrumb and the
                  problem row are one header, not two. While it is filled the breadcrumb is hidden and
                  the key shrinks to its mark; the problem row's back link carries the way out. */}
              <div id="shell-bar-slot" className="shell__slot" />
              <StreakFire />
              {overlay && keyButton}
            </>
          )}
        </header>

        <main className="shell__main" id="workspace" tabIndex={-1}>
          {children}
        </main>
      </div>

      <Dialog open={keyOpen} title="How Odyssey marks what it knows" onClose={() => setKeyOpen(false)}>
        <p className="u-measure">
          Every value Odyssey shows carries three independent marks: a shape, a word, and a
          colour. The shape and the word are the ones that matter — colour alone never carries
          meaning here.
        </p>
        <ul className="key__list">
          {PROVENANCE_KEY.map((k) => (
            <li className="key__item" key={k.p} data-provenance={k.p}>
              <span className="key__mark">
                <ProvenanceMark provenance={k.p} size={14} />
              </span>
              <span className="key__title">{k.title}</span>
              <span className="key__body u-measure">{k.body}</span>
            </li>
          ))}
        </ul>
      </Dialog>
    </div>
  );
}

/** One sidebar entry: an icon, its name, and an optional fact at the end of the row. */
function RailItem({
  label,
  tip,
  icon,
  current,
  disabled = false,
  onClick,
  children,
}: {
  label: string;
  tip: string;
  icon: ReactNode;
  current: boolean;
  disabled?: boolean;
  onClick: () => void;
  children?: ReactNode;
}) {
  return (
    <Tooltip label={tip}>
      <button className="rail__item" type="button" aria-current={current ? 'page' : undefined} disabled={disabled} onClick={onClick}>
        <span className="rail__icon">{icon}</span>
        <span className="rail__name">{label}</span>
        {children}
      </button>
    </Tooltip>
  );
}

/** The way to the account. It says Sign in until somebody is, and exists only where accounts do. */
function AccountItem({ current, onClick }: { current: boolean; onClick: () => void }) {
  const session = useSession();
  const signedOut = session.kind === 'out';
  const stuck = notSaving(useSyncStatus());
  return (
    <RailItem
      label={signedOut ? 'Sign in' : 'Account'}
      tip={signedOut ? 'Sign in to Odyssey' : stuck ? 'Your latest work is not saved to your account yet. Open to see why.' : 'Your account: email, password, sign out'}
      icon={<Icon name="user" size={18} />}
      current={current}
      onClick={onClick}
    >
      {stuck && <span className="rail__tally">Not saved</span>}
    </RailItem>
  );
}

/**
 * How many problems the learner has marked done, at the end of the Progress row. Nothing is drawn
 * at zero: an empty count is not a fact worth a line of the sidebar.
 */
function TallyCount({ tally }: { tally: Tally }) {
  if (tally.kind !== 'ok' || tally.done === 0) return null;
  const n = tally.done.toLocaleString('en');
  const full = `${n} ${tally.done === 1 ? 'problem' : 'problems'} marked done across the lists`;
  return (
    <span className="rail__tally" title={full}>
      <span aria-hidden="true">{n} done</span>
      <span className="u-visually-hidden">, {full}</span>
    </span>
  );
}

/** A list whose marks cannot be read is said so, with the way to that list. */
function TallyFault({ tally, onOpenBank }: { tally: Tally; onOpenBank: (b: (typeof BANKS)[number]) => void }) {
  if (tally.kind !== 'error') return null;
  return (
    <button type="button" className="rail__item rail__fault" onClick={() => onOpenBank(tally.bank)}>
      <span className="rail__icon" aria-hidden="true">
        !
      </span>
      <span className="rail__name">Your {tally.bank.title} marks could not be read</span>
    </button>
  );
}

function Breadcrumbs({ crumbs, compact, onGo }: { crumbs: ReadonlyArray<Crumb>; compact: boolean; onGo: (r: Route) => void }) {
  const [full, setFull] = useState(false);
  // At 375 the middle of a long trail folds into "…"; pressing it shows the whole trail.
  const fold = compact && !full && crumbs.length > 2;
  const shown: ReadonlyArray<Crumb | 'fold'> = fold ? [crumbs[0] as Crumb, 'fold', crumbs[crumbs.length - 1] as Crumb] : crumbs;
  return (
    <nav className="shell__where" aria-label="Breadcrumb">
      <ol className="crumbs">
        {shown.map((c, i) => (
          <li key={c === 'fold' ? 'fold' : `${String(i)}-${c.label}`} className="crumbs__item">
            {i > 0 && (
              <span className="shell__sep" aria-hidden="true">
                /
              </span>
            )}
            {c === 'fold' ? (
              <button type="button" className="shell__crumb" aria-label="Show the full path" onClick={() => setFull(true)}>
                …
              </button>
            ) : c.to !== undefined ? (
              <button type="button" className="shell__crumb" onClick={() => onGo(c.to as Route)}>
                {c.studioDot === true && <span className="shell__studio-dot" aria-hidden="true" />}
                {c.label}
              </button>
            ) : (
              <span className={c.studioDot === true ? 'shell__studio' : 'shell__here'} aria-current="page">
                {c.studioDot === true && <span className="shell__studio-dot" aria-hidden="true" />}
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
