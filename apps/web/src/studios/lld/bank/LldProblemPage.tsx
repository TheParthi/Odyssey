import { PRINCIPLE_NAMES, review, type DesignModel } from '@odyssey/engine-lld';
import { Button, StateMessage } from '@odyssey/ui';
import { Suspense, lazy, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { DesignSim, DesignSimContext, type DesignOpen } from '../../../sim/DesignSim.js';
import { RichText } from '../../../learning/RichText.js';
import { opsOf, outAt } from './steps.js';
import { writeWay } from './way.js';
import { ORIGIN_LABEL, type Problem } from './LldBankView.js';
import { ActionsProvider, type ActionSet } from '../../../problem/actionsContext.js';
import { FullscreenButton, ProblemActions, useProblemShortcuts } from '../../../problem/IdeToolbar.js';
import { LeftTabs } from '../../../problem/LeftTabs.js';
import { NotesPanel } from '../../../problem/NotesPanel.js';
import type { PracticeEvent } from '../../../problem/PracticeBench.js';
import { ProblemBar } from '../../../problem/ProblemBar.js';
import { ProblemLayout, type PhonePane } from '../../../problem/ProblemLayout.js';
import { SolutionReveal } from '../../../problem/SolutionReveal.js';
import { AttemptNotSaved, FixAndRunAgain, SubmissionTooLong } from '../../../problem/StepIndicator.js';
import { SubmissionsList } from '../../../problem/SubmissionsList.js';
import { fromBank, useBankNote } from '../../../problem/bankAdapters.js';
import { difficultyFrom } from '../../../problem/difficulty.js';
import { NO_EVENTS, stepState, type ProgressEvents } from '../../../problem/progress.js';
import { showStep } from '../../../problem/showStep.js';
import type { useBank } from '../../dsa/bank/bankStore.js';
import type { Submission } from '../../../problem/types.js';
import { useBreakpoint } from '../../../problem/useMedia.js';
import { recordAttempt, useTimedLock } from '../../../practice/index.js';
import { draftKey, writeDraft } from '../../../ide/drafts.js';
import { writeLanguage } from '../../../ide/languagePreference.js';
import type { LanguageId } from '../../../ide/languages.js';
import { CompaniesAsked } from '../../../app/CompaniesAsked.js';
import { SourcesLine } from '../../../app/SourcesLine.js';
import type { SourceFile } from '../../../ide/runners/types.js';

// The editor, the parser and the runners load only when a problem page is open.
const FullSolution = lazy(() => import('./FullSolution.js').then((m) => ({ default: m.FullSolution })));
const LldPractice = lazy(() => import('./practice/LldPractice.js').then((m) => ({ default: m.LldPractice })));

/** A section that renders only when it has something in it. */
function Section({ id, title, show, children }: { id: string; title: string; show: boolean; children: ReactNode }) {
  if (!show) return null;
  return (
    <section className="lprob__section" aria-labelledby={`lprob-${id}`}>
      <h3 id={`lprob-${id}`} className="lprob__h3">
        {title}
      </h3>
      {children}
    </section>
  );
}

const RX = (s: string) => <RichText>{s}</RichText>;

export function LldProblemPage({
  problem: p,
  source,
  prev,
  next,
  onOpen,
  onBack,
  bank,
}: {
  /** The LLD bank store: submissions, notes and hint counts live there (one store per bank). */
  bank: ReturnType<typeof useBank>;
  problem: Problem;
  source: string | undefined;
  prev: Problem | undefined;
  next: Problem | undefined;
  onOpen: (id: string) => void;
  onBack: () => void;
}) {
  const revealed = Math.min(bank.state.hints[p.id] ?? 0, p.hints.length);
  const bp = useBreakpoint();
  const [tab, setTab] = useState('problem');
  const [pane, setPane] = useState<PhonePane>('problem');
  const [fullscreen, setFullscreen] = useState(false);
  const [benchKey, setBenchKey] = useState(0);
  const [sim, setSim] = useState<DesignOpen | null>(null);
  const simInputs = useMemo(() => [{ name: 'The sample', value: p.sample as unknown }, ...p.cases.map((c) => ({ name: c.name, value: c.input as unknown }))], [p]);
  const [ev, setEv] = useState<ProgressEvents>(NO_EVENTS);
  const mark = (k: 'hints' | 'edited' | 'reviewed' | 'change') => setEv((x) => (x[k] ? x : { ...x, [k]: true }));
  const history = bank.state.submissions[p.id] ?? [];
  const note = useBankNote(bank, p.id);
  const attempted = ev.lastRun !== null || ev.lastSubmit !== null || history.length > 0;
  const { locked, mode } = useTimedLock();
  const startedAt = useRef(Date.now());
  const [attemptRefused, setAttemptRefused] = useState(false);
  const [tooLong, setTooLong] = useState(false);

  const onEvent = (e: PracticeEvent) => {
    if (e.kind === 'edited') mark('edited');
    else if (e.kind === 'ran') {
      const r = e.summary.verdict === 'accepted' ? 'pass' : 'fail';
      setEv((x) => ({ ...x, lastRun: r, latest: r }));
    } else if (e.kind === 'simulated') {
      // not judged: no step changes
    } else {
      const r = e.summary.verdict === 'accepted' ? 'pass' : 'fail';
      setEv((x) => ({ ...x, lastSubmit: r, latest: r }));
      const at = Date.now();
      // The code and verdict go to this page's submissions store; the practice record keeps the
      // attempt (time, hints, mode). Different facts, so nothing is stored twice.
      setTooLong(!bank.addSubmission(p.id, { at: new Date(at).toISOString(), lang: e.lang, verdict: e.summary.verdict, passed: e.summary.passed, total: e.summary.total, code: e.code }));
      const judged = e.summary.total > 0;
      const outcome = recordAttempt({
        studio: 'lld',
        problemId: p.id,
        language: e.lang,
        at: new Date(at).toISOString(),
        timeMs: at - startedAt.current,
        hintsUsed: revealed,
        verdict: !judged ? 'not-judged' : e.summary.verdict === 'accepted' ? 'passed' : 'failed',
        mode,
      });
      setAttemptRefused(outcome === 'refused');
    }
  };
  const openTab = (id: string) => {
    setTab(id);
    if ((id === 'solution' || id === 'design') && attempted) mark('reviewed');
    if (bp === 'phone') setPane('problem');
  };

  const { failed } = stepState('design', ev);

  const sections = (on: string) => (
    <div className="lprob lprob--tab">
      {on === 'problem' && <CompaniesAsked bank="lld" ids={[p.id]} />}
      <Section id="statement" title="The problem" show={on === 'problem' && (p.statement !== '')}>
        <p className="u-measure">{RX(p.statement)}</p>
      </Section>

      <Section id="reqs" title="Requirements" show={on === 'problem' && (p.functional.length > 0 || p.nonFunctional.length > 0)}>
        {p.functional.length > 0 && (
          <>
            <h4 className="lprob__h4">Functional</h4>
            <ul className="u-measure">{p.functional.map((x) => <li key={x}>{RX(x)}</li>)}</ul>
          </>
        )}
        {p.nonFunctional.length > 0 && (
          <>
            <h4 className="lprob__h4">Non-functional</h4>
            <ul className="u-measure">{p.nonFunctional.map((x) => <li key={x}>{RX(x)}</li>)}</ul>
          </>
        )}
      </Section>

      <Section id="scenarios" title="Scenarios your design must play" show={on === 'problem' && p.cases.some((c) => c.kind === 'example')}>
        <p className="u-measure">In your own program, type these yourself and compare. In Auto-checked, Run plays these examples for you; Submit also plays the edge, failure and must-refuse ones.</p>
        <ol className="lprob__scenarios">
          {p.cases
            .filter((c) => c.kind === 'example')
            .map((c) => (
              <li key={c.name} className="lprob__scenario">
                <p className="lprob__scenario-name">{c.name}</p>
                <ol className="lprob__ops">
                  {opsOf(c.input).map((op, i) => (
                    <li key={i}>
                      <span className="u-mono">{op.verb}</span>
                      {op.args !== '' && <span className="lprob__args"> {op.args}</span>}
                      {outAt(c.expected, i) !== null && <span className="lprob__expect"> → <span className="u-mono">{outAt(c.expected, i)}</span></span>}
                    </li>
                  ))}
                </ol>
              </li>
            ))}
        </ol>
        {p.invalid.length > 0 && (
          <>
            <h4 className="lprob__h4">Must be refused</h4>
            <ul className="u-measure">
              {p.invalid.map((v) => (
                <li key={v.name}>
                  {v.name}: {RX(v.why)}
                  {v.error !== undefined && v.error !== '' && (
                    <> The refusal message must contain <span className="u-mono">“{v.error}”</span>.</>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>

      <Section id="clarify" title="Clarifying questions" show={on === 'problem' && (p.clarifying.length > 0)}>
        <dl className="lprob__dl u-measure">
          {p.clarifying.map((c) => (
            <div key={c.question} className="lprob__pair">
              <dt>{RX(c.question)}</dt>
              <dd>Assumption taken: {RX(c.assumption)}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="entities" title="Entities and responsibilities" show={on === 'design' && (p.entities.length > 0)}>
        <dl className="lprob__dl u-measure">
          {p.entities.map((e) => (
            <div key={e.name} className="lprob__pair">
              <dt className="u-mono">{e.name}</dt>
              <dd>{RX(e.responsibility)}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="rels" title="Relationships" show={on === 'design' && (p.relationships.length > 0)}>
        <div className="lprob__scroll" tabIndex={0} role="region" aria-label="Relationships table">
          <table className="lprob__table">
            <thead>
              <tr>
                <th scope="col">From</th>
                <th scope="col">Kind</th>
                <th scope="col">To</th>
                <th scope="col">Multiplicity</th>
                <th scope="col">Why</th>
              </tr>
            </thead>
            <tbody>
              {p.relationships.map((r) => (
                <tr key={`${r.from}-${r.kind}-${r.to}`}>
                  <th scope="row" className="u-mono">
                    {r.from}
                  </th>
                  <td>{r.kind}</td>
                  <td className="u-mono">{r.to}</td>
                  <td className="u-mono">{r.multiplicity === '' ? '—' : r.multiplicity}</td>
                  <td>{RX(r.why)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="model" title="Class diagram" show={on === 'design' && (p.model.types.length > 0)}>
        <ClassList model={p.model} />
      </Section>

      <Section id="patterns" title="Patterns" show={on === 'design' && (p.patterns.length > 0)}>
        <ul className="lprob__cards">
          {p.patterns.map((x) => (
            <li key={x.name} className="lprob__card">
              <p className="lprob__card-h">{x.name}</p>
              <p>
                <span className="lprob__label">Where:</span> {RX(x.where)}
              </p>
              <p>
                <span className="lprob__label">Why:</span> {RX(x.why)}
              </p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="full" title="The full solution" show={on === 'solution'}>
        <Suspense fallback={<StateMessage kind="loading" heading="Opening the solution…" />}>
          <FullSolution key={p.id} problem={p} />
        </Suspense>
        <p>
          <Button variant="secondary" onClick={() => setSim({ kind: 'solution' })}>
            Simulate this solution
          </Button>
        </p>
      </Section>

      <Section id="code" title="The main ideas in the code" show={on === 'solution' && p.code.length > 0}>
        {p.code.length > 0 && (
          <>
            <ol className="lprob__notes">
              {p.code.map((c) => (
                <li key={c.src} className="lprob__note">
                  <pre className="lprob__src">{c.src}</pre>
                  <dl className="lprob__note-dl">
                    <dt>What</dt>
                    <dd>{RX(c.what)}</dd>
                    <dt>Why</dt>
                    <dd>{RX(c.why)}</dd>
                    <dt>How</dt>
                    <dd>{RX(c.how)}</dd>
                    {c.alternative !== undefined && c.alternative !== '' && (
                      <>
                        <dt>Alternative</dt>
                        <dd>{RX(c.alternative)}</dd>
                      </>
                    )}
                  </dl>
                </li>
              ))}
            </ol>
          </>
        )}
      </Section>

      <Section id="edges" title="Edge cases" show={on === 'solution' && (p.edgeCases.length > 0)}>
        <ul className="u-measure">{p.edgeCases.map((x) => <li key={x}>{RX(x)}</li>)}</ul>
      </Section>

      <Section id="ext" title="Extensions" show={on === 'solution' && (p.extensions.length > 0)}>
        <ul className="u-measure">{p.extensions.map((x) => <li key={x}>{RX(x)}</li>)}</ul>
      </Section>

      <Section id="alts" title="Alternatives" show={on === 'solution' && (p.alternatives.length > 0)}>
        <dl className="lprob__dl u-measure">
          {p.alternatives.map((a) => (
            <div key={a.name} className="lprob__pair">
              <dt>{RX(a.name)}</dt>
              <dd>{RX(a.tradeoff)}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="run" title="Run the design" show={on === 'solution'}>
        <details className="lprob__data">
          <summary>Run it on a list of operations written as JSON</summary>
          <RunPanel problem={p} />
        </details>
      </Section>

      <Section id="trade" title="Trade-offs" show={on === 'design' && (p.tradeoffs.length > 0)}>
        <div className="lprob__scroll" tabIndex={0} role="region" aria-label="Trade-offs table">
          <table className="lprob__table">
            <thead>
              <tr>
                <th scope="col">Decision</th>
                <th scope="col">Chose</th>
                <th scope="col">Gave up</th>
              </tr>
            </thead>
            <tbody>
              {p.tradeoffs.map((t) => (
                <tr key={t.decision}>
                  <th scope="row">{RX(t.decision)}</th>
                  <td>{RX(t.chose)}</td>
                  <td>{RX(t.gaveUp)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="hints" title="Hints, one at a time" show={on === 'problem' && !locked && (p.hints.length > 0)}>
        {revealed > 0 && <ol className="u-measure">{p.hints.slice(0, revealed).map((x) => <li key={x}>{RX(x)}</li>)}</ol>}
        {revealed < p.hints.length && (
          <div>
            <Button variant="quiet" onClick={() => {
                bank.revealHint(p.id, revealed + 1);
                mark('hints');
              }}>
              Show hint {revealed + 1} of {p.hints.length}
            </Button>
          </div>
        )}
      </Section>

      <Section id="rubric" title="Rubric" show={on === 'design' && (p.rubric.length > 0)}>
        <p className="u-measure">For a human reviewer. Nothing here grades your design automatically.</p>
        <div className="lprob__scroll" tabIndex={0} role="region" aria-label="Rubric table">
          <table className="lprob__table">
            <thead>
              <tr>
                <th scope="col">Dimension</th>
                <th scope="col">Weak</th>
                <th scope="col">Solid</th>
                <th scope="col">Strong</th>
              </tr>
            </thead>
            <tbody>
              {p.rubric.map((r) => (
                <tr key={r.dimension}>
                  <th scope="row">{RX(r.dimension)}</th>
                  <td>{RX(r.weak)}</td>
                  <td>{RX(r.solid)}</td>
                  <td>{RX(r.strong)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="changes" title="Requirement-change exercises" show={on === 'design' && (p.requirementChanges.length > 0)}>
        <ol className="lprob__cards">
          {p.requirementChanges.map((c) => (
            <ChangeCard key={c.change} change={c} />
          ))}
        </ol>
      </Section>

      <Section id="assess" title="Check your understanding" show={on === 'problem' && (p.assessment.length > 0)}>
        <ol className="lprob__cards">
          {p.assessment.map((q, i) => (
            <QuestionCard key={q.prompt} question={q} index={i} problemId={p.id} />
          ))}
        </ol>
      </Section>
      {on === 'problem' && (
        <section className="lprob__section lprob__about" aria-label="About this problem">
        <p className="lprob__meta">
          {difficultyFrom(p.source.level).label ?? p.source.level} · {ORIGIN_LABEL[p.source.origin]}
        </p>
        {/* One neutral line (owner, 2026-12-11): the list this problem came from, what was taken
            from it and its licence position are on #/credits. The requirements, design, tests and
            explanations are Odyssey's own, and the problem says so in its own words. */}
        <SourcesLine creditId="awesome-lld" readings={p.credit.links.map((l) => ({ url: l.url }))} />
        </section>
      )}
    </div>
  );

  /** "Load this code": the submission's files become the draft for its language. */
  const loadSubmission = (s: Submission) => {
    const content = s.code[0]?.content ?? '';
    const parts = content.split(/^\/\/ (\S+)\n/m).slice(1);
    const files: SourceFile[] = [];
    for (let i = 0; i + 1 < parts.length; i += 2) files.push({ name: parts[i] ?? 'file', content: (parts[i + 1] ?? '').replace(/\n$/, '') });
    const lang = s.lang === 'sql' ? 'javascript' : s.lang;
    if (files.length > 0) writeDraft(draftKey('lld', p.id, lang), files);
    writeLanguage(lang);
    // Submissions come from the auto-checked editor, so that is the one to open.
    writeWay('checked');
    setBenchKey((k) => k + 1);
    if (bp === 'phone') setPane('code');
  };

  const actions = (a: ActionSet, compact: boolean) => (
    <ProblemActions compact={compact} busy={a.busy} {...(a.run ? { onRun: a.run } : {})} {...(a.submit ? { onSubmit: a.submit } : {})} {...(a.simulate ? { onSimulate: a.simulate } : {})} language="javascript" />
  );

  return (
    <DesignSimContext.Provider value={setSim}>
    {sim !== null && <DesignSim kind="lld" id={p.id} title={p.source.title} open={sim} inputs={simInputs} onClose={() => setSim(null)} />}
    <ActionsProvider>
      {(a) => (
        <Shortcuts a={a} onTab={(n) => openTab(LLD_TABS[n] ?? 'problem')}>
          <ProblemLayout
            resetKey={p.id}
            studio="lld"
            pane={pane}
            onPaneChange={setPane}
            fullscreen={fullscreen}
            onExitFullscreen={() => setFullscreen(false)}
            bar={
              <ProblemBar
                title={`${String(p.source.number)}. ${p.source.title}`}
                difficulty={difficultyFrom(p.source.level)}
                back={{ label: 'All problems', onClick: onBack }}
                {...(prev === undefined ? {} : { prev: { title: `${String(prev.source.number)}. ${prev.source.title}`, onClick: () => onOpen(prev.id) } })}
                {...(next === undefined ? {} : { next: { title: `${String(next.source.number)}. ${next.source.title}`, onClick: () => onOpen(next.id) } })}
                actions={actions(a, false)}
              />
            }
            steps={
              <>
              <AttemptNotSaved show={attemptRefused} />
              <SubmissionTooLong show={tooLong} />
              <FixAndRunAgain show={failed} onRun={() => showStep('results')} />
              </>
            }
            left={
              <LeftTabs
                value={tab}
                onChange={openTab}
                fold={bp === 'phone' || bp === 'tablet' ? 2 : bp === 'desktop' ? 3 : undefined}
                tabs={[
                  { id: 'problem', label: 'Problem', render: () => sections('problem') },
                  { id: 'solution', label: 'Solution', render: () => <SolutionReveal attempted={attempted}>{() => sections('solution')}</SolutionReveal> },
                  { id: 'design', label: 'Class design', render: () => <SolutionReveal attempted={attempted}>{() => sections('design')}</SolutionReveal> },
                  {
                    id: 'submissions',
                    label: 'Submissions',
                    render: () => (
                      <SubmissionsList
                        list={fromBank(history)}
                        notice={null}
                        saved={!bank.saveFailed}
                        dropped={bank.state.submissionsDroppedBy[p.id] ?? 0}
                        onLoad={loadSubmission}
                        emptyNext="Submit runs every scenario, including edge, failure and must-refuse ones, and the result appears here."
                      />
                    ),
                  },
                  { id: 'notes', label: 'Notes', render: () => <NotesPanel text={note.text} onText={note.setText} save={note.save} notice={null} /> },
                ]}
              />
            }
            right={
              <Suspense fallback={<StateMessage kind="loading" heading="Loading the editor…" />}>
                <LldPractice key={benchKey} problem={p} onEvent={onEvent} headerEnd={<FullscreenButton on={fullscreen} onToggle={() => setFullscreen((f) => !f)} />} />
              </Suspense>
            }
            phoneDock={actions(a, true)}
          />
        </Shortcuts>
      )}
    </ActionsProvider>
    </DesignSimContext.Provider>
  );
}

const LLD_TABS = ['problem', 'solution', 'design', 'submissions', 'notes'];
/** The tier for the glyph; the level word stays the source's own. */
const LEVEL_TIER: Record<string, 1 | 2 | 3> = { Beginner: 1, Easy: 1, Intermediate: 2, Medium: 2, Advanced: 3, Hard: 3 };

function Shortcuts({ a, onTab, children }: { a: ActionSet; onTab: (n: number) => void; children: ReactNode }) {
  useProblemShortcuts({ run: a.run, submit: a.submit, tab: onTab });
  return <>{children}</>;
}


/**
 * The reference model as an accessible textual class list. The LLD studio's model pane is an
 * editor, not a reusable diagram, so there is no shared graphical renderer to reuse yet.
 */
function ClassList({ model }: { model: DesignModel }) {
  const nameOf = (id: string) => model.types.find((t) => t.id === id)?.name ?? id;
  const findings = useMemo(() => review(model).findings, [model]);
  return (
    <>
      <p className="u-measure">The reference design, as a list of types. Relations follow from each type's fields and parents.</p>
      <ul className="lprob__classes">
        {model.types.map((t) => (
          <li key={t.id} className="lprob__class">
            <p className="lprob__class-h">
              <span className="lprob__kind">{t.kind}</span> <span className="u-mono">{t.name}</span>
            </p>
            {t.parents.length > 0 && (
              <p className="lprob__class-line">
                {t.kind === 'interface' ? 'extends' : 'extends or implements'} <span className="u-mono">{t.parents.map(nameOf).join(', ')}</span>
              </p>
            )}
            {t.fields.length > 0 && (
              <>
                <p className="lprob__class-sub">Fields</p>
                <ul className="lprob__members">
                  {t.fields.map((f) => (
                    <li key={f.name} className="u-mono">
                      {f.name}: {f.type === null ? 'value' : nameOf(f.type)}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {t.methods.length > 0 && (
              <>
                <p className="lprob__class-sub">Methods</p>
                <ul className="lprob__members">
                  {t.methods.map((m) => (
                    <li key={m.name}>
                      <span className="u-mono">
                        {m.visibility === 'private' ? '- ' : '+ '}
                        {m.name}()
                      </span>{' '}
                      <span className="lprob__concern">concern: {m.concern}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </li>
        ))}
      </ul>
      <h4 className="lprob__h4">Structural facts about this design</h4>
      {findings.length === 0 ? (
        <p className="u-measure">The studio's structural review reports nothing unusual about this model. That is a fact about its structure, not a verdict that it is good.</p>
      ) : (
        <ul className="u-measure">
          {findings.map((f, i) => (
            <li key={i}>
              <strong>{PRINCIPLE_NAMES[f.principle]}:</strong> {f.observed} {f.consider}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

type Loaded = { kind: 'sample' } | { kind: 'case'; index: number } | { kind: 'invalid'; index: number } | { kind: 'edited' };
type Outcome = { ok: true; json: string } | { ok: false; message: string };

const pretty = (v: unknown) => JSON.stringify(v, null, 2);

/** Runs the reference classes on a script the learner can edit. */
function RunPanel({ problem: p }: { problem: Problem }) {
  const [text, setText] = useState(() => pretty(p.sample));
  const [loaded, setLoaded] = useState<Loaded>({ kind: 'sample' });
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [ranWith, setRanWith] = useState<Loaded>({ kind: 'sample' });
  const id = useId();

  const load = (input: unknown, l: Loaded) => {
    setText(pretty(input));
    setLoaded(l);
    setOutcome(null);
  };

  const run = () => {
    setRanWith(loaded);
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch (e) {
      setOutcome({ ok: false, message: `The script is not valid JSON, so it was not run: ${e instanceof Error ? e.message : String(e)}` });
      return;
    }
    try {
      const out = p.simulate(parsed as never);
      setOutcome({ ok: true, json: pretty(out) });
    } catch (e) {
      setOutcome({ ok: false, message: `The design refused this script: ${e instanceof Error ? e.message : String(e)}` });
    }
  };

  const ranCase = ranWith.kind === 'case' ? p.cases[ranWith.index] : undefined;
  const ranInvalid = ranWith.kind === 'invalid' ? p.invalid[ranWith.index] : undefined;

  return (
    <div className="lprob__run">
      <p className="u-measure">
        The script is a list of operations in JSON. Run sends it through the reference classes and shows what they returned.
      </p>
      {p.cases.length > 0 && (
        <div className="lprob__loads" role="group" aria-label="Load a case">
          <span className="lprob__label">Load a case:</span>
          <Button variant="quiet" onClick={() => load(p.sample, { kind: 'sample' })} aria-pressed={loaded.kind === 'sample'}>
            The opening script
          </Button>
          {p.cases.map((c, i) => (
            <Button key={c.name} variant="quiet" onClick={() => load(c.input, { kind: 'case', index: i })} aria-pressed={loaded.kind === 'case' && loaded.index === i}>
              {c.name} ({c.kind})
            </Button>
          ))}
        </div>
      )}
      {loaded.kind === 'case' && p.cases[loaded.index] !== undefined && <p className="lprob__why u-measure">{RX(p.cases[loaded.index]?.why ?? '')}</p>}
      <div className="lprob__field">
        <label htmlFor={`${id}-script`}>Script (JSON)</label>
        <textarea
          id={`${id}-script`}
          className="lprob__editor"
          rows={12}
          value={text}
          spellCheck={false}
          onChange={(e) => {
            setText(e.target.value);
            setLoaded({ kind: 'edited' });
          }}
        />
      </div>
      <div className="lprob__actions">
        <Button variant="primary" onClick={run}>
          Run
        </Button>
      </div>

      {outcome !== null && !outcome.ok && (
        <div className="lprob__error" role="alert">
          <p>{outcome.message}</p>
          {ranInvalid !== undefined && (
            <p>
              {outcome.message.includes(ranInvalid.error)
                ? `This is the expected refusal: the message contains "${ranInvalid.error}".`
                : `The expected refusal mentions "${ranInvalid.error}", and this message does not.`}
            </p>
          )}
        </div>
      )}
      {outcome !== null && outcome.ok && (
        <div className="lprob__result">
          <p className="lprob__label">Output</p>
          <pre className="lprob__pre lprob__out" tabIndex={0} aria-label="Output of the run">
            {outcome.json}
          </pre>
          {ranCase !== undefined && (
            <p className="lprob__verdict" data-agrees={outcome.json === pretty(ranCase.expected)}>
              {outcome.json === pretty(ranCase.expected)
                ? `This equals the expected output for "${ranCase.name}".`
                : `This does not equal the expected output for "${ranCase.name}". Expected:`}
            </p>
          )}
          {ranCase !== undefined && outcome.json !== pretty(ranCase.expected) && <pre className="lprob__pre">{pretty(ranCase.expected)}</pre>}
          {ranInvalid !== undefined && <p className="lprob__verdict" data-agrees="false">This script was expected to be refused with a message containing "{ranInvalid.error}", but it ran.</p>}
        </div>
      )}

      {p.invalid.length > 0 && (
        <>
          <h4 className="lprob__h4">Scripts the design must refuse</h4>
          <ul className="lprob__cards">
            {p.invalid.map((v, i) => (
              <li key={v.name} className="lprob__card">
                <p className="lprob__card-h">{v.name}</p>
                <p>
                  <span className="lprob__label">Expected refusal contains:</span> <span className="u-mono">{v.error}</span>
                </p>
                <p>{RX(v.why)}</p>
                <div>
                  <Button variant="quiet" onClick={() => load(v.input, { kind: 'invalid', index: i })}>
                    Load this script
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function ChangeCard({ change: c }: { change: Problem['requirementChanges'][number] }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="lprob__card">
      <p className="lprob__card-h">{RX(c.change)}</p>
      <p>
        <span className="lprob__label">What it touches:</span> {RX(c.impact)}
      </p>
      {open ? (
        <p>
          <span className="lprob__label">A good response:</span> {RX(c.response)}
        </p>
      ) : (
        <div>
          <Button variant="quiet" onClick={() => setOpen(true)}>
            Think it through, then show a good response
          </Button>
        </div>
      )}
    </li>
  );
}

function QuestionCard({ question: q, index, problemId }: { question: Problem['assessment'][number]; index: number; problemId: string }) {
  const [choice, setChoice] = useState<number | null>(null);
  const [checked, setChecked] = useState<number | null>(null);
  const [shown, setShown] = useState(false);
  const name = `${problemId}-q${String(index)}`;
  const options = q.options ?? [];
  const isChoice = options.length > 0 && typeof q.answer === 'number';

  return (
    <li className="lprob__card">
      <p className="lprob__comp">{q.competency}</p>
      {isChoice ? (
        <fieldset className="lprob__q">
          <legend className="lprob__card-h">{RX(q.prompt)}</legend>
          {options.map((o, i) => (
            <label key={o} className="lprob__option">
              <input
                type="radio"
                name={name}
                checked={choice === i}
                onChange={() => {
                  setChoice(i);
                  setChecked(null);
                }}
              />
              <span>{RX(o)}</span>
            </label>
          ))}
          <div>
            <Button onClick={() => setChecked(choice)} disabled={choice === null}>
              Check
            </Button>
          </div>
          {checked !== null && (
            <div className="lprob__verdict" data-agrees={checked === q.answer} aria-live="polite">
              <p>
                <strong>{checked === q.answer ? 'Right.' : 'Not quite.'}</strong>{' '}
                {checked === q.answer ? '' : `The answer is "${options[q.answer as number] ?? ''}".`}
              </p>
              <p>{RX(q.why)}</p>
            </div>
          )}
        </fieldset>
      ) : (
        <>
          <p className="lprob__card-h">{RX(q.prompt)}</p>
          <p className="lprob__muted">Write your answer, then reveal the model answer. A person reviews written answers; nothing here grades them.</p>
          {shown ? (
            <div className="lprob__model">
              <p>
                <span className="lprob__label">Model answer:</span> {RX(String(q.answer))}
              </p>
              <p>{RX(q.why)}</p>
            </div>
          ) : (
            <div>
              <Button variant="quiet" onClick={() => setShown(true)}>
                Reveal the model answer
              </Button>
            </div>
          )}
        </>
      )}
    </li>
  );
}
