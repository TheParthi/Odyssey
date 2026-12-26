import { Icon, ProgressBar, ProvenanceMark, StateMessage, type ProgressTone } from '@odyssey/ui';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { companyLogo } from '../../content/companies/logos.js';
import { CompanyLogo } from '../CompanyLogo.js';
import type { Lang, ListItem, ListSource, Tier } from './types.js';

/** Three ascending bars, 1-3 filled. The tier's shape survives greyscale; the word sits beside it. */
export function TierGlyph({ tier }: { tier: Exclude<Tier, null> }) {
  return (
    <svg className="tier" data-tier={tier} width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" focusable="false">
      {[0, 1, 2].map((i) => (
        <rect key={i} x={1 + i * 4.5} y={9 - i * 3.5} width="3" height={4 + i * 3.5} rx="0.75" data-on={i < tier ? 'true' : undefined} />
      ))}
    </svg>
  );
}

export function DifficultyChip({ item }: { item: ListItem }) {
  if (item.kindLabel !== undefined) return <span className="lchip lchip--kind">{item.kindLabel}</span>;
  const { tier, label } = item.difficulty;
  if (tier === null || label === null) return <span className="lchip lchip--none">Not given</span>;
  return (
    <span className="lchip" data-tier={tier}>
      <TierGlyph tier={tier} />
      {label}
    </span>
  );
}

const LANG_NAME: Readonly<Record<Lang, string>> = { js: 'JavaScript', cpp: 'C++', java: 'Java', sql: 'PostgreSQL' };
const LANG_ICON = { js: 'js', cpp: 'cpp', java: 'java', sql: 'postgres' } as const;

/** Fixed slots in a fixed order, so JavaScript never slides into the C++ column. */
export function LangSlots({ langs }: { langs: ReadonlyArray<Lang> }) {
  const order: ReadonlyArray<Lang> = langs.includes('sql') ? ['sql'] : ['js', 'cpp', 'java'];
  const names = langs.map((l) => LANG_NAME[l]);
  return (
    <span className="llangs" title={names.length > 0 ? `Runs in this browser: ${names.join(', ')}` : undefined}>
      {order.map((l) => (
        <span key={l} className="llangs__slot">
          {langs.includes(l) && <Icon name={LANG_ICON[l]} />}
        </span>
      ))}
      <span className="u-visually-hidden">{names.length > 0 ? `Runs in: ${names.join(', ')}` : 'No runner'}</span>
    </span>
  );
}

/** Logos a row shows before the count: three fit beside a long title. */
const COMPANIES_SHOWN = 3;

/**
 * The companies on record for a row, as their logos. A company without a logo is in the count; its
 * name is printed only when the row has no logo at all. Every name is in the hover text and read out.
 */
export function CompanyTags({ names }: { names: ReadonlyArray<string> }) {
  const marked = names.filter((n) => companyLogo(n) !== undefined);
  const shown = (marked.length > 0 ? marked : names.slice(0, 1)).slice(0, COMPANIES_SHOWN);
  const more = names.length - shown.length;
  return (
    <span className="lco" title={`Asked at: ${names.join(', ')}`}>
      {shown.map((n) =>
        marked.length > 0 ? (
          <CompanyLogo key={n} name={n} titled />
        ) : (
          <span key={n} className="lco__tag" aria-hidden="true">
            {n}
          </span>
        ),
      )}
      {more > 0 && (
        <span className="lco__more" aria-hidden="true">
          +{more}
        </span>
      )}
      <span className="u-visually-hidden">Asked at: {names.join(', ')}</span>
    </span>
  );
}

const TONE: Readonly<Record<1 | 2 | 3, ProgressTone>> = { 1: 'diff-1', 2: 'diff-2', 3: 'diff-3' };

interface Tally {
  readonly done: number;
  readonly total: number;
}

/**
 * The hero: how far the learner has got, how much of this list Odyssey can really run, and the
 * three tiers. Every figure is a count of real rows.
 */
export function ProgressCard({
  source,
  overall,
  built,
  buildable,
  tiers,
  ungraded,
  untiered,
  state,
}: {
  source: ListSource;
  overall: Tally;
  built: number;
  /** Rows meant to have a workspace: lessons and prompts are not a gap, so they are not in the strip. */
  buildable: number;
  tiers: readonly [Tally, Tally, Tally];
  /** Rows that are not graded problems at all (lessons, prompts). */
  ungraded: number;
  untiered: number;
  state: 'ok' | 'error';
}) {
  const pct = overall.total === 0 ? 0 : Math.round((overall.done / overall.total) * 100);
  // Phones only (CSS): count and bar first; the breakdown opens on request.
  const [open, setOpen] = useState(false);
  return (
    <section className="lcard" aria-label="Your progress on this list" data-open={open || undefined}>
      <div className="lcard__top">
        <p className="lcard__label">Overall progress</p>
        <WhatCounts passed={source.passedCount} noun={source.noun} />
      </div>
      {state === 'error' ? (
        <StateMessage kind="fault" heading="Your marks for this list could not be read." next="They are left untouched, so the bars are hidden rather than showing a false zero." />
      ) : (
        <>
          <div className="lcard__count">
            <span className="lcard__done">{overall.done.toLocaleString('en')}</span>
            <span className="lcard__total">/ {overall.total.toLocaleString('en')}</span>
            <span className="lcard__unit">marked done</span>
            <span className="lcard__pct" aria-hidden="true">
              {pct}%
            </span>
            <button type="button" className="lbtn lcard__more" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
              Details
            </button>
          </div>
          <ProgressBar label="Marked done" value={overall.done} max={overall.total} valueText={`${String(overall.done)} of ${String(overall.total)} marked done`} />
          <div className="lcard__cover">
            <ProgressBar label="Built in Odyssey" value={built} max={buildable} size="sm" pattern="lacuna" valueText={`${String(built)} of ${String(buildable)} have an Odyssey workspace`} />
            <p className="lcard__legend">{source.coverageLegend(built, buildable)}</p>
          </div>
          <ul className="lcard__tiers">
            {tiers.map((t, i) => {
              const tier = (i + 1) as 1 | 2 | 3;
              const label = source.tierLabels[i] ?? '';
              if (t.total === 0) return null;
              return (
                <li key={label} className="lcard__tier">
                  <span className="lcard__tier-name">
                    <TierGlyph tier={tier} />
                    {label}
                    {source.tierMapped !== undefined && (
                      <span className="lcard__mapped" title={source.tierMapped}>
                        <ProvenanceMark provenance="derived" size={10} />
                        <span className="u-visually-hidden">{source.tierMapped}</span>
                      </span>
                    )}
                  </span>
                  <ProgressBar label={`${label} marked done`} value={t.done} max={t.total} tone={TONE[tier]} size="sm" valueText={`${String(t.done)} of ${String(t.total)} ${label} marked done`} />
                  <span className="lcard__tier-count">
                    {t.done} / {t.total}
                  </span>
                </li>
              );
            })}
          </ul>
          {(untiered > 0 || ungraded > 0) && (
            <div className="lcard__notes">
              {untiered > 0 && <p className="lcard__legend">Difficulty not given: {untiered.toLocaleString('en')}</p>}
              {ungraded > 0 && <p className="lcard__legend">Not a graded problem (lessons, headings, prompts): {ungraded.toLocaleString('en')}</p>}
            </div>
          )}
        </>
      )}
    </section>
  );
}

function WhatCounts({ passed, noun }: { passed: number | null; noun: string }) {
  return (
    <Popover label="What counts" icon={null} className="lcard__what">
      <p className="u-measure">
        Done means you ticked it. It is your own claim, not a test result.{' '}
        {passed === null
          ? `Odyssey does not record passing runs for these ${noun} yet, so nothing here is counted as passed.`
          : `Passed means every test ran green in this browser: ${String(passed)} ${noun}. Passing never ticks a row for you.`}
      </p>
    </Popover>
  );
}

/** A non-modal popover anchored to its button: Escape and an outside click close it, focus returns. */
export function Popover({
  label,
  icon,
  badge,
  className,
  children,
}: {
  label: string;
  icon: ReactNode;
  badge?: string | undefined;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement | null>(null);
  const btn = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (root.current !== null && !root.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div className={`lpop ${className ?? ''}`} ref={root}>
      <button ref={btn} type="button" className="lbtn" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        {icon}
        <span>{label}</span>
        {badge !== undefined && <span className="lbtn__badge">{badge}</span>}
      </button>
      {open && (
        <div className="lpop__panel" id={id} role="group" aria-label={label}>
          {children}
        </div>
      )}
    </div>
  );
}
