import { Button, Dialog, Icon, ProgressBar, StateMessage } from '@odyssey/ui';
import { RouteLoading } from '../RouteLoading.js';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import type { PracticeStudio } from '../../practice/catalogues.js';
import { localDate, parseRevision, type useBank } from '../../studios/dsa/bank/bankStore.js';
import { ContinueCard, useContinue } from './ContinueCard.js';
import { CompanyTags, DifficultyChip, LangSlots, Popover, ProgressCard, TierGlyph } from './parts.js';
import type { Lang, ListItem, ListSource } from './types.js';
import { readListView, writeListView } from './viewState.js';
import './lists.css';

type Bank = ReturnType<typeof useBank>;
type Status = 'todo' | 'done' | 'starred' | 'due' | 'built';
type TierKey = 1 | 2 | 3 | 0;

const STATUS_LABEL: ReadonlyArray<readonly [Status, string]> = [
  ['todo', 'Not done'],
  ['done', 'Done'],
  ['starred', 'Starred'],
  ['due', 'Due for revision'],
  ['built', 'Has a workspace'],
];
const LANG_LABEL: ReadonlyArray<readonly [Lang, string]> = [
  ['js', 'JavaScript'],
  ['cpp', 'C++'],
  ['java', 'Java'],
];
/** No height animation above this many rows: the cost is not worth it (art direction §1.6). */
/**
 * A DOM id for a section's body. Group keys come from the source's own section titles, which hold
 * spaces and colons ("First release"), and an id with a space can never be referenced by
 * `aria-controls` — axe calls that `aria-valid-attr-value`, and a screen reader simply loses the
 * link. Non-word characters become hyphens, and the raw key is kept distinct by its index.
 */
function bodyId(key: string): string {
  return `body-${key.replace(/[^A-Za-z0-9_-]+/g, '-')}`;
}

const ANIMATE_MAX = 60;

interface Group {
  readonly key: string;
  readonly name: string;
  readonly number: number;
  readonly sections: ReadonlyArray<{ key: string; name: string; items: ListItem[] }>;
  /** Rows that sit directly in the group, with no second level. */
  readonly direct: ListItem[];
  readonly all: ListItem[];
}

function groupItems(items: ReadonlyArray<ListItem>): ReadonlyArray<Group> {
  const groups: { key: string; name: string; number: number; sections: { key: string; name: string; items: ListItem[] }[]; direct: ListItem[]; all: ListItem[] }[] = [];
  const byName = new Map<string, (typeof groups)[number]>();
  for (const item of items) {
    const [g, s] = item.groupPath;
    let group = byName.get(g);
    if (group === undefined) {
      group = { key: `g:${g}`, name: g, number: groups.length + 1, sections: [], direct: [], all: [] };
      groups.push(group);
      byName.set(g, group);
    }
    group.all.push(item);
    if (s === undefined) {
      group.direct.push(item);
      continue;
    }
    let section = group.sections.find((x) => x.name === s);
    if (section === undefined) {
      section = { key: `${group.key}/s:${s}`, name: s, items: [] };
      group.sections.push(section);
    }
    section.items.push(item);
  }
  return groups;
}

/** The tier breakdown of one group, for its header: only tiers the group really has. */
function tierTally(items: ReadonlyArray<ListItem>, isDone: (i: ListItem) => boolean) {
  const t: Array<{ tier: 1 | 2 | 3; done: number; total: number }> = [];
  for (const tier of [1, 2, 3] as const) {
    const rows = items.filter((i) => i.kindLabel === undefined && i.difficulty.tier === tier);
    if (rows.length > 0) t.push({ tier, done: rows.filter(isDone).length, total: rows.length });
  }
  return t;
}

/**
 * One categorised list: header + progress card, toolbar, and two-level accordion. Every bank
 * renders through this; none owns list UI of its own.
 */
export function ListPage({
  source,
  bank,
  onOpen,
  actions,
  before,
  studio,
}: {
  source: ListSource;
  bank: Bank;
  /**
   * The studio this bank belongs to. Given, the bank shows the Continue learning card and opens
   * the accordion at the learner's own topic (mandate §14). Omitted for a list that is not a
   * studio's practice catalogue (the Odyssey Sheet).
   */
  studio?: PracticeStudio;
  /** Open a row's Odyssey page (a lessonId inside the bank's studio). */
  onOpen: (route: string) => void;
  /** Header actions: resume, and the ways to the neighbouring screens. */
  actions?: ReactNode;
  /** Content between the header and the toolbar (SQL's curriculum map). */
  before?: ReactNode;
}) {
  const today = localDate();
  const doneSet = useMemo(() => new Set(bank.state.done), [bank.state.done]);
  const starSet = useMemo(() => new Set(bank.state.bookmarked), [bank.state.bookmarked]);
  const isDone = (i: ListItem) => i.markIds.some((id) => doneSet.has(id));
  const isStarred = (i: ListItem) => i.markIds.some((id) => starSet.has(id));
  const isDue = (i: ListItem) =>
    i.markIds.some((id) => {
      const r = parseRevision(bank.state.revision[id]);
      return r !== null && r.due <= today;
    });
  const unreadable = bank.loaded.kind === 'malformed';

  // ---- filters
  const [query, setQuery] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setQ(query.trim().toLowerCase()), 120);
    return () => clearTimeout(t);
  }, [query]);
  const [tiers, setTiers] = useState<ReadonlySet<TierKey>>(new Set());
  const [statuses, setStatuses] = useState<ReadonlySet<Status>>(new Set());
  const [topics, setTopics] = useState<ReadonlySet<string>>(new Set());
  const [langs, setLangs] = useState<ReadonlySet<Lang>>(new Set());
  const [facets, setFacets] = useState<ReadonlySet<string>>(new Set());
  /** `${tagKey}\u0000${value}` pairs for the source's extra tag filters. */
  const [tagSel, setTagSel] = useState<ReadonlySet<string>>(new Set());
  const [topicQuery, setTopicQuery] = useState('');
  /** What is typed in the search box of a tag filter that has one, by filter key. */
  const [tagQuery, setTagQuery] = useState<Readonly<Record<string, string>>>({});
  const activeCount = tiers.size + statuses.size + topics.size + langs.size + facets.size + tagSel.size;
  const filtering = q !== '' || activeCount > 0;
  const clearAll = () => {
    setQuery('');
    setQ('');
    setTiers(new Set());
    setStatuses(new Set());
    setTopics(new Set());
    setLangs(new Set());
    setFacets(new Set());
    setTagSel(new Set());
  };
  const toggleIn = <T,>(set: ReadonlySet<T>, v: T, apply: (s: ReadonlySet<T>) => void) => {
    const next = new Set(set);
    if (next.has(v)) next.delete(v);
    else next.add(v);
    apply(next);
  };

  const keep = (i: ListItem): boolean => {
    if (q !== '' && !i.title.toLowerCase().includes(q)) return false;
    if (tiers.size > 0 && !tiers.has((i.kindLabel !== undefined ? 0 : (i.difficulty.tier ?? 0)) as TierKey)) return false;
    if (statuses.size > 0) {
      const hit =
        (statuses.has('todo') && !isDone(i)) ||
        (statuses.has('done') && isDone(i)) ||
        (statuses.has('starred') && isStarred(i)) ||
        (statuses.has('due') && isDue(i)) ||
        (statuses.has('built') && i.workspace === 'built');
      if (!hit) return false;
    }
    if (topics.size > 0 && !i.topics.some((t) => topics.has(t))) return false;
    if (langs.size > 0 && !i.languages.some((l) => langs.has(l))) return false;
    if (facets.size > 0 && (i.facet === undefined || !facets.has(i.facet))) return false;
    for (const f of source.tagFilters ?? []) {
      const wanted = [...tagSel].filter((x) => x.startsWith(`${f.key}\u0000`)).map((x) => x.slice(f.key.length + 1));
      if (wanted.length > 0 && !(i.tags?.[f.key] ?? []).some((v) => wanted.includes(v))) return false;
    }
    return true;
  };
  const matches = filtering ? source.items.filter(keep) : source.items;
  const matchSet = new Set(matches.map((m) => m.id));

  const groups = useMemo(() => groupItems(source.items), [source.items]);
  const allFacets = useMemo(() => [...new Set(source.items.flatMap((i) => (i.facet === undefined ? [] : [i.facet])))], [source.items]);
  const tagValues = useMemo(
    () =>
      (source.tagFilters ?? []).map((f) => ({
        ...f,
        values: f.order ?? [...new Set(source.items.flatMap((i) => i.tags?.[f.key] ?? []))],
      })),
    [source.tagFilters, source.items],
  );
  const allTopics = useMemo(() => {
    const seen = [...new Set(source.items.flatMap((i) => i.topics))];
    const order = source.topicOrder;
    if (order === undefined) return seen;
    const at = (t: string) => (order.indexOf(t) === -1 ? order.length : order.indexOf(t));
    return seen.map((t, i) => ({ t, i })).sort((a, b) => at(a.t) - at(b.t) || a.i - b.i).map((x) => x.t);
  }, [source.items, source.topicOrder]);

  // ---- counts (whole list, never the filtered view)
  const tally = useMemo(() => {
    const t: [{ done: number; total: number }, { done: number; total: number }, { done: number; total: number }] = [
      { done: 0, total: 0 },
      { done: 0, total: 0 },
      { done: 0, total: 0 },
    ];
    let done = 0;
    let built = 0;
    let untiered = 0;
    let ungraded = 0;
    for (const i of source.items) {
      const d = i.markIds.some((id) => doneSet.has(id));
      if (d) done += 1;
      if (i.workspace === 'built') built += 1;
      if (i.kindLabel !== undefined) ungraded += 1;
      else if (i.difficulty.tier === null) untiered += 1;
      else {
        const slot = t[i.difficulty.tier - 1];
        if (slot !== undefined) {
          slot.total += 1;
          if (d) slot.done += 1;
        }
      }
    }
    return { done, built, untiered, ungraded, tiers: t };
  }, [source.items, doneSet]);

  // ---- continue learning (the card, and which topic opens)
  const cont = useContinue(studio, source.items);
  const stepOf = useCallback(
    (i: ListItem) => {
      const g = groups.find((x) => x.key === `g:${i.groupPath[0]}`);
      const head = g !== undefined && source.numbered ? `Step ${String(g.number)}: ${g.name}` : i.groupPath[0];
      return i.groupPath[1] === undefined ? head : `${head} · ${i.groupPath[1]}`;
    },
    [groups, source.numbered],
  );

  // ---- open groups
  const viewKey = source.key + source.title;
  /** The list's own scroll container, and the open set as the scroll saver sees it. */
  const scroller = useRef<HTMLElement | null>(null);
  const openRef = useRef<ReadonlySet<string>>(new Set<string>());
  /** The last scroll offset actually seen, kept because the container reads 0 once it unmounts. */
  const lastScroll = useRef(0);
  /**
   * The learner's current topic: the group holding the Continue card's problem, else the last row
   * they opened in this bank, else (a first visit) the group of the problem the card's "Start
   * learning" opens, else the list's first group. The card and the open group therefore always
   * name the same topic. Everything else starts collapsed (mandate §14).
   */
  const anchor = useMemo(() => {
    const last = bank.state.lastOpened;
    return cont.current ?? (last === null ? undefined : source.items.find((i) => i.markIds.includes(last))) ?? cont.next ?? undefined;
  }, [cont.current, cont.next, bank.state.lastOpened, source.items]);
  const lastGroup = useMemo(() => (anchor === undefined ? groups[0]?.key : `g:${anchor.groupPath[0]}`), [anchor, groups]);
  const currentSection = useMemo(() => {
    if (anchor === undefined || anchor.groupPath[1] === undefined) return undefined;
    return `g:${anchor.groupPath[0]}/s:${anchor.groupPath[1]}`;
  }, [anchor]);
  const [open, setOpenState] = useState<ReadonlySet<string>>(() => {
    const stored = readListView(viewKey);
    if (stored !== null) return new Set(stored.open);
    const first = new Set<string>();
    if (lastGroup !== undefined) {
      first.add(lastGroup);
      const g = groups.find((x) => x.key === lastGroup);
      const s = currentSection !== undefined ? g?.sections.find((x) => x.key === currentSection) : g?.sections[0];
      if (s !== undefined) first.add(s.key);
    }
    return first;
  });
  const setOpen = (next: ReadonlySet<string>) => {
    setOpenState(next);
    writeListView(viewKey, { open: [...next], scroll: lastScroll.current });
  };

  /**
   * Scroll restoration. The list is its own scroll container, so going back to the bank — and a
   * reload after it — puts the learner back on the row they left, not at the top of 1,594.
   * Written on a settled scroll only, so a flick down the page is one write, not two hundred.
   */
  const restored = useRef(false);
  useEffect(() => {
    const el = scroller.current;
    if (el === null || restored.current || source.items.length === 0) return;
    restored.current = true;
    const want = readListView(viewKey)?.scroll ?? 0;
    if (want > 0) {
      // After paint: the accordion's rows must exist before the container can scroll that far.
      lastScroll.current = want;
      requestAnimationFrame(() => {
        if (scroller.current !== null) scroller.current.scrollTop = want;
      });
    }
  }, [viewKey, source.items.length]);
  useEffect(() => {
    const el = scroller.current;
    if (el === null) return;
    let timer: number | undefined;
    const save = () => {
      writeListView(viewKey, { open: [...openRef.current], scroll: lastScroll.current });
    };
    const onScroll = () => {
      // Read eagerly: by the time this list unmounts (the learner opened a problem) its container
      // has already collapsed to scrollTop 0, so the saved place has to be the last one seen.
      lastScroll.current = Math.round(el.scrollTop);
      window.clearTimeout(timer);
      timer = window.setTimeout(save, 200);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    // A tab closed mid-scroll still keeps the place.
    window.addEventListener('pagehide', save);
    return () => {
      window.clearTimeout(timer);
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', save);
      save();
    };
  }, [viewKey]);
  openRef.current = open;
  const [animateKey, setAnimateKey] = useState<string | null>(null);
  // A closing group stays mounted for --d-disclose so it can animate shut; under reduced motion,
  // or for a group too large to animate, it closes at once.
  const [closing, setClosing] = useState<string | null>(null);
  const isOpen = (key: string) => filtering || open.has(key);
  const isMounted = (key: string) => isOpen(key) || closing === key;
  const sizeOf = (key: string) => {
    const g = groups.find((x) => x.key === key);
    if (g !== undefined) return g.all.length;
    for (const x of groups) for (const sec of x.sections) if (sec.key === key) return sec.items.length;
    return 0;
  };
  const toggleGroup = (key: string) => {
    const next = new Set(open);
    if (next.has(key)) {
      next.delete(key);
      const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!still && sizeOf(key) <= ANIMATE_MAX && typeof getComputedStyle === 'function') {
        const ms = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--d-disclose')) || 0;
        if (ms > 0) {
          setClosing(key);
          setAnimateKey(null);
          setTimeout(() => setClosing((c) => (c === key ? null : c)), ms);
        }
      }
    } else {
      next.add(key);
      setClosing((c) => (c === key ? null : c));
      setAnimateKey(key);
    }
    setOpen(next);
  };
  const allKeys = useMemo(() => groups.flatMap((g) => [g.key, ...g.sections.map((s) => s.key)]), [groups]);
  const everythingOpen = allKeys.every((k) => open.has(k));
  const expandAll = () => {
    setAnimateKey(null);
    setOpen(everythingOpen ? new Set() : new Set(allKeys));
  };

  // ---- random
  const randomPool = matches.filter((i) => !isDone(i));
  const openItem = (i: ListItem) => {
    if (i.open.kind === 'odyssey') onOpen(i.open.route);
    else window.open(i.open.url, '_blank', 'noopener,noreferrer');
  };
  const random = () => {
    const pick = randomPool[Math.floor(Math.random() * randomPool.length)];
    if (pick !== undefined) openItem(pick);
  };

  // ---- ticks and stars
  const toggleDone = (i: ListItem) => {
    if (isDone(i)) {
      for (const id of i.markIds) if (doneSet.has(id)) bank.toggleDone(id);
    } else {
      const first = i.markIds[0];
      if (first !== undefined) bank.toggleDone(first);
    }
  };
  const toggleStar = (i: ListItem) => {
    if (isStarred(i)) {
      for (const id of i.markIds) if (starSet.has(id)) bank.toggleBookmark(id);
    } else {
      const first = i.markIds[0];
      if (first !== undefined) bank.toggleBookmark(first);
    }
  };

  // ---- more menu
  const [resetOpen, setResetOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const listIds = useMemo(() => source.items.flatMap((i) => i.markIds), [source.items]);
  const exportMarks = () => {
    const ids = new Set(listIds);
    const pick = <T,>(r: Readonly<Record<string, T>>) => Object.fromEntries(Object.entries(r).filter(([k]) => ids.has(k)));
    const data = {
      list: source.title,
      exportedAt: new Date().toISOString(),
      done: bank.state.done.filter((x) => ids.has(x)),
      starred: bank.state.bookmarked.filter((x) => ids.has(x)),
      revision: pick(bank.state.revision),
      passed: pick(bank.state.passed),
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `odyssey-${source.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-marks.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  // ---- keyboard: "/" focuses search; arrows move between rows
  const searchRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t !== null && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  /**
   * The list's keyboard (art direction §1.8), active when focus is on a row's title or a group
   * header: ↑/↓ move between rows; → opens a group; ← closes it, or from a row goes to its group;
   * Space ticks the row; s stars it; Enter opens it (the button's own behaviour).
   */
  const onListKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const here = document.activeElement as HTMLElement | null;
    if (here === null || !here.hasAttribute('data-row-stop') || e.ctrlKey || e.metaKey || e.altKey) return;
    const stops = [...e.currentTarget.querySelectorAll<HTMLElement>('[data-row-stop]')];
    const at = stops.indexOf(here);
    const group = here.classList.contains('lrow--group');
    const row = here.closest<HTMLElement>('.lrow--item');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      stops[e.key === 'ArrowDown' ? Math.min(stops.length - 1, at + 1) : Math.max(0, at - 1)]?.focus();
    } else if (e.key === 'ArrowRight' && group && here.getAttribute('aria-expanded') === 'false') {
      e.preventDefault();
      here.click();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (group && here.getAttribute('aria-expanded') === 'true') {
        here.click();
        return;
      }
      // To the parent header: a row's section (or step), a section's step.
      const container = row !== null ? (row.closest('.lsection') ?? row.closest('.lgroup')) : here.closest('.lsection')?.parentElement?.closest('.lgroup');
      const header = container?.querySelector<HTMLElement>(':scope > .lgroup__h > .lrow--group');
      if (header !== null && header !== undefined && header !== here) header.focus();
    } else if (row !== null && e.key === ' ') {
      e.preventDefault();
      row.querySelector<HTMLInputElement>('.lbox')?.click();
    } else if (row !== null && (e.key === 's' || e.key === 'S') && !e.shiftKey) {
      e.preventDefault();
      row.querySelector<HTMLButtonElement>('.lstar')?.click();
    }
  };

  const chips: Array<{ key: string; label: string; remove: () => void }> = [
    ...[...tiers].map((t) => ({ key: `t${String(t)}`, label: t === 0 ? 'Difficulty not given' : (source.tierLabels[t - 1] ?? ''), remove: () => toggleIn(tiers, t, setTiers) })),
    ...[...statuses].map((s) => ({ key: s, label: STATUS_LABEL.find(([k]) => k === s)?.[1] ?? s, remove: () => toggleIn(statuses, s, setStatuses) })),
    ...[...topics].map((t) => ({ key: `topic:${t}`, label: t, remove: () => toggleIn(topics, t, setTopics) })),
    ...[...tagSel].map((t) => ({ key: `tag:${t}`, label: t.split('\u0000')[1] ?? t, remove: () => toggleIn(tagSel, t, setTagSel) })),
    ...[...facets].map((f) => ({ key: `facet:${f}`, label: f, remove: () => toggleIn(facets, f, setFacets) })),
    ...[...langs].map((l) => ({ key: `lang:${l}`, label: LANG_LABEL.find(([k]) => k === l)?.[1] ?? l, remove: () => toggleIn(langs, l, setLangs) })),
  ];

  // Rows are memoised and their handlers are stable, so typing in the search (or ticking one
  // row) does not re-render 1,594 others.
  const latest = useRef({ openItem, toggleDone, toggleStar });
  latest.current = { openItem, toggleDone, toggleStar };
  const onRowOpen = useCallback((i: ListItem) => latest.current.openItem(i), []);
  const onRowDone = useCallback((i: ListItem) => latest.current.toggleDone(i), []);
  const onRowStar = useCallback((i: ListItem) => latest.current.toggleStar(i), []);
  const row = (i: ListItem, depth: 1 | 2) => (
    <ProblemRow key={i.id} item={i} depth={depth} done={isDone(i)} starred={isStarred(i)} onOpen={onRowOpen} onToggleDone={onRowDone} onToggleStar={onRowStar} />
  );

  const titleId = `list-title-${source.key.replace(/[^a-z0-9]/gi, '')}`;
  const titleWords = source.title.trim().split(/\s+/);
  const titleLast = titleWords.length > 1 ? (titleWords[titleWords.length - 1] ?? '') : '';
  const titleHead = titleLast === '' ? source.title : titleWords.slice(0, -1).join(' ');
  /** What the empty state is answering: the learner's own search and filter count, as typed. */
  const emptyReading = [q !== '' ? `Search “${query.trim()}”` : null, activeCount > 0 ? `${String(activeCount)} ${activeCount === 1 ? 'filter' : 'filters'} on` : null].filter((x) => x !== null).join(' / ');

  return (
    <section className="lpage" data-bank={studio !== undefined || undefined} aria-labelledby={titleId} ref={scroller}>
      <div className="lpage__inner">
        <header className="lpage__head">
          <div className="lpage__intro">
            {/* The name as a headline: its last word is the one set in the serif. The text, and so
                the heading's accessible name, is the title unchanged. */}
            <h2 id={titleId} className="lpage__title">
              {titleHead}
              {titleLast !== '' && (
                <>
                  {titleHead !== '' && ' '}
                  <em className="lpage__accent">{titleLast}</em>
                </>
              )}
            </h2>
            <div className="lpage__desc u-measure">{source.description}</div>
            {actions !== undefined && <div className="lpage__actions">{actions}</div>}
          </div>
          {studio !== undefined && <ContinueCard state={cont} noun={source.noun} stepOf={stepOf} onOpen={openItem} />}
          <ProgressCard
            source={source}
            overall={{ done: tally.done, total: source.items.length }}
            built={tally.built}
            buildable={source.items.filter((i) => i.workspace !== 'n/a').length}
            tiers={tally.tiers}
            untiered={tally.untiered}
            ungraded={tally.ungraded}
            state={unreadable ? 'error' : 'ok'}
          />
        </header>

        {unreadable && bank.loaded.kind === 'malformed' && (
          <StateMessage kind="fault" heading="Your stored marks could not be read." next="They have been left untouched. Changes you make now are not saved, so nothing is overwritten.">
            <p>{bank.loaded.detail}</p>
          </StateMessage>
        )}
        {bank.saveFailed && (
          <StateMessage kind="blocked" heading="Your last change was not saved." next="This browser refused to store it. Private browsing does this. It lasts until you close the tab.">
            <p>Nothing was lost from what you see now.</p>
          </StateMessage>
        )}

        {before}

        <div className="ltool" role="search">
          <div className="ltool__search">
            <span className="ltool__search-icon">
              <Icon name="search" size={18} />
            </span>
            <label className="u-visually-hidden" htmlFor={`${titleId}-q`}>
              Search titles
            </label>
            <input
              ref={searchRef}
              id={`${titleId}-q`}
              type="search"
              placeholder="Search titles"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') setQ(query.trim().toLowerCase());
              }}
              autoComplete="off"
            />
            {query !== '' && (
              <button
                type="button"
                className="ltool__clear"
                aria-label="Clear the search"
                onClick={() => {
                  setQuery('');
                  setQ('');
                  searchRef.current?.focus();
                }}
              >
                <Icon name="close" size={16} />
              </button>
            )}
          </div>
          <div className="ltool__buttons">
            <Popover label="Filters" icon={<Icon name="filter" size={18} />} badge={activeCount > 0 ? String(activeCount) : undefined} className="ltool__filters">
              <fieldset className="lfilter">
                <legend>Difficulty</legend>
                {([1, 2, 3] as const).map((t) => (
                  <label key={t} className="lcheck">
                    <input type="checkbox" checked={tiers.has(t)} onChange={() => toggleIn(tiers, t, setTiers)} />
                    <TierGlyph tier={t} />
                    {source.tierLabels[t - 1]}
                  </label>
                ))}
                {tally.untiered > 0 && (
                  <label className="lcheck">
                    <input type="checkbox" checked={tiers.has(0)} onChange={() => toggleIn(tiers, 0, setTiers)} />
                    Not given
                  </label>
                )}
              </fieldset>
              <fieldset className="lfilter">
                <legend>Status</legend>
                {STATUS_LABEL.map(([s, label]) => (
                  <label key={s} className="lcheck">
                    <input type="checkbox" checked={statuses.has(s)} onChange={() => toggleIn(statuses, s, setStatuses)} />
                    {label}
                  </label>
                ))}
              </fieldset>
              {source.filters.topic && allTopics.length > 1 && (
                <fieldset className="lfilter">
                  <legend>Topic</legend>
                  <label className="u-visually-hidden" htmlFor={`${titleId}-tq`}>
                    Find a topic
                  </label>
                  <input id={`${titleId}-tq`} className="lfilter__find" type="search" placeholder="Find a topic" value={topicQuery} onChange={(e) => setTopicQuery(e.target.value)} />
                  <div className="lfilter__scroll">
                    {allTopics
                      .filter((t) => t.toLowerCase().includes(topicQuery.trim().toLowerCase()))
                      .map((t) => (
                        <label key={t} className="lcheck">
                          <input type="checkbox" checked={topics.has(t)} onChange={() => toggleIn(topics, t, setTopics)} />
                          {t}
                        </label>
                      ))}
                  </div>
                </fieldset>
              )}
              {tagValues
                .filter((f) => f.values.length > 1)
                .map((f) => {
                  const typed = (tagQuery[f.key] ?? '').trim().toLowerCase();
                  const values = f.values.filter((v) => v.toLowerCase().includes(typed));
                  const checks = values.map((v) => (
                    <label key={v} className="lcheck">
                      <input type="checkbox" checked={tagSel.has(`${f.key}\u0000${v}`)} onChange={() => toggleIn(tagSel, `${f.key}\u0000${v}`, setTagSel)} />
                      {v}
                    </label>
                  ));
                  return (
                    <fieldset key={f.key} className="lfilter">
                      <legend>{f.legend}</legend>
                      {f.find === undefined ? (
                        checks
                      ) : (
                        <>
                          <input className="lfilter__find" type="search" aria-label={f.find} placeholder={f.find} value={tagQuery[f.key] ?? ''} onChange={(e) => setTagQuery({ ...tagQuery, [f.key]: e.target.value })} />
                          <div className="lfilter__scroll">{checks.length > 0 ? checks : <p className="lfilter__none">Nothing on record by that name.</p>}</div>
                        </>
                      )}
                    </fieldset>
                  );
                })}
              {source.facetLegend !== undefined && allFacets.length > 1 && (
                <fieldset className="lfilter">
                  <legend>{source.facetLegend}</legend>
                  {allFacets.map((f) => (
                    <label key={f} className="lcheck">
                      <input type="checkbox" checked={facets.has(f)} onChange={() => toggleIn(facets, f, setFacets)} />
                      {f}
                    </label>
                  ))}
                </fieldset>
              )}
              {source.filters.language && (
                <fieldset className="lfilter">
                  <legend>Language</legend>
                  {LANG_LABEL.map(([l, label]) => {
                    const any = source.items.some((i) => i.languages.includes(l));
                    return (
                      <label key={l} className="lcheck" data-disabled={any ? undefined : 'true'} title={any ? undefined : `${label} is not enabled yet`}>
                        <input type="checkbox" disabled={!any} checked={langs.has(l)} onChange={() => toggleIn(langs, l, setLangs)} />
                        {label}
                        {!any && <span className="lcheck__why">Not enabled yet</span>}
                      </label>
                    );
                  })}
                </fieldset>
              )}
              <div className="lfilter__foot">
                <Button variant="quiet" onClick={clearAll} disabled={!filtering}>
                  Clear all
                </Button>
              </div>
            </Popover>
            {/*
              Timed practice lives here because its only other entry point disappeared: it sat on
              the studio practice bar, and since mandate §14 a studio route redirects to this bank,
              so that bar never renders. One small control, same style as Random and Expand all,
              routed to the same `#/timed/<studio>:<problem>` the bar used. Disabled with a reason
              when the learner has no attempt and no recommendation to time.
            */}
            {studio !== undefined && (
              <span className="ltool__tip" title={cont.timedId === null ? 'Open a problem first: timed practice runs the one you are on' : undefined}>
                <button
                  type="button"
                  className="lbtn"
                  disabled={cont.timedId === null}
                  onClick={() => {
                    if (cont.timedId !== null) location.hash = `#/timed/${studio}:${cont.timedId}`;
                  }}
                >
                  <Icon name="play" size={18} />
                  <span>Timed practice</span>
                </button>
              </span>
            )}
            <span className="ltool__tip" title={randomPool.length === 0 ? 'Every match is done' : undefined}>
              <button type="button" className="lbtn" onClick={random} disabled={randomPool.length === 0}>
                <Icon name="shuffle" size={18} />
                <span>Random</span>
              </button>
            </span>
            <button type="button" className="lbtn ltool__expand" onClick={expandAll} disabled={filtering} title={filtering ? 'Every group with a match is open while filtering' : undefined}>
              <Icon name={everythingOpen ? 'collapse' : 'expand'} size={18} />
              <span>{everythingOpen ? 'Collapse all' : 'Expand all'}</span>
            </button>
            <MoreMenu
              items={[
                { label: everythingOpen ? 'Collapse all' : 'Expand all', run: expandAll, narrowOnly: true, disabled: filtering },
                { label: 'Reset my ticks for this list…', run: () => setResetOpen(true), disabled: tally.done === 0 || unreadable },
                { label: 'Export my marks (JSON)', run: exportMarks },
                ...(source.sourceUrl !== undefined ? [{ label: source.sourceUrl.label, href: source.sourceUrl.url }] : []),
                { label: 'About this list', run: () => setAboutOpen(true) },
              ]}
            />
          </div>
          <p className="ltool__count" aria-live="polite">
            {filtering
              ? `${matches.length.toLocaleString('en')} of ${source.items.length.toLocaleString('en')} ${source.noun} match`
              : `${source.items.length.toLocaleString('en')} ${source.noun}`}
          </p>
        </div>

        {chips.length > 0 && (
          <ul className="lchips" aria-label="Active filters">
            {chips.map((c) => (
              <li key={c.key}>
                <button type="button" className="lchips__chip" onClick={c.remove} aria-label={`Remove the filter ${c.label}`}>
                  {c.label}
                  <Icon name="close" size={14} />
                </button>
              </li>
            ))}
            <li>
              <button type="button" className="lchips__clear" onClick={clearAll}>
                Clear filters
              </button>
            </li>
          </ul>
        )}

        {matches.length === 0 ? (
          <div className="lempty">
            {emptyReading !== '' && <p className="lempty__reading">{emptyReading}</p>}
            <p className="lempty__head">{`No ${source.noun.replace(/s$/, '')} matches these filters.`}</p>
            <p className="lempty__next u-measure">Clear the search or remove a filter to see more.</p>
            <div className="lempty__action">
              <Button onClick={clearAll}>
                Clear filters
              </Button>
            </div>
          </div>
        ) : (
          <div className="lacc" onKeyDown={onListKey}>
            {groups.map((g) => {
              const shownDirect = g.direct.filter((i) => matchSet.has(i.id));
              const shownSections = g.sections.map((s) => ({ ...s, shown: s.items.filter((i) => matchSet.has(i.id)) })).filter((s) => s.shown.length > 0);
              const hits = shownDirect.length + shownSections.reduce((n, s) => n + s.shown.length, 0);
              if (hits === 0) return null;
              const gOpen = isOpen(g.key);
              const gMounted = isMounted(g.key);
              const gDone = g.all.filter(isDone).length;
              return (
                <div key={g.key} className="lgroup" data-open={gOpen || undefined}>
                  <h3 className="lgroup__h">
                    <GroupHeader
                      level={1}
                      id={g.key}
                      title={source.numbered ? `Step ${String(g.number)}: ${g.name}` : g.name}
                      open={gOpen}
                      done={gDone}
                      total={g.all.length}
                      tiers={tierTally(g.all, isDone)}
                      tierLabels={source.tierLabels}
                      matching={filtering ? hits : null}
                      onToggle={() => toggleGroup(g.key)}
                    />
                  </h3>
                  {gMounted && (
                    <div className="lgroup__body" id={bodyId(g.key)} data-animate={closing === g.key ? 'close' : animateKey === g.key && g.all.length <= ANIMATE_MAX ? 'true' : undefined}>
                      <div className="lgroup__inner">
                        {shownDirect.length > 0 && <ul className="lrows">{shownDirect.map((i) => row(i, 1))}</ul>}
                        {shownSections.map((s) => {
                          const sOpen = isOpen(s.key);
                          return (
                            <div key={s.key} className="lsection" data-open={sOpen || undefined}>
                              <h4 className="lgroup__h">
                                <GroupHeader
                                  level={2}
                                  id={s.key}
                                  title={s.name}
                                  open={sOpen}
                                  done={s.items.filter(isDone).length}
                                  total={s.items.length}
                                  tiers={tierTally(s.items, isDone)}
                                  tierLabels={source.tierLabels}
                                  matching={filtering ? s.shown.length : null}
                                  onToggle={() => toggleGroup(s.key)}
                                />
                              </h4>
                              {isMounted(s.key) && (
                                <ul className="lrows" id={bodyId(s.key)} data-animate={closing === s.key ? 'close' : animateKey === s.key && s.items.length <= ANIMATE_MAX ? 'true' : undefined}>
                                  {s.shown.map((i) => row(i, 2))}
                                </ul>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Dialog
        open={resetOpen}
        title={`Reset your ticks for ${source.title}?`}
        onClose={() => setResetOpen(false)}
        footer={
          <>
            <Button variant="quiet" onClick={() => setResetOpen(false)}>
              Keep my ticks
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                bank.clearDone(listIds);
                setResetOpen(false);
              }}
            >
              Reset {tally.done} {tally.done === 1 ? 'tick' : 'ticks'}
            </Button>
          </>
        }
      >
        <p className="u-measure">
          This removes the {tally.done} done {tally.done === 1 ? 'tick' : 'ticks'} on this list only. Stars, revision dates, notes and passing runs stay. It cannot be undone, so export your marks first if you may want them back.
        </p>
      </Dialog>
      <Dialog open={aboutOpen} title={`About ${source.title}`} onClose={() => setAboutOpen(false)}>
        {/* A phone's bank page leaves the description out, so it is read here (CSS hides it above). */}
        {aboutOpen && <div className="lpage__about lpage__about--desc u-measure">{source.description}</div>}
        <div className="lpage__about u-measure">{source.about}</div>
      </Dialog>
    </section>
  );
}

function GroupHeader({
  level,
  id,
  title,
  open,
  done,
  total,
  tiers,
  tierLabels,
  matching,
  onToggle,
}: {
  level: 1 | 2;
  id: string;
  title: string;
  open: boolean;
  done: number;
  total: number;
  /** Done and total per difficulty, for the tiers this group really contains. */
  tiers: ReadonlyArray<{ tier: 1 | 2 | 3; done: number; total: number }>;
  tierLabels: readonly [string, string, string];
  matching: number | null;
  onToggle: () => void;
}) {
  // "Step 3: Binary Search" is printed as a label and a name; the characters are the same.
  const step = level === 1 ? /^(Step \d+:) (.+)$/.exec(title) : null;
  const spoken = tiers.map((t) => `${String(t.done)} of ${String(t.total)} ${tierLabels[t.tier - 1] ?? ''} marked done`).join(', ');
  return (
    <button type="button" className="lrow lrow--group" data-level={level} aria-expanded={open} aria-controls={bodyId(id)} onClick={onToggle} data-row-stop="">
      <span className="lrow__lead">
        {level === 1 && (
          <span className="lrow__chev">
            <Icon name="chevron" size={18} />
          </span>
        )}
      </span>
      <span className="lrow__title">
        {level === 2 && (
          <span className="lrow__chev">
            <Icon name="chevron" size={16} />
          </span>
        )}
        {step !== null ? (
          <span className="lrow__text">
            <span className="lrow__step">{step[1]}</span> {step[2]}
          </span>
        ) : (
          <span className="lrow__text">{title}</span>
        )}
        {matching !== null && <span className="lrow__match">{matching} match</span>}
      </span>
      {tiers.length > 0 && (
        <span className="lrow__diffs">
          {tiers.map((t) => (
            <span key={t.tier} className="lrow__diff" data-tier={t.tier} aria-hidden="true" title={`${tierLabels[t.tier - 1] ?? ''}: ${String(t.done)} of ${String(t.total)} marked done`}>
              <TierGlyph tier={t.tier} />
              <span className="lrow__diff-n">
                {t.done}/{t.total}
              </span>
            </span>
          ))}
          <span className="u-visually-hidden">{spoken}</span>
        </span>
      )}
      <span className="lrow__bar">
        <ProgressBar label={`${title} marked done`} value={done} max={total} size="sm" valueText={`${String(done)} of ${String(total)} marked done`} />
      </span>
      <span className="lrow__count" aria-hidden="true">
        {done} / {total}
      </span>
    </button>
  );
}

const ProblemRow = memo(function ProblemRow({
  item,
  depth,
  done,
  starred,
  onOpen,
  onToggleDone,
  onToggleStar,
}: {
  item: ListItem;
  depth: 1 | 2;
  done: boolean;
  starred: boolean;
  onOpen: (i: ListItem) => void;
  onToggleDone: (i: ListItem) => void;
  onToggleStar: (i: ListItem) => void;
}) {
  const label = item.number !== undefined ? `${String(item.number)}. ${item.title}` : item.title;
  const titleInner = (
    <>
      {item.number !== undefined && <span className="lrow__no">{item.number}.</span>}
      {item.number !== undefined && ' '}
      <span className="lrow__text">{item.title}</span>
    </>
  );
  return (
    <li className="lrow lrow--item" data-depth={depth} data-built={item.workspace === 'built' || undefined} data-done={done || undefined}>
      <span className="lrow__lead">
        <input type="checkbox" className="lbox" checked={done} onChange={() => onToggleDone(item)} aria-label={`Mark ${item.title} done`} />
      </span>
      <span className="lrow__title">
        {item.open.kind === 'odyssey' ? (
          <button type="button" className="lrow__open" title={label} onClick={() => onOpen(item)} data-row-stop="">
            {titleInner}
          </button>
        ) : (
          <a className="lrow__open" href={item.open.url} target="_blank" rel="noreferrer noopener" title={label} data-row-stop="">
            {titleInner}
            <Icon name="external" size={14} />
            {/* The site's name is kept in the data and credited on #/credits; a row does not
                carry a brand name (owner, 2026-12-11). */}
            <span className="u-visually-hidden"> (opens the source page in a new tab)</span>
          </a>
        )}
        {item.companies !== undefined && item.companies.length > 0 && <CompanyTags names={item.companies} />}
      </span>
      <span className="lrow__meta">
        <span className="lmeta__diff">
          <DifficultyChip item={item} />
        </span>
        <span className="lmeta__ws" title={item.workspace === 'built' ? 'Has an Odyssey workspace' : item.workspace === 'missing' ? 'No workspace yet' : undefined}>
          {item.workspace === 'built' ? (
            <>
              <Icon name="code" size={18} />
              <span className="u-visually-hidden">Has a workspace</span>
            </>
          ) : item.workspace === 'missing' ? (
            <>
              <span className="lmeta__gap" aria-hidden="true" />
              <span className="u-visually-hidden">No workspace yet</span>
            </>
          ) : null}
        </span>
        <span className="lmeta__star">
          <button type="button" className="lstar" aria-pressed={starred} aria-label={starred ? `Starred for revision: ${item.title}` : `Star ${item.title} for revision`} onClick={() => onToggleStar(item)}>
            <Icon name={starred ? 'star-filled' : 'star'} size={18} />
          </button>
        </span>
        <span className="lmeta__langs">
          <LangSlots langs={item.languages} />
        </span>
        <span className="lmeta__src">
          {item.source !== undefined && (
            <a className="lsrc" href={item.source.url} target="_blank" rel="noreferrer noopener" title="Open the source page in a new tab">
              <Icon name="external" size={16} />
              <span className="u-visually-hidden">
                The source page for {item.title}
              </span>
            </a>
          )}
        </span>
      </span>
    </li>
  );
});

interface MoreItem {
  readonly label: string;
  readonly run?: () => void;
  readonly href?: string;
  readonly disabled?: boolean;
  /** Shown only below 768, where the toolbar's own Expand button is hidden. */
  readonly narrowOnly?: boolean;
}

/** A real menu: arrow keys, Home/End, Escape returns focus to the button. */
function MoreMenu({ items }: { items: ReadonlyArray<MoreItem> }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement | null>(null);
  const btn = useRef<HTMLButtonElement | null>(null);
  const menu = useRef<HTMLUListElement | null>(null);
  const entries = () => [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? [])].filter((e) => e.offsetParent !== null);
  useEffect(() => {
    if (!open) return;
    entries()[0]?.focus();
    const onDown = (e: PointerEvent) => {
      if (root.current !== null && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);
  const close = () => {
    setOpen(false);
    btn.current?.focus();
  };
  const onKey = (e: ReactKeyboardEvent) => {
    const list = entries();
    const at = list.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      list[(at + 1) % list.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      list[(at - 1 + list.length) % list.length]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      list[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      list[list.length - 1]?.focus();
    } else if (e.key === 'Tab') setOpen(false);
  };
  return (
    <div className="lpop" ref={root}>
      <button ref={btn} type="button" className="lbtn lbtn--icon" aria-haspopup="menu" aria-expanded={open} aria-label="More actions" onClick={() => setOpen((o) => !o)}>
        <Icon name="more" size={18} />
      </button>
      {open && (
        <ul ref={menu} className="lpop__panel lmenu" role="menu" aria-label="More actions" onKeyDown={onKey}>
          {items.map((it) => (
            <li key={it.label} role="none" data-narrow={it.narrowOnly ? 'true' : undefined}>
              {it.href !== undefined ? (
                <a role="menuitem" tabIndex={-1} className="lmenu__item" href={it.href} target="_blank" rel="noreferrer noopener" onClick={() => setOpen(false)}>
                  {it.label}
                  <Icon name="external" size={14} />
                </a>
              ) : (
                <button
                  role="menuitem"
                  tabIndex={-1}
                  type="button"
                  className="lmenu__item"
                  aria-disabled={it.disabled === true || undefined}
                  onClick={() => {
                    if (it.disabled === true) return;
                    setOpen(false);
                    it.run?.();
                  }}
                >
                  {it.label}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Loading a list inside a page that is already here. */
export function ListLoading({ title }: { title: string }) {
  return <RouteLoading label={`Loading the ${title}…`} />;
}
