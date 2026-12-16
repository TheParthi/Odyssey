import { Button } from '@odyssey/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { readProgram, saveProgram } from '../../../app/programStore.js';
import { CodeEditor, type EditorMessage } from '../../../ide/CodeEditor.js';
import type { RunnerProgress } from '../../../ide/runners/types.js';
import { Separator } from '../../../problem/Separator.js';
import { COMPILER_LANGUAGES, type CompilerLanguage } from './languages.js';
import { closeCompiler, runProgram, stopProgram, type Ran } from './runProgram.js';
import './Compiler.css';

/**
 * The Programming page: an online compiler that runs in this browser. Languages down the left, the
 * program in the middle, what it printed on the right. Nothing is sent anywhere.
 */

const LAST = 'compiler-language';
const slot = (l: CompilerLanguage) => `compiler-${l}`;
const isLanguage = (x: string | null): x is CompilerLanguage => COMPILER_LANGUAGES.some((l) => l.id === x);

type State = { readonly kind: 'idle' } | { readonly kind: 'running'; readonly at: RunnerProgress | null } | { readonly kind: 'ran'; readonly ran: Ran };

const megabytes = (n: number) => (n / 1_000_000).toFixed(n < 10_000_000 ? 1 : 0);

export function Compiler({ onLessons }: { readonly onLessons: () => void }) {
  const [language, setLanguage] = useState<CompilerLanguage>(() => {
    const last = readProgram(LAST);
    return isLanguage(last) ? last : 'python';
  });
  const entry = COMPILER_LANGUAGES.find((l) => l.id === language)!;
  const [source, setSource] = useState(() => readProgram(slot(language)) ?? entry.starter);
  const [input, setInput] = useState('');
  const [tab, setTab] = useState<'output' | 'input'>('output');
  const [state, setState] = useState<State>({ kind: 'idle' });
  const [share, setShare] = useState(55);
  const [copied, setCopied] = useState(false);
  const work = useRef<HTMLDivElement>(null);
  const turn = useRef(0);
  const outputRef = useRef<HTMLDivElement>(null);
  useEffect(() => () => closeCompiler(), []);

  const running = state.kind === 'running';
  const ran = state.kind === 'ran' ? state.ran : null;

  const pick = (next: CompilerLanguage) => {
    if (next === language) return;
    turn.current++;
    if (running) stopProgram();
    setLanguage(next);
    saveProgram(LAST, next);
    setSource(readProgram(slot(next)) ?? COMPILER_LANGUAGES.find((l) => l.id === next)!.starter);
    setState({ kind: 'idle' });
  };
  const edit = (next: string) => {
    setSource(next);
    saveProgram(slot(language), next);
  };
  const latest = useRef({ source, input, language });
  latest.current = { source, input, language };
  const run = () => {
    const mine = ++turn.current;
    const now = latest.current;
    setTab('output');
    setState({ kind: 'running', at: null });
    void runProgram(now.language, now.source, now.input, (at) => {
      if (turn.current === mine) setState({ kind: 'running', at });
    })
      .catch((e: unknown): Ran => ({ out: '', err: '', problems: [], end: 'unavailable', why: e instanceof Error ? e.message : String(e), ms: 0 }))
      .then((r) => {
        if (turn.current === mine) setState({ kind: 'ran', ran: r });
      });
  };

  const messages = useMemo<ReadonlyArray<EditorMessage>>(() => (ran === null ? [] : ran.problems.map((p) => ({ line: p.line, column: p.column, severity: p.severity === 'note' ? 'info' : p.severity, message: p.message, source: entry.name }))), [ran, entry.name]);
  const wantsInput = /\binput\s*\(|\bScanner\b|System\.in|\bcin\b|\bprompt\s*\(|\breadline\s*\(/.test(source);
  const printed = ran === null ? '' : ran.out + ran.err;
  const copy = () => {
    void navigator.clipboard?.writeText(printed).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <div className="comp" data-studio-workspace="programming">
      <h1 className="u-visually-hidden">{`${entry.name} compiler`}</h1>
      <nav className="comp__rail" aria-label="Language">
        {COMPILER_LANGUAGES.map((l) => (
          <button key={l.id} type="button" className="comp__lang comp__lang--named" aria-pressed={l.id === language} onClick={() => pick(l.id)}>
            {l.name}
          </button>
        ))}
        <button type="button" className="comp__lessons" onClick={onLessons}>
          Lessons
        </button>
      </nav>

      <div className="comp__work" ref={work} style={{ ['--comp-share' as string]: `${String(share)}%` }}>
        <section className="comp__pane comp__pane--code" id="comp-code" aria-label="Code">
          <header className="comp__bar">
            <span className="comp__file">{entry.file}</span>
            <span className="comp__tools">
              {source !== entry.starter && (
                <button type="button" className="comp__quiet" onClick={() => edit(entry.starter)} title="Put the first program back. Ctrl+Z in the editor undoes this.">
                  Start over
                </button>
              )}
              <Button onClick={() => setState({ kind: 'idle' })} disabled={ran === null}>
                Clear
              </Button>
              {running ? (
                <Button variant="primary" onClick={stopProgram}>
                  Stop
                </Button>
              ) : (
                <Button variant="primary" onClick={run}>
                  Run
                  <svg className="comp__play" viewBox="0 0 10 12" aria-hidden="true">
                    <path d="M0 0l10 6-10 6z" fill="currentColor" />
                  </svg>
                </Button>
              )}
            </span>
          </header>
          <CodeEditor key={language} value={source} onChange={edit} language={language} label={`Your ${entry.name} program`} onRun={run} messages={messages} describedBy="comp-keys" />
          <p className="u-visually-hidden" id="comp-keys">
            Ctrl+Enter runs the program. Press Escape, then Tab, to leave the editor.
          </p>
        </section>

        <Separator orientation="vertical" value={share} min={25} max={75} reset={55} onChange={setShare} controls="comp-code" label="Width of the code" container={() => work.current} />

        <section className="comp__pane comp__pane--out" aria-label="Output">
          <div className="comp__bar" role="tablist" aria-label="Output and input">
            {(['output', 'input'] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                id={`comp-tab-${t}`}
                aria-selected={tab === t}
                aria-controls="comp-view"
                tabIndex={tab === t ? 0 : -1}
                className="comp__file comp__file--tab"
                onClick={() => setTab(t)}
                onKeyDown={(e) => {
                  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
                  const to = t === 'output' ? 'input' : 'output';
                  setTab(to);
                  document.getElementById(`comp-tab-${to}`)?.focus();
                }}
              >
                {t === 'output' ? 'Output' : 'Input'}
              </button>
            ))}
          </div>
          <div className="comp__view" role="tabpanel" id="comp-view" aria-labelledby={`comp-tab-${tab}`}>
            {tab === 'input' ? (
              <div className="comp__input">
                <label htmlFor="comp-stdin">What you would type while the program runs, one line for each time it asks.</label>
                <textarea id="comp-stdin" className="comp__stdin" spellCheck={false} value={input} onChange={(e) => setInput(e.target.value)} />
                <p>
                  {entry.name} reads it with <code>{entry.reads}</code>.
                </p>
              </div>
            ) : (
              <div className="comp__out" ref={outputRef} aria-live="polite" aria-busy={running}>
                {state.kind === 'running' ? (
                  <Working at={state.at} name={entry.name} first={entry.first} />
                ) : ran === null ? (
                  <p className="comp__hint">
                    {wantsInput && input === '' ? (
                      <>
                        This program asks for input. Type it in{' '}
                        <button type="button" className="comp__link" onClick={() => setTab('input')}>
                          Input
                        </button>{' '}
                        first, then press Run.
                      </>
                    ) : (
                      'What your program prints appears here.'
                    )}
                  </p>
                ) : (
                  <Result ran={ran} file={entry.file} />
                )}
              </div>
            )}
          </div>
          {tab === 'output' && ran !== null && printed !== '' && (
            <footer className="comp__foot">
              <button type="button" className="comp__quiet" onClick={copy}>
                {copied ? 'Copied' : 'Copy output'}
              </button>
            </footer>
          )}
        </section>
      </div>
    </div>
  );
}

function Working({ at, name, first }: { readonly at: RunnerProgress | null; readonly name: string; readonly first: string }) {
  if (at?.phase === 'downloading' && !at.fromCache) {
    const share = at.totalBytes === null || at.totalBytes === 0 ? null : Math.min(1, at.loadedBytes / at.totalBytes);
    return (
      <div className="comp__wait">
        <p>{`Getting ${name} ready. This happens only the first time (${first}).`}</p>
        <progress {...(share === null ? {} : { value: share, max: 1 })} aria-label={`${name} download`} />
        <p className="comp__fine">{`${megabytes(at.loadedBytes)}${at.totalBytes === null ? '' : ` of ${megabytes(at.totalBytes)}`} MB`}</p>
      </div>
    );
  }
  return <p className="comp__hint">{at?.phase === 'compiling' ? 'Compiling…' : at?.phase === 'downloading' ? `Starting ${name}…` : 'Running…'}</p>;
}

function Result({ ran, file }: { readonly ran: Ran; readonly file: string }) {
  const errors = ran.end === 'compile-error' ? ran.problems.filter((p) => p.severity === 'error') : [];
  const said = {
    finished: `Finished in ${ran.ms < 1 ? 'under 1' : String(ran.ms)} ms`,
    failed: 'Stopped by an error',
    'compile-error': 'Not run: fix the error first',
    'too-long': 'Stopped after 10 seconds. Look for a loop that never ends.',
    stopped: 'Stopped',
    unavailable: 'Could not run',
  }[ran.end];
  return (
    <>
      {ran.out !== '' && <pre className="comp__text">{ran.out}</pre>}
      {ran.err !== '' && <pre className="comp__text comp__text--bad">{ran.err}</pre>}
      {(errors.length > 0 ? errors : ran.end === 'compile-error' ? ran.problems : []).slice(0, 8).map((p, i) => (
        <p className="comp__text comp__text--bad" key={String(i)}>
          {p.line > 0 ? `${p.file === '' ? file : p.file}, line ${String(p.line)}: ` : ''}
          {p.message}
        </p>
      ))}
      {ran.why !== null && !ran.err.includes(ran.why) && <p className="comp__text comp__text--bad">{ran.why}</p>}
      {ran.end === 'finished' && ran.out === '' && ran.err === '' && <p className="comp__hint">The program ran and printed nothing.</p>}
      <p className="comp__end" data-end={ran.end}>
        {said}
      </p>
    </>
  );
}
