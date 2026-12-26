import type { Repo } from '@odyssey/engine-git';
import { Button, Icon } from '@odyssey/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { onOutsideChange } from '../../../account/sync/status.js';
import { PROGRAM_PREFIX, readProgram, saveProgram } from '../../../app/programStore.js';
import { Separator } from '../../../problem/Separator.js';
import '../../prog/compiler/Compiler.css';
import './GitPage.css';
import { MISSIONS, play, type Played } from './missions.js';

/**
 * Git and Tools, as a page to learn Git on: what to do on the left with a terminal under it, and on
 * the right what each command does to the files and to the saves. The commands run on a real
 * model of Git (`@odyssey/engine-git`), in this browser.
 */

const DONE = 'git-done';
const LAST = 'git-mission';
const WATCH_MS = 2600;

const readDone = (): ReadonlySet<string> => new Set((readProgram(DONE) ?? '').split(' ').filter((x) => x !== ''));

export function GitPage({ onLessons }: { readonly onLessons: () => void }) {
  const [index, setIndex] = useState(() => Math.max(0, MISSIONS.findIndex((m) => m.id === readProgram(LAST))));
  const mission = MISSIONS[index]!;
  const [commands, setCommands] = useState<ReadonlyArray<string>>([]);
  const [line, setLine] = useState('');
  const [recall, setRecall] = useState<number | null>(null);
  const [watching, setWatching] = useState(false);
  const [done, setDone] = useState<ReadonlySet<string>>(readDone);
  // The list is written back whole, so missions finished on another device must be in hand first.
  useEffect(() => onOutsideChange((k) => k === `${PROGRAM_PREFIX}${DONE}`, () => setDone(readDone())), []);
  const [share, setShare] = useState(42);
  const work = useRef<HTMLDivElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const now = useMemo(() => play(mission, commands), [mission, commands]);
  const next = mission.steps[now.step];
  const finished = mission.steps.length > 0 && next === undefined;

  const open = (i: number) => {
    setIndex(i);
    setCommands([]);
    setLine('');
    setWatching(false);
    saveProgram(LAST, MISSIONS[i]!.id);
  };
  const run = (text: string) => {
    if (text.trim() === '') return;
    setCommands((c) => [...c, text.trim()]);
    setLine('');
    setRecall(null);
  };
  useEffect(() => {
    if (!finished || done.has(mission.id)) return;
    const all = new Set([...done, mission.id]);
    setDone(all);
    saveProgram(DONE, [...all].join(' '));
  }, [finished, done, mission.id]);
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [now]);
  // Watching plays the steps one after another, leaving time to read each.
  useEffect(() => {
    if (!watching) return;
    if (next === undefined) {
      setWatching(false);
      return;
    }
    const t = setTimeout(() => setCommands((c) => [...c, next.type]), commands.length === 0 ? 900 : WATCH_MS);
    return () => clearTimeout(t);
  }, [watching, next, commands.length]);

  return (
    <div className="comp gitp" data-studio-workspace="engineering">
      <h1 className="u-visually-hidden">Learn Git</h1>
      <nav className="comp__rail" aria-label="Git exercises">
        {MISSIONS.map((m, i) => (
          <button key={m.id} type="button" className="comp__lang" aria-pressed={i === index} aria-label={`${m.steps.length === 0 ? '' : `${String(i + 1)}. `}${m.title}${done.has(m.id) ? ' (done)' : ''}`} title={m.title} data-done={done.has(m.id) || undefined} onClick={() => open(i)}>
            <span aria-hidden="true">{m.steps.length === 0 ? <Icon name="play" size={16} /> : i + 1}</span>
          </button>
        ))}
        <button type="button" className="comp__lessons" onClick={onLessons}>
          Lessons
        </button>
      </nav>

      <div className="comp__work" ref={work} style={{ ['--comp-share' as string]: `${String(share)}%` }}>
        <section className="comp__pane comp__pane--code" id="git-work" aria-label="Exercise and terminal">
          <div className="gitp__task">
            <h2 className="gitp__title">{mission.title}</h2>
            <p className="gitp__story">{mission.story}</p>
            {next !== undefined && (
              <div className="gitp__step" aria-live="polite">
                <p className="gitp__count">{`Step ${String(now.step + 1)} of ${String(mission.steps.length)}`}</p>
                <p>{next.say}</p>
                <p className="gitp__type">
                  <code>{next.type}</code>
                  <Button onClick={() => run(next.type)} disabled={watching}>
                    Do this step
                  </Button>
                </p>
              </div>
            )}
            {finished && (
              <div className="gitp__step" data-done="true" aria-live="polite">
                <p className="gitp__count">Done. What you learned</p>
                <p>{mission.learned}</p>
                {index + 1 < MISSIONS.length && (
                  <Button variant="primary" onClick={() => open(index + 1)}>
                    {`Next: ${MISSIONS[index + 1]!.title}`}
                  </Button>
                )}
              </div>
            )}
            {mission.steps.length === 0 && (
              <ul className="gitp__list">
                {['write menu.txt Soup 5', 'git add .', 'git commit -m "note"', 'git status', 'git log', 'git switch -c idea', 'git switch main', 'git merge idea'].map((c) => (
                  <li key={c}>
                    <button
                      type="button"
                      className="gitp__chip"
                      onClick={() => {
                        setLine(c);
                        input.current?.focus();
                      }}
                    >
                      {c}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="gitp__term">
            <header className="comp__bar">
              <span className="comp__file">Terminal</span>
              <span className="comp__tools">
                <button type="button" className="comp__quiet" onClick={() => setCommands((c) => c.slice(0, -1))} disabled={commands.length === 0 || watching}>
                  Undo
                </button>
                <button type="button" className="comp__quiet" onClick={() => open(index)} disabled={commands.length === 0}>
                  Start over
                </button>
                {mission.steps.length > 0 && !finished && (
                  <Button variant="primary" onClick={() => setWatching(!watching)}>
                    {watching ? 'Pause' : 'Watch it'}
                  </Button>
                )}
              </span>
            </header>
            <div className="gitp__log" ref={log} tabIndex={0} role="log" aria-label="What Git answered">
              {now.said.length === 0 && <p className="comp__hint">Type a command below and press Enter. What Git answers appears here.</p>}
              {now.said.map((o, i) => (
                <div key={i} data-ok={o.ok}>
                  <p className="gitp__cmd">{`$ ${o.command}`}</p>
                  <pre className="gitp__out">{o.lines.join('\n')}</pre>
                  {o.remedy !== null && <p className="gitp__help">{o.remedy}</p>}
                </div>
              ))}
            </div>
            <form
              className="gitp__prompt"
              onSubmit={(e) => {
                e.preventDefault();
                run(line);
              }}
            >
              <label htmlFor="git-line" className="u-visually-hidden">
                Command
              </label>
              <span aria-hidden="true">$</span>
              <input
                id="git-line"
                ref={input}
                value={line}
                disabled={watching}
                placeholder={next?.type ?? 'git status'}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                onChange={(e) => setLine(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
                  const to = (recall ?? commands.length) + (e.key === 'ArrowUp' ? -1 : 1);
                  if (to < 0 || to > commands.length) return;
                  e.preventDefault();
                  setRecall(to);
                  setLine(commands[to] ?? '');
                }}
              />
              <Button type="submit" disabled={watching}>
                Enter
              </Button>
            </form>
          </div>
        </section>

        <Separator orientation="vertical" value={share} min={25} max={65} reset={42} onChange={setShare} controls="git-work" label="Width of the exercise" container={() => work.current} />

        <section className="comp__pane comp__pane--out gitp__view" aria-label="What happened">
          <Places repo={now.repo} />
          <Saves played={now} />
        </section>
      </div>
    </div>
  );
}

/** The three places a file can be, and what each holds now. */
function Places({ repo }: { readonly repo: Repo }) {
  const last = repo.committedFiles;
  const stuck = new Set(repo.conflicts.map((c) => c.path));
  const boxes = [
    { name: 'Your folder', real: 'the working tree', note: 'The files as they are now', files: Object.entries(repo.work), was: (p: string) => repo.index.get(p) ?? last[p], empty: 'No files yet' },
    { name: 'Chosen to save', real: 'the staging area', note: 'What the next save will hold', files: [...repo.index], was: (p: string) => last[p], empty: 'Nothing chosen' },
    { name: 'Last save', real: 'a commit', note: `The newest save on ${repo.head}`, files: Object.entries(last), was: (p: string) => last[p], empty: 'Nothing saved yet' },
  ];
  return (
    <div className="gitp__places">
      {boxes.map((b, i) => (
        <section key={b.name} className="gitp__box" aria-label={b.name}>
          <h3 className="gitp__name">{b.name}</h3>
          <p className="gitp__real">{`${b.note}. Git calls it ${b.real}.`}</p>
          {b.files.length === 0 && <p className="comp__hint">{b.empty}</p>}
          {[...b.files]
            .sort(([p], [q]) => p.localeCompare(q))
            .map(([path, text]) => {
              const changed = b.was(path) !== text;
              return (
                <div key={`${path}=${text}`} className="gitp__file" data-changed={changed || undefined} data-stuck={(i === 0 && stuck.has(path)) || undefined}>
                  <p>
                    <strong>{path}</strong>
                    {i === 0 && stuck.has(path) ? <span>conflict</span> : changed ? <span>{i === 0 ? 'not chosen yet' : 'ready'}</span> : null}
                  </p>
                  <pre>{text}</pre>
                </div>
              );
            })}
        </section>
      ))}
    </div>
  );
}

const GAP = 132;
const DOWN = 88;
const LEFT = 64;
const TOP = 54;
const R = 15;
const cut = (t: string) => (t.length > 18 ? `${t.slice(0, 17)}…` : t);

/** Every save in the order it was made, joined to the one it came from, with a flag for each branch. */
function Saves({ played }: { readonly played: Played }) {
  const { repo, lane } = played;
  const commits = [...repo.commits.values()].sort((a, b) => a.seq - b.seq);
  const at = new Map(commits.map((c, i) => [c.id, { x: LEFT + i * GAP, y: TOP + (lane.get(c.id) ?? 0) * DOWN }]));
  const flags = new Map<string, string[]>();
  for (const [name, id] of repo.branches) flags.set(id, [...(flags.get(id) ?? []), name]);
  const lanes = Math.max(0, ...lane.values());
  const w = LEFT * 2 + Math.max(0, commits.length - 1) * GAP;
  const h = TOP + lanes * DOWN + 56;
  const scroll = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scroll.current?.scrollTo({ left: scroll.current.scrollWidth });
  }, [commits.length]);
  const told = commits.map((c) => `${c.message}${flags.has(c.id) ? ` (${flags.get(c.id)!.join(', ')})` : ''}`).join(', then ');
  return (
    <section className="gitp__saves" aria-label="Every save">
      <h3 className="gitp__name">Every save, oldest first</h3>
      <p className="gitp__real">{commits.length === 0 ? 'Your first commit will appear here.' : `Each dot is a commit. A flag shows the newest one of a branch. You are on ${repo.head}.`}</p>
      {commits.length > 0 && (
        <div className="gitp__scroll" ref={scroll} tabIndex={0} role="group" aria-label="Picture of the saves">
          <svg width={w} height={h} viewBox={`0 0 ${String(w)} ${String(h)}`} role="img" aria-label={`${told}. You are on ${repo.head}.`}>
            {commits.flatMap((c) =>
              c.parents.map((p) => {
                const a = at.get(p)!;
                const b = at.get(c.id)!;
                const mid = a.y === b.y ? b.x : a.x + GAP * 0.6;
                return <path key={`${p}-${c.id}`} className="gitp__line" d={`M${String(a.x)} ${String(a.y)} C${String(mid)} ${String(a.y)} ${String(b.x - (mid - a.x) * 0.6)} ${String(b.y)} ${String(b.x)} ${String(b.y)}`} />;
              }),
            )}
            {commits.map((c) => {
              const p = at.get(c.id)!;
              const names = flags.get(c.id) ?? [];
              const here = names.includes(repo.head);
              return (
                <g key={c.id} className="gitp__commit" data-here={here || undefined} data-merge={c.parents.length > 1 || undefined}>
                  <circle cx={p.x} cy={p.y} r={R} />
                  <text x={p.x} y={p.y + R + 18} textAnchor="middle">
                    {cut(c.message)}
                  </text>
                  {names.map((n, k) => {
                    const wide = n.length * 8 + 18;
                    const x = p.x - (names.reduce((s, m) => s + m.length * 8 + 22, -4) / 2) + names.slice(0, k).reduce((s, m) => s + m.length * 8 + 22, 0);
                    return (
                      <g key={n} className="gitp__flag" data-here={n === repo.head || undefined}>
                        <rect x={x} y={p.y - R - 31} width={wide} height={22} rx={4} />
                        <text x={x + wide / 2} y={p.y - R - 15.5} textAnchor="middle">
                          {n}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
}
