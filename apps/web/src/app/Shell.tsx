import { useEffect, useState, type ReactNode } from 'react';
import { Dialog, ProvenanceMark, Select, Tooltip } from '@odyssey/ui';
import { STUDIOS, type Studio } from '../studios/registry.js';
import { StudioIcon } from './StudioIcon.js';
import { applyTheme, readThemeChoice, resolveTheme, type ThemeChoice } from './theme.js';
import './Shell.css';

const PROVENANCE_KEY = [
  { p: 'real' as const, title: 'Real', body: 'The engine did this, and Odyssey recorded which engine and when.' },
  { p: 'derived' as const, title: 'Derived', body: 'Odyssey reasoned this from what the engine reported, and it reconciles with a node in the engine’s own plan.' },
  { p: 'modelled' as const, title: 'Modelled', body: 'Odyssey’s own construction, shown with the reason a model stands in here.' },
  { p: 'curated' as const, title: 'Curated', body: 'A human wrote it. The source is named, and so is the reviewer — or the fact that there is not one yet.' },
  { p: 'refused' as const, title: 'Refused', body: 'The engine did not take this step, so there is nothing to show. Odyssey marks the gap instead of filling it.' },
];

/**
 * The global frame: a studio rail, a thin header, and the workspace. One interface for every
 * studio — the rail, header, surfaces, type and spacing never change. The only thing a studio
 * changes is `--c-accent`, set on the root element here.
 */
export function Shell({
  studio,
  onHome,
  onOpenStudio,
  children,
}: {
  studio: Studio | null;
  onHome: () => void;
  onOpenStudio: (id: string) => void;
  children: ReactNode;
}) {
  // Lazy initialiser, NOT an effect. Reading the stored choice in an effect left a window in
  // which the first render's default ('system') was written back over the learner's saved
  // preference before the read landed — a real clobber, found by the reload test.
  const [choice, setChoice] = useState<ThemeChoice>(readThemeChoice);
  const [keyOpen, setKeyOpen] = useState(false);

  useEffect(() => {
    applyTheme(choice);
    if (choice !== 'system' || typeof matchMedia !== 'function') return;
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [choice]);

  return (
    <div className="shell" data-studio={studio?.accent ?? 'sql'}>
      <a className="shell__skip" href="#workspace">
        Skip to the workspace
      </a>

      <nav className="rail" aria-label="Studios">
        <button className="rail__brand" type="button" onClick={onHome}>
          <span className="rail__brand-mark" aria-hidden="true" />
          <span className="rail__brand-name">Odyssey</span>
        </button>

        <p className="rail__section">Studios</p>
        <ul className="rail__list">
          {STUDIOS.map((s) => {
            const active = studio?.id === s.id;
            const planned = s.status === 'planned';
            return (
              <li key={s.id} data-studio={s.accent}>
                <Tooltip label={planned ? `${s.title} — not built yet` : s.title}>
                  <button
                    className="rail__item"
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    disabled={planned}
                    onClick={() => onOpenStudio(s.id)}
                  >
                    <span className="rail__icon">
                      <StudioIcon studio={s.accent} />
                    </span>
                    <span className="rail__name">{s.title}</span>
                    {planned && <span className="rail__soon">Soon</span>}
                  </button>
                </Tooltip>
              </li>
            );
          })}
        </ul>

        <div className="rail__foot">
          <Select
            label="Theme"
            value={choice}
            hideLabel
            onChange={(v: ThemeChoice) => setChoice(v)}
            options={[
              { value: 'system', label: `System (${resolveTheme('system')})` },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
          />
        </div>
      </nav>

      <div className="shell__col">
        <header className="shell__bar">
          <nav className="shell__where" aria-label="Breadcrumb">
            <button className="shell__crumb" type="button" onClick={onHome}>
              Odyssey
            </button>
            {studio !== null && (
              <>
                <span className="shell__sep" aria-hidden="true">
                  /
                </span>
                <span className="shell__studio" aria-current="page">
                  <span className="shell__studio-dot" aria-hidden="true" />
                  {studio.title}
                </span>
              </>
            )}
          </nav>
          <button className="shell__key" type="button" onClick={() => setKeyOpen(true)}>
            <ProvenanceMark provenance="real" />
            Provenance key
          </button>
        </header>

        <main className="shell__main" id="workspace">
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
