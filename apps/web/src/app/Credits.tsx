import { useEffect, useRef } from 'react';
import { Icon } from '@odyssey/ui';
import { RUNTIMES, SOURCES, isCreditId, type CreditEntry, type RuntimeEntry } from './creditSources.js';
import './page.css';
import './Credits.css';

/**
 * Credits: one page naming every source Odyssey read and every piece of other people's software
 * that runs on the learner's device.
 *
 * It exists because the practice lists used to say a source's brand name on every row, filter and
 * problem line, which is noise to a learner and said the same thing 1,594 times. The credit is
 * not removed by that change — it is here, in full, with what was used, the licence where the
 * source states one, and a link. A problem page carries one neutral line that opens the section
 * it belongs to (`#/credits/<id>`), and that section is then marked as the one being asked for.
 *
 * Everything on it comes from `credits.ts`, which cites the file in this repository that records
 * each fact. No licence or claim is written from memory.
 */
export function Credits({ anchor }: { anchor: string | null }) {
  const target = anchor !== null && isCreditId(anchor) ? anchor : null;
  const seen = useRef<string | null>(null);

  useEffect(() => {
    if (target === null || seen.current === target) return;
    seen.current = target;
    // Reduced motion: the jump is instant rather than smooth, and the section is marked either way.
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = document.getElementById(target);
    // jsdom has no scrollIntoView; the section is marked either way, which is what carries the
    // meaning. A missing scroll must never be an error on a credits page.
    if (el !== null && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }, [target]);

  return (
    <div className="credits pg">
      <div className="credits__inner pg__inner">
        <header className="credits__head pg__head">
          <p className="pg__mark">
            <span>Credits</span>
            <span>
              {SOURCES.length} sources, {RUNTIMES.length} pieces of software
            </span>
            <span>Licences as each source states them</span>
          </p>
          <h1 className="credits__title pg__title">Credits</h1>
          <p className="credits__lede pg__lede">
            Odyssey’s lessons, problem statements, datasets, solutions and tests are its own. What it
            took from other people — which problems exist, what they are called, how hard they were
            called, and the software that compiles and runs your code — is named here, with what was
            used and the licence where the source states one.
          </p>
          <p className="credits__note">
            A practice list no longer repeats a source’s name on every row. Each problem page has one
            line at the bottom that opens the section it belongs to.
          </p>
        </header>

        <nav className="credits__toc" aria-labelledby="credits-toc">
          <p className="credits__tocLabel" id="credits-toc">
            On this page
          </p>
          <ul className="credits__tocList">
            {[...SOURCES, ...RUNTIMES].map((e) => (
              <li key={e.id}>
                <a className="credits__tocLink" href={`#/credits/${e.id}`} aria-current={e.id === target ? 'true' : undefined}>
                  {e.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <section className="credits__group" aria-labelledby="credits-sources">
          <header className="credits__sec">
            <h2 className="credits__h2 pg__h" id="credits-sources">
              Practice material
            </h2>
            <p className="credits__count">{SOURCES.length} sources</p>
          </header>
          <p className="credits__note">
            What Odyssey read: titles, topics, numbers, difficulty labels and order. No statement,
            explanation or solution text is copied from any of them.
          </p>
          <div className="credits__items">
            {SOURCES.map((e) => (
              <Entry key={e.id} entry={e} target={target} />
            ))}
          </div>
        </section>

        <section className="credits__group" aria-labelledby="credits-runtimes">
          <header className="credits__sec">
            <h2 className="credits__h2 pg__h" id="credits-runtimes">
              Software that runs on your device
            </h2>
            <p className="credits__count">{RUNTIMES.length} entries</p>
          </header>
          <p className="credits__note">
            Odyssey never sends your code to a server to run it: every compiler, interpreter and
            database below runs in your browser. Each keeps its own licence, which Odyssey’s does not change. The versions are
            the pinned ones, and a test compares them with what is installed. Every licence is printed
            in full in{' '}
            <a className="pg__link" href="licences.txt">
              one text file
            </a>
            .
          </p>
          <div className="credits__items">
            {RUNTIMES.map((e) => (
              <Entry key={e.id} entry={e} target={target} />
            ))}
          </div>
        </section>

        <footer className="credits__foot">
          <p className="credits__note">
            Something credited wrongly, or not credited at all, is a bug worth reporting. If a source
            below would rather not be listed, that is also worth hearing.
          </p>
        </footer>
      </div>
    </div>
  );
}

function Entry({ entry, target }: { entry: CreditEntry | RuntimeEntry; target: string | null }) {
  const version = 'version' in entry ? entry.version : null;
  return (
    <article className="credits__item" id={entry.id} data-asked={entry.id === target || undefined} tabIndex={-1}>
      <div className="credits__name">
        <h3 className="credits__h3">
          {entry.name}
          {entry.id === target && <span className="credits__asked"> — the section you asked for</span>}
        </h3>
        {version !== null && <p className="credits__version u-mono">{version}</p>}
      </div>
      <dl className="credits__facts">
        <dt>What Odyssey used</dt>
        <dd>{entry.used}</dd>
        <dt>Licence</dt>
        <dd>{entry.licence}</dd>
        <dt>Where it appears</dt>
        <dd>{entry.where}</dd>
        <dt>Recorded in</dt>
        <dd className="credits__evidence u-mono">{entry.evidence}</dd>
      </dl>
      <ul className="credits__links">
        {entry.links.map((l) => (
          <li key={l.url}>
            <a className="credits__link" href={l.url} target="_blank" rel="noreferrer noopener">
              {l.label}
              <Icon name="external" size={14} />
            </a>
          </li>
        ))}
      </ul>
    </article>
  );
}
