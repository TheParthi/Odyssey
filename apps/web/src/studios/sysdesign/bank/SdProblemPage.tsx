import { SD_HARNESS, sdBank } from '@odyssey/engine-sysdesign';
import { Button, StateMessage } from '@odyssey/ui';
import { useCallback, useMemo, useId, useRef, useState, type ReactNode } from 'react';
import { DesignSim, DesignSimContext, type DesignOpen } from '../../../sim/DesignSim.js';
import { useSavedText } from '../../../app/useSavedDraft.js';
import { draftKey, readDraft, writeDraft } from '../../../ide/drafts.js';
import { writeLanguage } from '../../../ide/languagePreference.js';
import {
  AttemptNotSaved,
  FixAndRunAgain,
  FullscreenButton,
  LeftTabs,
  NO_EVENTS,
  NotesPanel,
  ProblemActions,
  ProblemBar,
  ProblemLayout,
  SolutionReveal,
  SubmissionTooLong,
  SubmissionsList,
  stepState,
  useBreakpoint,
  useProblemShortcuts,
  type LeftTab,
  type PhonePane,
  type ProgressEvents,
  type Submission,
} from '../../../problem/index.js';
import { ActionsProvider, type ActionSet } from '../../../problem/actionsContext.js';
import { fromBank, useBankNote } from '../../../problem/bankAdapters.js';
import type { PracticeEvent } from '../../../problem/PracticeBench.js';
import { showStep } from '../../../problem/showStep.js';
import { localDate, parseRevision, type useBank } from '../../dsa/bank/bankStore.js';
import { recordAttempt, useTimedLock } from '../../../practice/index.js';
import type { ImplementationRow } from '../../../content/sysdesign-bank/catalogue.js';
import { SourcesLine } from '../../../app/SourcesLine.js';
import { RichText } from '../../../learning/RichText.js';
import type { Problem, SdEntry } from './SdBank.js';
import { decodeInput, encodeInput } from './inputJson.js';
import { SD_TIER, accessLabel } from './SdBankView.js';
import { SdWorkbench } from './SdWorkbench.js';

/**
 * The headings of the 19 parts the System Design brief asks every implementation problem to
 * have, in the order of the fields in `BankProblem` (types.ts). Exported for the tests.
 */
export const PART_TITLES = [
  'The problem',
  'Scenario',
  'Requirements and constraints',
  'Input and output',
  'Concepts and prerequisites',
  'Intuition',
  'Algorithm',
  'Pseudocode',
  'Run the reference solution',
  'The code',
  'Step-by-step trace',
  'Cases',
  'Failure scenarios',
  'Alternatives',
  'Complexity',
  'Common mistakes',
  'Hints, one at a time',
  'Practice',
  'Check your understanding',
] as const;

type PartTitle = (typeof PART_TITLES)[number];

function Part({ n, title, children }: { n: number; title: PartTitle; children: ReactNode }) {
  const id = `sprob-part-${String(n)}`;
  return (
    <section className="sprob__section" aria-labelledby={id}>
      <h3 id={id} className="sprob__h3">
        {title}
      </h3>
      {children}
    </section>
  );
}

const RX = (s: string) => <RichText>{s}</RichText>;
/** Inputs, outputs and states as text: JSON plus bare Infinity / -Infinity / NaN (see inputJson.ts). */
const pretty = encodeInput;
const Bullets = ({ items }: { items: ReadonlyArray<string> }) => (
  <ul className="u-measure">
    {items.map((x, i) => (
      <li key={i}>{RX(x)}</li>
    ))}
  </ul>
);

interface PageNav {
  prev: ImplementationRow | undefined;
  next: ImplementationRow | undefined;
  onOpen: (id: string) => void;
  onBack: () => void;
}

function Crumbs({ prev, next, onOpen, onBack }: PageNav) {
  return (
    <nav className="sprob__crumbs" aria-label="System Design problem bank">
      <Button variant="quiet" onClick={onBack}>
        All problems
      </Button>
      {prev !== undefined && (
        <Button variant="quiet" onClick={() => onOpen(prev.id)}>
          Previous: {prev.number}. {prev.title}
        </Button>
      )}
      {next !== undefined && (
        <Button variant="quiet" onClick={() => onOpen(next.id)}>
          Next: {next.number}. {next.title}
        </Button>
      )}
    </nav>
  );
}

function Facts({ row }: { row: ImplementationRow }) {
  return (
    <p className="sprob__meta">
      {row.section} · {row.difficulty} · {accessLabel(row.access)} · Topics: {row.topics.join(', ')}
    </p>
  );
}

/** A catalogue row the engine's bank does not hold: its printed facts and nothing invented. */
export function NotBuiltPage({ entry, ...nav }: { entry: SdEntry } & PageNav) {
  const { row, status } = entry;
  return (
    <article className="sprob" aria-labelledby="sprob-title">
      <Crumbs {...nav} />
      <header className="sprob__head">
        <h2 className="sprob__title" id="sprob-title">
          {row.number}. {row.title}
        </h2>
        <Facts row={row} />
      </header>
      <StateMessage
        kind="blocked"
        heading="This problem is catalogued and not built yet."
        next="Open another problem from the bank; this page fills in when the problem is built."
        action={<Button onClick={nav.onBack}>Open the bank</Button>}
      >
        <p>{status.blockedBy}</p>
        {row.access === 'premium' && (
          <p>
            The checklist marks it Premium. Odyssey builds its own problem on the same topic from the free facts above (title, section, topics),
            never a version of the original.
          </p>
        )}
      </StateMessage>
    </article>
  );
}

type Loaded = { kind: 'sample' } | { kind: 'case'; index: number } | { kind: 'invalid'; index: number } | { kind: 'edited' };
type Outcome =
  | { ok: true; output: unknown; steps: ReadonlyArray<sdBank.Step>; ranWith: Loaded }
  | { ok: false; message: string; ranWith: Loaded };

export function SdProblemPage({
  entry,
  problem: p,
  source,
  bank,
  ...nav
}: { entry: SdEntry; problem: Problem; source: string | undefined; bank: ReturnType<typeof useBank> } & PageNav) {
  const [tab, setTab] = useState('problem');
  const [pane, setPane] = useState<PhonePane>('problem');
  const [fullscreen, setFullscreen] = useState(false);
  const bp = useBreakpoint();
  // A timed session hides hints and the solution until it ends (practice/timedLock).
  const { locked, mode } = useTimedLock();
  const id = entry.row.id;
  const [text, setText] = useSavedText(`sd-input:${p.id}`, pretty(p.sample));
  const [loaded, setLoaded] = useState<Loaded>(() => (text === pretty(p.sample) ? { kind: 'sample' } : { kind: 'edited' }));
  const [outcome, setOutcome] = useState<(Outcome & { text: string }) | null>(null);
  const [step, setStep] = useState(0);
  const [revealed, setRevealed] = useState(0);
  const [opened, setOpened] = useState(false);
  const [openCase, setOpenCase] = useState(0);
  const [benchKey, setBenchKey] = useState(0);
  const [sim, setSim] = useState<DesignOpen | null>(null);
  const simInputs = useMemo(() => [{ name: 'The sample', value: p.sample as unknown }, ...p.cases.map((c) => ({ name: c.name, value: c.input as unknown }))], [p]);
  const simNotes = useCallback((input: unknown) => sdBank.run(p, structuredClone(input) as never).steps.map((x) => x.note), [p]);
  const [progress, setProgress] = useState<ProgressEvents>(NO_EVENTS);
  const [attemptRefused, setAttemptRefused] = useState(false);
  const [tooLong, setTooLong] = useState(false);
  const startedAt = useRef(Date.now());
  const fieldId = useId();
  const note = useBankNote(bank, id);
  const history = bank.state.submissions[id] ?? [];
  const attempted = progress.lastRun !== null || progress.lastSubmit !== null || bank.state.passed[id] !== undefined || history.length > 0;

  /** Only the learner's own runs move the step bar: a rejected input reports nothing (see SdWorkbench). */
  const onEvent = (e: PracticeEvent) => {
    if (e.kind === 'edited') setProgress((x) => (x.edited ? x : { ...x, edited: true }));
    else if (e.kind === 'simulated') setProgress((x) => (x.simulated ? x : { ...x, simulated: true }));
    else {
      const r = e.summary.verdict === 'accepted' ? 'pass' : 'fail';
      if (e.kind === 'ran') {
        setProgress((x) => ({ ...x, lastRun: r, latest: r }));
        return;
      }
      setProgress((x) => ({ ...x, lastSubmit: r, latest: r }));
      const at = new Date();
      setTooLong(!bank.addSubmission(id, { at: at.toISOString(), lang: e.lang, verdict: e.summary.verdict, passed: e.summary.passed, total: e.summary.total, code: e.code }));
      if (r === 'pass') bank.recordPassed(id, at.toISOString());
      const judged = e.summary.total > 0;
      setAttemptRefused(
        recordAttempt({
          studio: 'system-design',
          problemId: id,
          language: e.lang,
          at: at.toISOString(),
          timeMs: at.getTime() - startedAt.current,
          hintsUsed: revealed,
          verdict: !judged ? 'not-judged' : e.summary.verdict === 'accepted' ? 'passed' : 'failed',
          mode,
        }) === 'refused',
      );
    }
  };

  const openTab = (next: string) => {
    setTab(next);
    if (next === 'solution' && progress.lastSubmit === 'pass') setProgress((x) => ({ ...x, reviewed: true }));
    if (bp === 'phone') setPane('problem');
  };
  const { failed } = stepState('problem', progress);

  /** Puts one of the problem's inputs into the test input, for your code and for the reference run. */
  const load = (input: unknown, l: Loaded) => {
    setText(pretty(input));
    setLoaded(l);
    setOutcome(null);
    setStep(0);
  };

  const runReference = () => {
    setStep(0);
    let parsed: unknown;
    try {
      parsed = decodeInput(text);
    } catch (e) {
      setOutcome({ text, ok: false, ranWith: loaded, message: `The input is not valid JSON, so it was not run: ${e instanceof Error ? e.message : String(e)}` });
      return;
    }
    try {
      const r = sdBank.run(p, parsed as never);
      setOutcome({ text, ok: true, ranWith: loaded, output: r.output, steps: r.steps });
    } catch (e) {
      setOutcome({ text, ok: false, ranWith: loaded, message: `The solution refused this input: ${e instanceof Error ? e.message : String(e)}` });
    }
  };

  // A result belongs to the input it ran on; edit the input and it goes.
  const shownOutcome = outcome?.text === text ? outcome : null;
  const ranCase = shownOutcome?.ranWith.kind === 'case' ? p.cases[shownOutcome.ranWith.index] : undefined;
  const ranInvalid = shownOutcome?.ranWith.kind === 'invalid' ? p.invalid[shownOutcome.ranWith.index] : undefined;
  const agrees = (actual: unknown, expected: unknown): boolean =>
    p.equal !== undefined ? (p.equal as (a: unknown, b: unknown) => boolean)(actual, expected) : pretty(actual) === pretty(expected);

  const steps = shownOutcome?.ok === true ? shownOutcome.steps : [];
  const current = steps[step];
  const last = Math.max(0, steps.length - 1);

  /** "Load this code": the submission becomes the draft for its language, and that language opens. */
  const loadSubmission = (s: Submission) => {
    const lang = s.lang === 'sql' ? 'javascript' : s.lang;
    const name = lang === 'javascript' ? 'solution.js' : SD_HARNESS[lang].entryFile;
    writeDraft(draftKey('sd', p.id, lang), [{ name: readDraft(draftKey('sd', p.id, lang))?.[0]?.name ?? name, content: s.code[0]?.content ?? '' }]);
    writeLanguage(lang);
    setBenchKey((k) => k + 1);
    if (bp === 'phone') setPane('code');
  };

  const marks = () => {
    const revision = parseRevision(bank.state.revision[id]);
    return (
      <div className="sprob__actions">
        <Button variant="quiet" onClick={() => bank.scheduleRevision(id, localDate())}>
          {revision === null ? 'Add to revision queue' : 'Reviewed: schedule the next one'}
        </Button>
        {revision !== null && (
          <span className="sprob__muted">
            Next revision {revision.due} (review {revision.reviews + 1})
          </span>
        )}
      </div>
    );
  };

  const examples = p.cases.filter((c) => c.kind === 'example');
  const contract = sdBank.sdContract(p);

  const tabs: ReadonlyArray<LeftTab> = [
    {
      id: 'problem',
      label: 'Problem',
      render: () => (
        <div className="sprob__tab">
          <ul className="pconc" aria-label="Topic and concepts">
            {entry.row.topics.map((t) => (
              <li key={t} className="pconc__chip">
                {t}
              </li>
            ))}
          </ul>
          <Part n={1} title="The problem">
            <p className="u-measure">{RX(p.statement)}</p>
          </Part>
          <section className="sprob__task" aria-label="Your task">
            <p className="u-measure">
              <strong>Your task.</strong> Write <code>solve(input)</code> in the editor: take the input below and return the output. {contract.refusalTexts.length === 0 ? '' : contract.refusal}
            </p>
          </section>
          <Part n={4} title="Input and output">
            <dl className="sprob__dl u-measure">
              <div className="sprob__pair">
                <dt>Input</dt>
                <dd>{RX(p.input)}</dd>
              </div>
              <div className="sprob__pair">
                <dt>Output</dt>
                <dd>{RX(p.output)}</dd>
              </div>
            </dl>
            <p className="sprob__muted">{contract.equalRule}</p>
          </Part>
          {examples.length > 0 && (
            <section className="sprob__section" aria-label="Examples">
              <h3 className="sprob__h3">Examples</h3>
              <ol className="sprob__cards">
                {examples.map((c) => (
                  <li key={c.name} className="sprob__card">
                    <p className="sprob__card-h">{c.name}</p>
                    <p className="sprob__label">Input</p>
                    <pre className="sprob__pre sprob__pre--small" tabIndex={0} aria-label={`Input of example ${c.name}`}>
                      {pretty(c.input)}
                    </pre>
                    <p className="sprob__label">Output</p>
                    <pre className="sprob__pre sprob__pre--small" tabIndex={0} aria-label={`Output of example ${c.name}`}>
                      {pretty(c.expected)}
                    </pre>
                    <p>{RX(c.why)}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}
          <Part n={3} title="Requirements and constraints">
            <h4 className="sprob__h4">Requirements</h4>
            <Bullets items={p.requirements} />
            <h4 className="sprob__h4">Constraints</h4>
            <Bullets items={p.constraints} />
          </Part>
          <Part n={2} title="Scenario">
            <p className="u-measure">{RX(p.scenario)}</p>
          </Part>
          <Part n={5} title="Concepts and prerequisites">
            <h4 className="sprob__h4">Concepts</h4>
            <Bullets items={p.concepts} />
            <h4 className="sprob__h4">Prerequisites</h4>
            <Bullets items={p.prerequisites} />
          </Part>
          <Part n={13} title="Failure scenarios">
            <Bullets items={p.failureScenarios} />
          </Part>
          <details className="pprov">
            <summary className="pprov__sum">Where this problem comes from</summary>
            <div className="pprov__body">
              <Facts row={entry.row} />
              <p className="sprob__meta">
                {entry.row.access === 'premium'
                  ? 'Odyssey’s own problem on the topic of a Premium-marked checklist title. It is not a version of the original, and no person has reviewed it yet.'
                  : 'Odyssey wrote this statement from the checklist’s title. It has not been compared with the original, and no person has reviewed it yet.'}
              </p>
              {/* One neutral line (owner, 2026-12-11). The checklist, the site where a search found the
                  same titles, how it was found and what is NOT claimed about it are set out on #/credits;
                  the links that search returned for this problem stay here, numbered. */}
              <SourcesLine creditId="sd-checklist" readings={p.credit.links.map((l) => ({ url: l.url }))} />
            </div>
          </details>
        </div>
      ),
    },
    {
      id: 'plan',
      label: 'Plan',
      render: () => (
        <div className="sprob__tab">
        <Part n={6} title="Intuition">
          <p className="u-measure">{RX(p.intuition)}</p>
        </Part>
        <Part n={7} title="Algorithm">
          <ol className="u-measure">
            {p.algorithm.map((x, i) => (
              <li key={i}>{RX(x)}</li>
            ))}
          </ol>
        </Part>
        <Part n={8} title="Pseudocode">
          <pre className="sprob__pre" tabIndex={0} aria-label={`Pseudocode for ${p.source.title}`}>
            {p.pseudocode.join('\n')}
          </pre>
        </Part>
        <Part n={17} title="Hints, one at a time">
            {locked ? (
              <p className="u-measure sprob__muted">Hints are hidden while a timed session runs.</p>
            ) : (
              <>
          {revealed > 0 && (
            <ol className="u-measure">
              {p.hints.slice(0, revealed).map((x, i) => (
                <li key={i}>{RX(x)}</li>
              ))}
            </ol>
          )}
          {revealed < p.hints.length && (
            <div>
              <Button variant="quiet" onClick={() => setRevealed((r) => r + 1)}>
                Show hint {revealed + 1} of {p.hints.length}
              </Button>
            </div>
          )}
                      </>
            )}
          </Part>
        <Part n={16} title="Common mistakes">
          <Bullets items={p.mistakes} />
        </Part>
        </div>
      ),
    },
    {
      id: 'solution',
      label: 'Solution',
      render: () => (
        <div className="sprob__tab">
          {locked ? (
            <p className="u-measure sprob__muted">The solution is hidden while a timed session runs. It opens again when the session ends.</p>
          ) : (
            <SolutionReveal attempted={attempted || opened} onReveal={() => setOpened(true)}>
              {() => (
                <>
                  <p>
                    <Button variant="secondary" onClick={() => setSim({ kind: 'solution' })}>
                      Simulate this solution
                    </Button>
                  </p>
                  <Part n={9} title="Run the reference solution">
                    <div className="sprob__run">
                      <p className="u-measure">The reference solution runs on the input below and records each step. It is the same input as your Test case tab.</p>
                      <div className="sprob__loads" role="group" aria-label="Load an input">
                        <Button variant="quiet" onClick={() => load(p.sample, { kind: 'sample' })} aria-pressed={loaded.kind === 'sample'}>
                          The sample input
                        </Button>
                      </div>
                      {loaded.kind === 'case' && <p className="sprob__why u-measure">Loaded case: {p.cases[loaded.index]?.name}</p>}
                      {loaded.kind === 'invalid' && <p className="sprob__why u-measure">Loaded input that must be refused: {p.invalid[loaded.index]?.name}</p>}
                      <div className="sprob__field">
                        <label htmlFor={`${fieldId}-input`}>Input (JSON)</label>
                        <textarea
                          id={`${fieldId}-input`}
                          className="sprob__editor"
                          rows={8}
                          value={text}
                          spellCheck={false}
                          onChange={(e) => {
                            setText(e.target.value);
                            setLoaded({ kind: 'edited' });
                          }}
                        />
                      </div>
                      <div>
                        <Button variant="secondary" onClick={runReference}>
                          Run the reference
                        </Button>
                      </div>
                      {shownOutcome !== null && !shownOutcome.ok && (
                        <div className="sprob__error" role="alert">
                          <p>{shownOutcome.message}</p>
                          {ranInvalid !== undefined && (
                            <p>
                              {shownOutcome.message.includes(ranInvalid.error)
                                ? `This is the expected refusal: the message contains "${ranInvalid.error}".`
                                : `The expected refusal mentions "${ranInvalid.error}", and this message does not.`}
                            </p>
                          )}
                        </div>
                      )}
                      {shownOutcome !== null && shownOutcome.ok && (
                        <div className="sprob__result">
                          <p className="sprob__label">Output</p>
                          <pre className="sprob__pre sprob__out" tabIndex={0} aria-label="Output of the run">
                            {pretty(shownOutcome.output)}
                          </pre>
                          {ranCase !== undefined && (
                            <p className="sprob__verdict" data-agrees={agrees(shownOutcome.output, ranCase.expected)}>
                              {agrees(shownOutcome.output, ranCase.expected)
                                ? `This equals the expected output for "${ranCase.name}".`
                                : `This does not equal the expected output for "${ranCase.name}".`}
                            </p>
                          )}
                          {ranInvalid !== undefined && (
                            <p className="sprob__verdict" data-agrees="false">
                              This input was expected to be refused with a message containing "{ranInvalid.error}", but it ran.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </Part>
          <Part n={11} title="Step-by-step trace">
            {shownOutcome === null && <p className="u-measure sprob__muted">Run an input above to record its steps here.</p>}
            {shownOutcome !== null && !shownOutcome.ok && <p className="u-measure sprob__muted">The last run was refused, so there are no steps to play.</p>}
            {shownOutcome !== null && shownOutcome.ok && steps.length === 0 && <p className="u-measure sprob__muted">This run recorded no steps.</p>}
            {current !== undefined && (
              <div className="sprob__player">
                <div className="sprob__actions" role="group" aria-label="Step controls">
                  <Button variant="quiet" onClick={() => setStep(0)} disabled={step === 0}>
                    Reset
                  </Button>
                  <Button variant="quiet" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
                    Previous
                  </Button>
                  <Button variant="primary" onClick={() => setStep((s) => Math.min(last, s + 1))} disabled={step >= last}>
                    Next
                  </Button>
                </div>
                <p className="sprob__stepno" aria-live="polite">
                  Step {step + 1} of {steps.length}
                </p>
                <div className="sprob__step">
                  <p className="sprob__note-text">{current.note}</p>
                  {Object.keys(current.state).length > 0 && (
                    <>
                      <p className="sprob__label">State after this step</p>
                      <pre className="sprob__pre" tabIndex={0} aria-label={`State after step ${String(step + 1)}`}>
                        {pretty(current.state)}
                      </pre>
                    </>
                  )}
                </div>
              </div>
            )}
          </Part>
            <Part n={10} title="The code">
              {source !== undefined && source !== '' ? (
                <>
                  <p className="u-measure">This is the file the run executes, exactly as it is in the repository.</p>
                  <pre className="sprob__pre" tabIndex={0} aria-label={`Source of ${p.source.title}`}>
                    {source}
                  </pre>
                </>
              ) : (
                <p className="u-measure">The source file for this problem is not available to the page.</p>
              )}
              <h4 className="sprob__h4">Lines worth reading</h4>
              <ol className="sprob__notes">
                {p.code.map((c, i) => (
                  <li key={`${String(i)}-${c.src}`} className="sprob__note">
                    <pre className="sprob__src">{c.src}</pre>
                    <dl className="sprob__note-dl">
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
            </Part>
            <Part n={14} title="Alternatives">
              <div className="sprob__scroll" tabIndex={0} role="region" aria-label="Alternatives table">
                <table className="sprob__table">
                  <thead>
                    <tr>
                      <th scope="col">Alternative</th>
                      <th scope="col">Trade-off</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.alternatives.map((a) => (
                      <tr key={a.name}>
                        <th scope="row">{RX(a.name)}</th>
                        <td>{RX(a.tradeoff)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Part>
            <Part n={15} title="Complexity">
              <div className="sprob__scroll" tabIndex={0} role="region" aria-label="Complexity table">
                <table className="sprob__table">
                  <tbody>
                    <tr>
                      <th scope="row">Time</th>
                      <td className="u-mono">{p.complexity.time}</td>
                    </tr>
                    <tr>
                      <th scope="row">Space</th>
                      <td className="u-mono">{p.complexity.space}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              {p.complexity.note !== '' && <p className="u-measure">{RX(p.complexity.note)}</p>}
            </Part>
                </>
              )}
            </SolutionReveal>
          )}
        </div>
      ),
    },
    {
      id: 'submissions',
      label: 'Submissions',
      render: () => (
        <SubmissionsList
          list={fromBank(history)}
          notice={null}
          saved={!bank.saveFailed}
          dropped={bank.state.submissionsDroppedBy[id] ?? 0}
          onLoad={loadSubmission}
          emptyNext="Submit runs every case and every input that must be refused, and the result appears here."
        />
      ),
    },
    {
      id: 'cases',
      label: 'Cases',
      render: () => (
        <div className="sprob__tab">
        <Part n={12} title="Cases">
          <p className="u-measure">Submit runs your solve on every case and every refused input below. Load one into your test input to try it first.</p>
          <ol className="sprob__cards">
            {p.cases.map((c, i) => (
              <li key={c.name} className="sprob__card">
                <p className="sprob__card-h">
                  {c.name} <span className="sprob__kind">({c.kind})</span>
                </p>
                <p>{RX(c.why)}</p>
                <p className="sprob__label">Input</p>
                <pre className="sprob__pre sprob__pre--small">{pretty(c.input)}</pre>
                <p className="sprob__label">Expected output</p>
                <pre className="sprob__pre sprob__pre--small">{pretty(c.expected)}</pre>
                <div>
                  <Button variant="quiet" onClick={() => {
                      load(c.input, { kind: 'case', index: i });
                      setOpenCase((n) => n + 1);
                      setPane('code');
                    }}>
                    Load case: {c.name}
                  </Button>
                </div>
              </li>
            ))}
          </ol>
          <h4 className="sprob__h4">Inputs the solution must refuse</h4>
          <ol className="sprob__cards">
            {p.invalid.map((v, i) => (
              <li key={v.name} className="sprob__card">
                <p className="sprob__card-h">{v.name}</p>
                <p>
                  <span className="sprob__label">Expected refusal contains:</span> <span className="u-mono">{v.error}</span>
                </p>
                <p>{RX(v.why)}</p>
                <div>
                  <Button variant="quiet" onClick={() => {
                      load(v.input, { kind: 'invalid', index: i });
                      setOpenCase((n) => n + 1);
                      setPane('code');
                    }}>
                    Load refused input: {v.name}
                  </Button>
                </div>
              </li>
            ))}
          </ol>
        </Part>
        <Part n={18} title="Practice">
          <Bullets items={p.practice} />
        </Part>
        </div>
      ),
    },
    {
      id: 'check',
      label: 'Check',
      render: () => (
        <div className="sprob__tab">
        <Part n={19} title="Check your understanding">
          <ol className="sprob__cards">
            {p.assessment.map((q, i) => (
              <QuestionCard key={q.prompt} question={q} index={i} problemId={p.id} />
            ))}
          </ol>
        </Part>
        </div>
      ),
    },
    {
      id: 'notes',
      label: 'Notes & revision',
      render: () => <NotesPanel text={note.text} onText={note.setText} save={note.save} notice={null} revision={marks()} />,
    },
  ];

  const actionsFor = (a: ActionSet, compact: boolean) => (
    <ProblemActions
      compact={compact}
      busy={a.busy}
      {...(a.run === undefined ? {} : { onRun: a.run })}
      {...(a.simulate === undefined ? {} : { onSimulate: a.simulate })}
      {...(a.submit === undefined ? {} : { onSubmit: a.submit })}
      language="javascript"
    />
  );

  return (
    <DesignSimContext.Provider value={setSim}>
    {sim !== null && <DesignSim kind="sysdesign" id={p.id} title={p.source.title} open={sim} inputs={simInputs} notes={simNotes} onClose={() => setSim(null)} />}
    <ActionsProvider>
      {(a) => (
        <Shortcuts a={a} onTab={(n) => openTab(['problem', 'plan', 'solution', 'submissions'][n] ?? 'problem')}>
          <div className="sprob-host">
            <ProblemLayout
              resetKey={id}
              studio="system-design"
              pane={pane}
              onPaneChange={setPane}
              fullscreen={fullscreen}
              onExitFullscreen={() => setFullscreen(false)}
              bar={
                <ProblemBar
                  title={`${String(p.source.number)}. ${p.source.title}`}
                  difficulty={{ tier: SD_TIER[entry.row.difficulty] ?? null, label: entry.row.difficulty }}
                  back={{ onClick: nav.onBack, label: 'All problems' }}
                  {...(nav.prev !== undefined ? { prev: { onClick: () => nav.onOpen((nav.prev as ImplementationRow).id), title: `${String(nav.prev.number)}. ${nav.prev.title}` } } : {})}
                  {...(nav.next !== undefined ? { next: { onClick: () => nav.onOpen((nav.next as ImplementationRow).id), title: `${String(nav.next.number)}. ${nav.next.title}` } } : {})}
                  star={{ on: bank.state.bookmarked.includes(id), toggle: () => bank.toggleBookmark(id) }}
                  done={{ on: bank.state.done.includes(id), toggle: () => bank.toggleDone(id) }}
                  actions={actionsFor(a, false)}
                />
              }
              steps={
                <>
                  <AttemptNotSaved show={attemptRefused} />
                  <SubmissionTooLong show={tooLong} />
                  <FixAndRunAgain show={failed} onRun={() => showStep(progress.lastSubmit === 'fail' && progress.latest === progress.lastSubmit ? 'submit' : 'results')} />
                </>
              }
              left={<LeftTabs tabs={tabs} value={tab} onChange={openTab} fold={bp === 'tablet' || bp === 'phone' ? 3 : undefined} />}
              right={
                <SdWorkbench
                  key={benchKey}
                  problem={p}
                  input={text}
                  onInput={(next) => {
                    setText(next);
                    setLoaded({ kind: 'edited' });
                  }}
                  onEvent={onEvent}
                  openCase={openCase}
                  headerEnd={<FullscreenButton on={fullscreen} onToggle={() => setFullscreen((f) => !f)} />}
                />
              }
              phoneDock={actionsFor(a, true)}
            />
          </div>
        </Shortcuts>
      )}
    </ActionsProvider>
    </DesignSimContext.Provider>
  );
}

/** Run / Submit / Simulate / Alt+n, while the page is open. */
function Shortcuts({ a, onTab, children }: { a: ActionSet; onTab: (n: number) => void; children: ReactNode }) {
  useProblemShortcuts({ run: a.run, submit: a.submit, simulate: a.simulate, tab: onTab });
  return <>{children}</>;
}

function QuestionCard({ question: q, index, problemId }: { question: sdBank.Question; index: number; problemId: string }) {
  const [choice, setChoice] = useState<number | null>(null);
  const [checked, setChecked] = useState<number | null>(null);
  const [shown, setShown] = useState(false);
  const name = `${problemId}-q${String(index)}`;
  const options = q.options ?? [];
  const isChoice = options.length > 0 && typeof q.answer === 'number';

  return (
    <li className="sprob__card">
      <p className="sprob__comp">{q.competency}</p>
      {isChoice ? (
        <fieldset className="sprob__q">
          <legend className="sprob__card-h">{RX(q.prompt)}</legend>
          {options.map((o, i) => (
            <label key={i} className="sprob__option">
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
            <div className="sprob__verdict" data-agrees={checked === q.answer} aria-live="polite">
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
          <p className="sprob__card-h">{RX(q.prompt)}</p>
          <p className="sprob__muted">Write your answer, then reveal the model answer. A person reviews written answers; nothing here grades them.</p>
          {shown ? (
            <div className="sprob__model">
              <p>
                <span className="sprob__label">Model answer:</span> {RX(String(q.answer))}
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
