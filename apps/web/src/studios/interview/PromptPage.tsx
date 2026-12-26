import { analyse, INTERVIEW_TARGETS, type Analysis, type Design, type sdInterview } from '@odyssey/engine-sysdesign';
import { modelled } from '@odyssey/provenance';
import { Button, StateMessage, TaggedValue } from '@odyssey/ui';
import { LeftTabs, ProblemActions, ProblemBar, ProblemLayout, useBreakpoint, useProblemShortcuts, type LeftTab, type PhonePane } from '../../problem/index.js';
import { ActionsProvider, type ActionSet } from '../../problem/actionsContext.js';
import { DesignSimContext, type DesignOpen } from '../../sim/DesignSim.js';
import type { useBank } from '../dsa/bank/bankStore.js';
import { useTimedLock } from '../../practice/index.js';
import { useState, type ReactNode } from 'react';
import { RichText } from '../../learning/RichText.js';
import { CompaniesAsked } from '../../app/CompaniesAsked.js';
import { SourcesLine } from '../../app/SourcesLine.js';
import { DesignCanvas } from './canvas/DesignCanvas.js';
import { CodeBench, CodeSim, CodeTab } from './code/CodeIt.js';
import { TASK_OF } from './code/index.js';
import { SolutionSim, SolutionTab } from './solution/SolutionTab.js';

type Prompt = sdInterview.InterviewPrompt;
type Experiment = sdInterview.Experiment;

/**
 * The 18 section headings, in the order of the System Design brief §5 ("High-level interview
 * design problems"). The data's fields follow the same order; see interview/types.ts.
 */
export const SECTION_TITLES: ReadonlyArray<string> = [
  'Problem statement',
  'Functional requirements',
  'Non-functional requirements',
  'Clarifying questions',
  'Capacity estimation and assumptions',
  'API design',
  'Data model and storage decisions',
  'High-level architecture',
  'Component responsibilities',
  'Detailed component design',
  'Data flows and request lifecycles',
  'Scaling strategy',
  'Reliability and failure handling',
  'Security and privacy considerations',
  'Bottlenecks and trade-offs',
  'Alternative architectures',
  'Architecture evolution as requirements change',
  'Interview evaluation rubric',
];

const NUM = new Intl.NumberFormat('en');
const fmt = (n: number): string => (Number.isFinite(n) ? NUM.format(n) : 'no limit');
const pct = (n: number): string => (Number.isFinite(n) ? `${NUM.format(Math.round(n * 1000) / 10)}%` : 'no limit');

function labelIn(design: Design, id: string): string {
  return design.components.find((c) => c.id === id)?.label ?? id;
}

export function PromptPage({
  prompt,
  prev,
  next,
  onOpen,
  onList,
  bank,
}: {
  /** The learner's ticks and stars, shared with the System Design list. */
  bank?: ReturnType<typeof useBank>;
  prompt: Prompt;
  prev: Prompt | undefined;
  next: Prompt | undefined;
  onOpen: (id: string) => void;
  onList: () => void;
}) {
  const p = prompt;
  const brief = INTERVIEW_TARGETS[p.id];
  const sections: ReadonlyArray<ReactNode> = [
    <p className="u-measure" key="s1">
      <RichText>{p.statement}</RichText>
    </p>,
    <Bullets key="s2" items={p.functional} />,
    <Bullets key="s3" items={p.nonFunctional} />,
    <Table key="s4" caption="Clarifying questions and the assumption this design makes" head={['Question', 'Assumption made here']} rows={p.clarifying.map((x) => [x.question, x.assumption])} />,
    <Capacity key="s5" plan={p.capacity} />,
    <Table key="s6" caption="API endpoints" head={['Method', 'Request', 'Purpose']} mono={[0, 1]} rows={p.api.map((x) => [x.method, x.path, x.purpose])} />,
    <DataModel key="s7" rows={p.dataModel} />,
    <Architecture key="s8" design={p.architecture} />,
    <Table key="s9" caption="Component responsibilities" head={['Component', 'Responsibility']} rows={p.components.map((x) => [labelIn(p.architecture, x.id), x.responsibility])} />,
    <DeepDives key="s10" items={p.deepDives} />,
    <Flows key="s11" items={p.flows} />,
    <Bullets key="s12" items={p.scaling} />,
    <Table key="s13" caption="Failures and how the design handles them" head={['Failure', 'Handling']} rows={p.reliability.map((x) => [x.failure, x.handling])} />,
    <Bullets key="s14" items={p.security} />,
    <Table key="s15" caption="Decisions, what was chosen and what was given up" head={['Decision', 'Chose', 'Gave up']} rows={p.tradeoffs.map((x) => [x.decision, x.chose, x.gaveUp])} />,
    <Table key="s16" caption="Alternative architectures" head={['Alternative', 'Trade-off']} rows={p.alternatives.map((x) => [x.name, x.tradeoff])} />,
    <Table key="s17" caption="Requirement changes and how the architecture responds" head={['Change', 'Response']} rows={p.evolution.map((x) => [x.change, x.response])} />,
    <Table key="s18" caption="Interview evaluation rubric" head={['Dimension', 'Weak', 'Solid', 'Strong']} rows={p.rubric.map((x) => [x.dimension, x.weak, x.solid, x.strong])} />,
  ];

  const [tab, setTab] = useState('requirements');
  const [pane, setPane] = useState<PhonePane>('problem');
  const [big, setBig] = useState(false);
  /** The story of the finished design being watched, if any. */
  const [watching, setWatching] = useState<number | null>(null);
  /** The small part of the design to write as code, with its own editor in place of the board. */
  const task = TASK_OF.get(p.id);
  const [tried, setTried] = useState(false);
  const [playing, setPlaying] = useState<DesignOpen | null>(null);
  const { locked } = useTimedLock();
  const bp = useBreakpoint();
  const coding = tab === 'code' && task !== undefined;

  const section = (i: number) => (
    <section key={SECTION_TITLES[i]} className="iprompt__section" aria-labelledby={`iprompt-s${String(i + 1)}`}>
      <h3 id={`iprompt-s${String(i + 1)}`} className="iprompt__h3">
        {i + 1}. {SECTION_TITLES[i]}
      </h3>
      {sections[i]}
    </section>
  );
  const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, k) => section(from - 1 + k));

  /*
   * One neutral line instead of a credit block on every prompt (owner, 2026-12-11). The reading
   * Odyssey links for a prompt stays, numbered, and the sites behind those links are named once —
   * on #/credits, with what was taken from each. The design, rubric and model answer are Odyssey's
   * own, which the prompt states where it matters.
   */
  const credit = <SourcesLine creditId="sd-interview" readings={p.credit.links.map((l) => ({ url: l.url }))} />;

  /**
   * The six steps of a System Design interview (UI standard §13), one tab each. The 18 sections
   * and the experiments and exercises are all still here, filed under the step they serve.
   */
  const tabs: ReadonlyArray<LeftTab> = [
    { id: 'requirements', label: 'Requirements', render: () => <div className="iprompt__tab"><CompaniesAsked bank="sd" ids={[p.id]} />{range(1, 4)}{credit}</div> },
    { id: 'estimate', label: 'Estimate', render: () => <div className="iprompt__tab">{range(5, 7)}</div> },
    { id: 'design', label: 'Design', render: () => <div className="iprompt__tab">{range(8, 11)}</div> },
    { id: 'solution', label: 'Solution', render: () => <div className="iprompt__tab"><SolutionTab prompt={p} onWatch={setWatching} /></div> },
    ...(task === undefined ? [] : [{ id: 'code', label: 'Code it', render: () => <div className="iprompt__tab"><CodeTab prompt={p} task={task} attempted={tried} onWatch={setPlaying} /></div> }]),
    {
      id: 'check',
      label: 'Check targets',
      render: () => (
        <div className="iprompt__tab">
          <p className="u-measure">
            {brief !== undefined
              ? 'Build your own design on the right and check it against this prompt\u2019s targets. Every figure the check shows is modelled, not measured.'
              : 'This prompt has no stated targets, so there is no check to run against them.'}
          </p>
          {range(12, 12)}
        </div>
      ),
    },
    {
      id: 'break',
      label: 'Break it',
      render: () => (
        <div className="iprompt__tab">
          <section className="iprompt__section" aria-labelledby="iprompt-exp">
            <h3 id="iprompt-exp" className="iprompt__h3">
              Experiments
            </h3>
            <p className="iprompt__banner u-measure">
              Each experiment changes the starter design and runs it through the same stated queueing model as the System Design
              lessons, here in your browser. Every figure it shows is <strong>modelled</strong>, not measured: it is arithmetic
              from the service times and replica counts listed, and predicts nothing about a real system.
            </p>
            {p.experiments.map((ex) => (
              <ExperimentCard key={ex.name} experiment={ex} base={p.architecture} />
            ))}
          </section>
          {range(13, 15)}
        </div>
      ),
    },
    {
      id: 'review',
      label: 'Rubric review',
      render: () => (
        <div className="iprompt__tab">
          {range(16, 18)}
          <section className="iprompt__section" aria-labelledby="iprompt-ex">
            <h3 id="iprompt-ex" className="iprompt__h3">
              Exercises
            </h3>
            <ol className="iprompt__exercises">
              {p.exercises.map((x) => (
                <Exercise key={x.task} task={x.task} hint={x.hint} check={x.check} />
              ))}
            </ol>
          </section>
        </div>
      ),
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
    <DesignSimContext.Provider value={setPlaying}>
    <ActionsProvider>
    {(a) => (
    <div className="iprompt-host">
      {coding && <CodeKeys a={a} onTab={(n) => setTab(tabs[n]?.id ?? 'code')} />}
      <ProblemLayout
        studio="system-design"
        pane={pane}
        onPaneChange={setPane}
        rightName={coding ? 'Code' : 'Build'}
        fullscreen={big}
        onExitFullscreen={() => setBig(false)}
        bar={
          <ProblemBar
            title={`${p.source.label}. ${p.source.title}`}
            difficulty={{ tier: null, label: null }}
            back={{ onClick: onList, label: 'All prompts' }}
            {...(prev !== undefined ? { prev: { onClick: () => onOpen(prev.id), title: `${prev.source.label}. ${prev.source.title}` } } : {})}
            {...(next !== undefined ? { next: { onClick: () => onOpen(next.id), title: `${next.source.label}. ${next.source.title}` } } : {})}
            {...(bank !== undefined
              ? {
                  star: { on: bank.state.bookmarked.includes(p.id), toggle: () => bank.toggleBookmark(p.id) },
                  done: { on: bank.state.done.includes(p.id), toggle: () => bank.toggleDone(p.id) },
                }
              : {})}
            {...(coding ? { actions: actionsFor(a, false) } : {})}
          />
        }
        {...(coding ? { phoneDock: actionsFor(a, true) } : {})}
        left={<LeftTabs tabs={tabs} value={tab} onChange={setTab} fold={bp === 'tablet' ? 3 : 5} />}
        right={
          <>
          {coding && <CodeBench key={task.id} task={task} onAttempt={() => setTried(true)} />}
          <div className="iprompt__bench" hidden={coding}>
            {brief !== undefined ? (
              <section className="iprompt__section" aria-labelledby="iprompt-build">
                <div className="isol__bench">
                  <h3 id="iprompt-build" className="iprompt__h3">
                    Build your own design
                  </h3>
                  <div className="iprompt__actions">
                    {task !== undefined && (
                      <Button variant="quiet" onClick={() => {
                          setTab('code');
                          setPane('problem');
                        }}>
                        Code one part
                      </Button>
                    )}
                    {!locked && (
                      <Button variant="quiet" onClick={() => setWatching(0)}>
                        Watch the solution
                      </Button>
                    )}
                    {bp !== 'phone' && <Button onClick={() => setBig(!big)}>{big ? 'Exit full screen' : 'Full screen'}</Button>}
                  </div>
                </div>
                <DesignCanvas promptId={p.id} starter={p.architecture} brief={brief} big={big} />
              </section>
            ) : (
              <StateMessage kind="empty" heading="This prompt has no design targets yet." next="Read its sections on the left; the canvas appears once targets are written for it." />
            )}
          </div>
          </>
        }
      />
      {playing !== null && task !== undefined && <CodeSim prompt={p} task={task} open={playing} onClose={() => setPlaying(null)} />}
      {watching !== null && <SolutionSim prompt={p} first={watching} onClose={() => setWatching(null)} />}
    </div>
    )}
    </ActionsProvider>
    </DesignSimContext.Provider>
  );
}

/** Run, Submit, Simulate and the tab keys, while the code is open. */
function CodeKeys({ a, onTab }: { a: ActionSet; onTab: (n: number) => void }) {
  useProblemShortcuts({ run: a.run, submit: a.submit, simulate: a.simulate, tab: onTab });
  return null;
}

function Bullets({ items }: { items: ReadonlyArray<string> }) {
  return (
    <ul className="iprompt__list u-measure">
      {items.map((x) => (
        <li key={x}>
          <RichText>{x}</RichText>
        </li>
      ))}
    </ul>
  );
}

/** A table that scrolls inside its own box when it is wider than the screen. */
function Table({
  caption,
  head,
  rows,
  mono = [],
}: {
  caption: string;
  head: ReadonlyArray<string>;
  rows: ReadonlyArray<ReadonlyArray<ReactNode>>;
  /** Column indexes shown in the monospace face (methods, paths, field names). */
  mono?: ReadonlyArray<number>;
}) {
  return (
    <div className="iprompt__scroll" role="region" aria-label={caption} tabIndex={0}>
      <table className="iprompt__table">
        <caption className="u-visually-hidden">{caption}</caption>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              {row.map((cell, c) => {
                const content = typeof cell === 'string' ? <RichText>{cell}</RichText> : cell;
                const cls = mono.includes(c) ? 'iprompt__mono' : undefined;
                return c === 0 ? (
                  <th key={c} scope="row" className={cls}>
                    {content}
                  </th>
                ) : (
                  <td key={c} className={cls}>
                    {content}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Capacity({ plan }: { plan: Prompt['capacity'] }) {
  const i = plan.input;
  return (
    <>
      <Table
        caption="Capacity inputs and the request rates they give"
        head={['Figure', 'Value']}
        rows={[
          ['Daily active users', fmt(i.users)],
          ['Requests per user per day', fmt(i.requestsPerUserPerDay)],
          ['Peak factor', `${fmt(i.peakFactor)}×`],
          ['Bytes per request, on average (stored or served: the assumptions say which)', fmt(i.bytesPerRequest)],
          ['Average requests per second', fmt(plan.expected.averageRps)],
          ['Peak requests per second', fmt(plan.expected.peakRps)],
        ]}
      />
      <p className="iprompt__note u-measure">
        The two rates are arithmetic from the inputs: users × requests per day ÷ 86,400 seconds, then × the peak factor.
      </p>
      <h4 className="iprompt__h4">Assumptions</h4>
      <Bullets items={plan.assumptions} />
      <h4 className="iprompt__h4">Derived from those numbers</h4>
      <Bullets items={plan.derived} />
    </>
  );
}

function DataModel({ rows }: { rows: Prompt['dataModel'] }) {
  return (
    <Table
      caption="Entities, their fields and where they are stored"
      head={['Entity', 'Fields', 'Store', 'Why']}
      rows={rows.map((x) => [
        <span className="iprompt__mono" key="e">
          {x.entity}
        </span>,
        <ul className="iprompt__fields" key="f">
          {x.fields.map((f) => (
            <li key={f} className="iprompt__mono">
              {f}
            </li>
          ))}
        </ul>,
        x.store,
        x.why,
      ])}
    />
  );
}

function DesignTables({ design, label }: { design: Design; label: string }) {
  return (
    <>
      <Table
        caption={`${label}: components`}
        head={['Component', 'Kind', 'Replicas', 'Work per request (ms)', 'Cache hit rate']}
        rows={design.components.map((c) => [c.label, c.kind, fmt(c.replicas), fmt(c.serviceMs), c.hitRate === undefined ? '—' : pct(c.hitRate)])}
      />
      <Table
        caption={`${label}: links`}
        head={['From', 'To', 'Share of traffic that continues']}
        rows={design.links.map((l) => [labelIn(design, l.from), labelIn(design, l.to), pct(l.share ?? 1)])}
      />
    </>
  );
}

function Architecture({ design }: { design: Design }) {
  const [result, setResult] = useState<Analysis | null>(null);
  return (
    <>
      <p className="u-measure">
        Traffic enters at <strong>{labelIn(design, design.entry)}</strong> at {fmt(design.arrivalRate)} requests per second.
      </p>
      <DesignTables design={design} label="Starter design" />
      <div className="iprompt__actions">
        <Button onClick={() => setResult(analyse(design))}>{result === null ? 'Run the starter design through the model' : 'Run it again'}</Button>
      </div>
      {result !== null && <AnalysisView analysis={result} caption="Starter design, modelled load per component" />}
    </>
  );
}

function DeepDives({ items }: { items: Prompt['deepDives'] }) {
  return (
    <>
      {items.map((d) => (
        <div key={d.topic} className="iprompt__item u-measure">
          <h4 className="iprompt__h4">{d.topic}</h4>
          <p>
            <RichText>{d.design}</RichText>
          </p>
          <p>
            <strong>Trade-off:</strong> <RichText>{d.tradeoff}</RichText>
          </p>
        </div>
      ))}
    </>
  );
}

function Flows({ items }: { items: Prompt['flows'] }) {
  return (
    <>
      {items.map((f) => (
        <div key={f.name} className="iprompt__item u-measure">
          <h4 className="iprompt__h4">{f.name}</h4>
          <ol className="iprompt__list">
            {f.steps.map((s) => (
              <li key={s}>
                <RichText>{s}</RichText>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </>
  );
}

/** What an experiment's design changes, worked out by comparing it with the starter design. */
export function changesFrom(base: Design, d: Design): ReadonlyArray<string> {
  const out: string[] = [];
  if (d.arrivalRate !== base.arrivalRate) out.push(`Arrival rate: ${fmt(base.arrivalRate)} → ${fmt(d.arrivalRate)} requests per second.`);
  for (const c of d.components) {
    const b = base.components.find((x) => x.id === c.id);
    if (b === undefined) {
      out.push(`Added: ${c.label}.`);
      continue;
    }
    if (b.label !== c.label) out.push(`${b.label} renamed to ${c.label}.`);
    if (b.replicas !== c.replicas) out.push(`${c.label}: replicas ${fmt(b.replicas)} → ${fmt(c.replicas)}.`);
    if (b.serviceMs !== c.serviceMs) out.push(`${c.label}: work per request ${fmt(b.serviceMs)} → ${fmt(c.serviceMs)} ms.`);
    if (b.hitRate !== c.hitRate) out.push(`${c.label}: hit rate ${b.hitRate === undefined ? 'not set' : pct(b.hitRate)} → ${c.hitRate === undefined ? 'not set' : pct(c.hitRate)}.`);
  }
  for (const b of base.components) if (!d.components.some((c) => c.id === b.id)) out.push(`Removed: ${b.label}.`);
  const key = (l: Design['links'][number]) => `${l.from}>${l.to}>${String(l.share ?? 1)}`;
  const baseKeys = new Set(base.links.map(key));
  const keys = new Set(d.links.map(key));
  const linkText = (design: Design, l: Design['links'][number]) => `${labelIn(design, l.from)} → ${labelIn(design, l.to)} (${pct(l.share ?? 1)} of its traffic)`;
  for (const l of base.links) if (!keys.has(key(l))) out.push(`Link removed: ${linkText(base, l)}.`);
  for (const l of d.links) if (!baseKeys.has(key(l))) out.push(`Link added: ${linkText(d, l)}.`);
  return out;
}

function ExperimentCard({ experiment, base }: { experiment: Experiment; base: Design }) {
  const [result, setResult] = useState<Analysis | null>(null);
  const ex = experiment;
  const changes = changesFrom(base, ex.design);
  const expectedLabel = labelIn(ex.design, ex.expect.bottleneck);
  const measuredSaturated = result?.loads.some((l) => l.saturated) ?? false;
  const agrees = result !== null && result.bottleneck?.id === ex.expect.bottleneck && measuredSaturated === ex.expect.saturated;

  return (
    <div className="iprompt__exp">
      <h4 className="iprompt__h4">{ex.name}</h4>
      <p className="u-measure">
        <RichText>{ex.what}</RichText>
      </p>
      <p className="iprompt__label">What changes from the starter design</p>
      {changes.length === 0 ? <p className="iprompt__note">Nothing: it is the starter design as it stands.</p> : <Bullets items={changes} />}
      <dl className="iprompt__dl">
        <dt>Expected bottleneck</dt>
        <dd>{expectedLabel}</dd>
        <dt>Expected: something over capacity</dt>
        <dd>{ex.expect.saturated ? 'Yes' : 'No'}</dd>
        {result !== null && (
          <>
            <dt>Bottleneck the model found</dt>
            <dd>{result.bottleneck?.label ?? 'None'}</dd>
            <dt>Something over capacity</dt>
            <dd>{measuredSaturated ? 'Yes' : 'No'}</dd>
          </>
        )}
      </dl>
      <div className="iprompt__actions">
        <Button
          variant="primary"
          onClick={() => {
            setResult(analyse(ex.design));
          }}
        >
          {result === null ? 'Run this experiment' : 'Run it again'}
        </Button>
      </div>
      {result !== null && (
        <div className="iprompt__result" aria-live="polite">
          <p className="iprompt__verdict" data-agrees={agrees}>
            {agrees ? 'Matches the expected result.' : 'Differs from the expected result.'}
          </p>
          <AnalysisView analysis={result} caption={`${ex.name}, modelled load per component`} />
          <p className="u-measure">
            <strong>What it shows:</strong> <RichText>{ex.lesson}</RichText>
          </p>
        </div>
      )}
    </div>
  );
}

function AnalysisView({ analysis, caption }: { analysis: Analysis; caption: string }) {
  return (
    <>
      <dl className="iprompt__dl">
        <dt>Breaks at</dt>
        <dd>
          {Number.isFinite(analysis.breakingPointRps) ? (
            <TaggedValue
              tagged={modelled(analysis.breakingPointRps, 'the stated queueing model, from the service times and replica counts listed')}
              compact
              format={(v) => `${fmt(v)} req/s`}
            />
          ) : (
            'no limit in this model'
          )}
        </dd>
        <dt>Path latency</dt>
        <dd>
          {Number.isFinite(analysis.pathLatencyMs) ? (
            <TaggedValue tagged={modelled(analysis.pathLatencyMs, 'service time plus M/M/1 queueing at the utilisation shown')} compact format={(v) => `${fmt(v)} ms`} />
          ) : (
            'unbounded: something is over capacity'
          )}
        </dd>
      </dl>
      <Table
        caption={caption}
        head={['Component', 'Arriving (req/s)', 'Capacity (req/s)', 'Utilisation', 'Latency (ms)']}
        rows={analysis.loads.map((l) => [
          l.label,
          fmt(l.rps),
          fmt(l.capacity),
          <span key="u" data-saturated={l.saturated} className="iprompt__util">
            {pct(l.utilisation)}
            {l.saturated ? ' (over capacity)' : ''}
          </span>,
          Number.isFinite(l.latencyMs) ? fmt(l.latencyMs) : 'unbounded',
        ])}
      />
      {analysis.warnings.length > 0 && <Bullets items={analysis.warnings} />}
    </>
  );
}

function Exercise({ task, hint, check }: { task: string; hint: string; check: string }) {
  const [shown, setShown] = useState(0);
  // A timed session hides hints and checks until it ends (practice/timedLock).
  const { locked } = useTimedLock();
  return (
    <li className="iprompt__exercise u-measure">
      <p>
        <RichText>{task}</RichText>
      </p>
      {locked && <p className="iprompt__muted">Hints and checks are hidden while a timed session runs.</p>}
      {!locked && shown >= 1 && (
        <p>
          <strong>Hint:</strong> <RichText>{hint}</RichText>
        </p>
      )}
      {!locked && shown >= 2 && (
        <p>
          <strong>Check your answer:</strong> <RichText>{check}</RichText>
        </p>
      )}
      {!locked && shown < 2 && (
        <div className="iprompt__actions">
          <Button variant="quiet" onClick={() => setShown((s) => s + 1)}>
            {shown === 0 ? 'Show the hint' : 'Show the check'}
          </Button>
        </div>
      )}
    </li>
  );
}
