import { lessonOrder } from '@odyssey/contracts';
import {
  analyse,
  assumptions,
  estimate,
  humanBytes,
  type Design,
} from '@odyssey/engine-sysdesign';
import { modelled } from '@odyssey/provenance';
import { Button, StateMessage, TaggedValue } from '@odyssey/ui';
import { useEffect, useMemo, useState } from 'react';
import {
  LESSON_DESIGN,
  SYS_CURRICULUM,
  type SysExercise,
} from '../../content/sysdesign-curriculum.js';
import { useSavedText } from '../../app/useSavedDraft.js';
import { LessonLayout, NextLesson, Practice, TaskBox } from '../../learning/LessonLayout.js';
import { ReviewNote } from '../../learning/ReviewNote.js';
import { RichText } from '../../learning/RichText.js';
import { TestPanel, Workbench, type PanelTab, type PhonePane } from '../../problem/index.js';
import { DsaExerciseCard } from '../dsa/DsaExerciseCard.js';
import { useProgress } from '../sql/useProgress.js';
import './SysStudio.css';

/**
 * The System Design workspace.
 *
 * Panes: **Lesson / Design / Analysis / Assumptions**. The fourth is not a footnote — M07 is
 * the module `phase0.5/02` calls the product's highest fabrication risk, so the assumptions
 * behind every number are a pane of their own, always one click away, and every figure the
 * Analysis pane shows is tagged `modelled` with the reason attached.
 *
 * The Design pane is an editor rather than a picture: replicas, service times and hit rates are
 * inputs the learner changes, and the analysis recomputes. A diagram you cannot change teaches
 * far less than one you can break.
 */

const ORDER = lessonOrder(SYS_CURRICULUM);

const pct = (n: number) => `${String(Math.round(n * 100))}%`;

/** The learner's edited design as it was kept, or the lesson's own when there is none readable. */
function readDesign(saved: string, fallback: Design | null): Design | null {
  if (saved === '') return fallback;
  try {
    const d = JSON.parse(saved) as Design;
    return Array.isArray(d.components) && Array.isArray(d.links) && typeof d.arrivalRate === 'number' ? d : fallback;
  } catch {
    return fallback;
  }
}

export function SysStudio({
  lessonId,
  onLessonChange,
}: {
  lessonId: string | null;
  onLessonChange: (lessonId: string) => void;
}) {
  const current = ORDER.find(({ lesson: l }) => l.id === lessonId) ?? ORDER[0];
  const lesson = current?.lesson;
  const unit = current?.unit;

  const { progress, record } = useProgress();
  // The learner's changes to the design are a draft like any other: kept between visits.
  const starting = lesson === undefined ? null : (LESSON_DESIGN[lesson.id] ?? null);
  const [saved, setSaved] = useSavedText(`sys-design:${lesson?.id ?? ''}`, '');
  const design = useMemo(() => readDesign(saved, starting), [saved, starting]);
  const setDesign = (change: (d: Design | null) => Design | null) => {
    const changed = change(design);
    if (changed !== null) setSaved(JSON.stringify(changed));
  };
  const [phonePane, setPhonePane] = useState<PhonePane>('problem');
  const [leftTab, setLeftTab] = useState('task');
  const [panelTab, setPanelTab] = useState('analysis');
  const [panelOpen, setPanelOpen] = useState(true);
  const [users, setUsers] = useState(1_000_000);
  const [perDay, setPerDay] = useState(20);
  const [peak, setPeak] = useState(3);
  const [bytes, setBytes] = useState(2_000);

  useEffect(() => {
    setLeftTab('task');
    setPanelTab('analysis');
    setPanelOpen(true);
    setPhonePane('problem');
  }, [lesson?.id]);

  useEffect(() => {
    if (lesson === undefined) return;
    record({ type: 'lesson-opened', lessonId: lesson.id, at: new Date().toISOString() });
  }, [lesson?.id, record, lesson]);

  const result = useMemo(() => (design === null ? null : analyse(design)), [design]);
  const sizing = useMemo(
    () =>
      estimate({
        users,
        requestsPerUserPerDay: perDay,
        peakFactor: peak,
        bytesPerRequest: bytes,
      }),
    [users, perDay, peak, bytes],
  );

  const lessonProgress = lesson === undefined ? undefined : progress.lessons[lesson.id];
  const index = ORDER.findIndex(({ lesson: l }) => l.id === lesson?.id);
  const next = index >= 0 ? ORDER[index + 1] : undefined;

  if (lesson === undefined || unit === undefined) {
    return (
      <StateMessage
        kind="lost"
        heading="That lesson is not in this studio."
        next="Open the first lesson and work forward from there."
        action={<Button onClick={() => onLessonChange(ORDER[0]?.lesson.id ?? '')}>Start</Button>}
      />
    );
  }

  const prevEntry = index > 0 ? ORDER[index - 1] : undefined;
  const prevLesson = prevEntry === undefined ? undefined : { title: prevEntry.lesson.title, open: () => onLessonChange(prevEntry.lesson.id) };
  const nextLesson = next === undefined ? undefined : { title: next.lesson.title, open: () => onLessonChange(next.lesson.id) };

  function update(id: string, patch: Partial<{ replicas: number; serviceMs: number }>) {
    setDesign((d) =>
      d === null
        ? d
        : {
            ...d,
            components: d.components.map((c) => (c.id === id ? { ...c, ...patch } : c)),
          },
    );
  }

  const reading = (
    <article className="slesson">
      <p className="slesson__unit">{unit.title}</p>
      <h2 className="slesson__title">{lesson.title}</h2>
      {lesson.blocks.map((b, i) => (
        <p className="slesson__block u-measure" data-kind={b.kind} key={i}>
          <RichText>{b.body}</RichText>
        </p>
      ))}
      <ReviewNote of={lesson.provenance} className="slesson__prov" />
    </article>
  );

  const task = (
    <>
      <TaskBox goal={lesson.objective}>
        <p>Change the design beside this and read what the analysis says about it, then do the exercises below. The Lesson tab explains the idea.</p>
      </TaskBox>
      <Practice>
            {lesson.exercises.map((e: SysExercise, i) => (
              <DsaExerciseCard
                key={e.id}
                exercise={e}
                index={i}
                structure="array"
                progress={lessonProgress?.exercises[e.id]}
                engineHasRun={false}
                verdict={undefined}
                onAttempt={(r) =>
                  record({
                    type: 'attempt',
                    lessonId: lesson.id,
                    exerciseId: e.id,
                    result: r,
                    at: new Date().toISOString(),
                  })
                }
                onHint={() =>
                  record({
                    type: 'hint-revealed',
                    lessonId: lesson.id,
                    exerciseId: e.id,
                    at: new Date().toISOString(),
                  })
                }
                onSelfMark={() =>
                  record({
                    type: 'self-marked',
                    lessonId: lesson.id,
                    exerciseId: e.id,
                    at: new Date().toISOString(),
                  })
                }
                onLockPrediction={(value) =>
                  record({
                    type: 'prediction-locked',
                    lessonId: lesson.id,
                    exerciseId: e.id,
                    value,
                    afterExecution: false,
                    at: new Date().toISOString(),
                  })
                }
                onVerify={() => {
                  /* no execution-marked exercises in this studio */
                }}
              />
            ))}
      </Practice>
      <NextLesson next={nextLesson} />
      <div className="slesson__next">
        <Button variant="quiet" onClick={() => onLessonChange('interview')}>
          Open the interview prompts
        </Button>
        <Button variant="quiet" onClick={() => onLessonChange('bank')}>
          Open the System Design problem bank
        </Button>
      </div>
      <ReviewNote of={lesson.provenance} className="slesson__prov" />
    </>
  );

  const designPane = (
    <>
      {design === null ? (
        <StateMessage
          kind="empty"
          heading="This lesson has no design to edit."
          next="Open another lesson in this studio."
        />
      ) : (
        <div className="sdesign">
          <div className="sdesign__arrival">
            <label htmlFor="sys-arrival">Requests a second arriving</label>
            <input
              id="sys-arrival"
              className="sdesign__num u-mono"
              type="number"
              min={1}
              value={design.arrivalRate}
              onChange={(e) =>
                setDesign((d) => (d === null ? d : { ...d, arrivalRate: Number(e.target.value) }))
              }
            />
          </div>

          <ul className="sdesign__list">
            {design.components.map((c) => (
              <li className="sdesign__item" key={c.id} data-kind={c.kind}>
                <p className="sdesign__name">
                  {c.label} <span className="sdesign__kind">{c.kind}</span>
                </p>
                <div className="sdesign__fields">
                  <label htmlFor={`rep-${c.id}`}>replicas</label>
                  <input
                    id={`rep-${c.id}`}
                    className="sdesign__num u-mono"
                    type="number"
                    min={1}
                    value={c.replicas}
                    onChange={(e) => update(c.id, { replicas: Math.max(1, Number(e.target.value)) })}
                  />
                  <label htmlFor={`ms-${c.id}`}>ms per request</label>
                  <input
                    id={`ms-${c.id}`}
                    className="sdesign__num u-mono"
                    type="number"
                    min={1}
                    value={c.serviceMs}
                    onChange={(e) => update(c.id, { serviceMs: Math.max(1, Number(e.target.value)) })}
                  />
                </div>
              </li>
            ))}
          </ul>

          <section className="sdesign__flow" aria-label="Request flow">
            <h3 className="sdesign__h">Flow</h3>
            <ul>
              {design.links.map((l, i) => (
                <li key={i} className="u-mono">
                  {design.components.find((c) => c.id === l.from)?.label ?? l.from} →{' '}
                  {design.components.find((c) => c.id === l.to)?.label ?? l.to}
                  {l.share !== undefined && l.share < 1 ? ` (${pct(l.share)} of requests)` : ''}
                </li>
              ))}
            </ul>
          </section>

          <section className="sdesign__est" aria-labelledby="sys-est">
            <h3 className="sdesign__h" id="sys-est">
              Back-of-the-envelope
            </h3>
            <div className="sdesign__fields">
              <label htmlFor="est-users">users</label>
              <input id="est-users" className="sdesign__num u-mono" type="number" min={1} value={users} onChange={(e) => setUsers(Number(e.target.value))} />
              <label htmlFor="est-per">requests per user per day</label>
              <input id="est-per" className="sdesign__num u-mono" type="number" min={1} value={perDay} onChange={(e) => setPerDay(Number(e.target.value))} />
              <label htmlFor="est-peak">peak factor</label>
              <input id="est-peak" className="sdesign__num u-mono" type="number" min={1} value={peak} onChange={(e) => setPeak(Number(e.target.value))} />
              <label htmlFor="est-bytes">bytes per request</label>
              <input id="est-bytes" className="sdesign__num u-mono" type="number" min={1} value={bytes} onChange={(e) => setBytes(Number(e.target.value))} />
            </div>
            <dl className="sdesign__out">
              <div>
                <dt>requests a day</dt>
                <dd className="u-mono">{sizing.dailyRequests.toLocaleString()}</dd>
              </div>
              <div>
                <dt>average / second</dt>
                <dd className="u-mono">{sizing.averageRps.toLocaleString()}</dd>
              </div>
              <div>
                <dt>peak / second</dt>
                <dd className="u-mono">{sizing.peakRps.toLocaleString()}</dd>
              </div>
              <div>
                <dt>storage a year</dt>
                <dd className="u-mono">{humanBytes(sizing.yearlyStorageBytes)}</dd>
              </div>
            </dl>
            <p className="sdesign__note">
              Arithmetic, not a model: these are your four inputs multiplied together, and you can
              check every one on paper.
            </p>
          </section>
        </div>
      )}
    </>
  );

  const analysisPane = (
    <>
      {result === null ? (
        <StateMessage
          kind="empty"
          heading="There is no design to analyse."
          next="Open a lesson with a design in it."
        />
      ) : (
        <div className="sres">
          <p className="sres__banner">
            Every figure below is <strong>modelled</strong>, not measured. Nothing observed a real
            system. Open the Assumptions tab for the list of what the model takes for granted.
          </p>

          <section className="sres__block" aria-labelledby="sres-head">
            <h3 className="sres__h" id="sres-head">
              Headline
            </h3>
            <dl className="sres__head">
              <div>
                <dt>bottleneck</dt>
                <dd>{result.bottleneck?.label ?? '—'}</dd>
              </div>
              <div>
                <dt>breaks at</dt>
                <dd>
                  <TaggedValue
                    tagged={modelled(
                      Number.isFinite(result.breakingPointRps) ? result.breakingPointRps : 0,
                      'the stated queueing model, from the service times and replica counts you set',
                    )}
                    compact
                    format={(v) => `${v.toLocaleString()} req/s`}
                  />
                </dd>
              </div>
              <div>
                <dt>path latency</dt>
                <dd>
                  {Number.isFinite(result.pathLatencyMs) ? (
                    <TaggedValue
                      tagged={modelled(
                        result.pathLatencyMs,
                        'service time plus M/M/1 queueing at the utilisation shown',
                      )}
                      compact
                      format={(v) => `${String(v)} ms`}
                    />
                  ) : (
                    <span className="sres__infinite">unbounded — something is at capacity</span>
                  )}
                </dd>
              </div>
            </dl>
          </section>

          <section className="sres__block" aria-labelledby="sres-loads">
            <h3 className="sres__h" id="sres-loads">
              Per component
            </h3>
            <ul className="sres__loads">
              {result.loads.map((l) => (
                <li className="sres__load" key={l.id} data-saturated={l.saturated}>
                  <span className="sres__label">{l.label}</span>
                  <span className="sres__util u-mono">{pct(l.utilisation)}</span>
                  <span
                    className="sres__bar"
                    aria-hidden="true"
                    style={{ ['--fill' as string]: String(Math.min(1, l.utilisation)) }}
                  />
                  <span className="sres__detail u-mono">
                    {l.rps.toLocaleString()} of {l.capacity.toLocaleString()} req/s ·{' '}
                    {Number.isFinite(l.latencyMs) ? `${String(l.latencyMs)} ms` : 'unbounded'}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {result.warnings.length > 0 && (
            <section className="sres__block" aria-labelledby="sres-warn">
              <h3 className="sres__h" id="sres-warn">
                What the model noticed
              </h3>
              <ul className="sres__warnings">
                {result.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </section>
          )}

          <p className="sres__envelope">Odyssey’s own system-design model · no real system was observed</p>
        </div>
      )}
    </>
  );

  const assumptionsPane = (
    <>
      <div className="sassume">
        <p className="sassume__intro u-measure">
          A model is only as good as what it assumes, and this one is small enough to state in
          full. Every assumption below is false of some real system — turning each into "what if
          this is not true" is the fastest way to find what the numbers are hiding.
        </p>
        <ol className="sassume__list">
          {assumptions().map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ol>
        <p className="sassume__note u-measure">
          This studio does not model failure, retries, timeouts, partitions, cold starts, data
          consistency or operational burden — and those decide most real architectures. A design
          the model rates well can still be the wrong one.
        </p>
      </div>
    </>
  );

  const panelTabs: ReadonlyArray<PanelTab> = [
    { id: 'analysis', label: 'Analysis', render: () => analysisPane },
    { id: 'assumptions', label: 'Assumptions', render: () => assumptionsPane },
  ];

  return (
    <div className="lsn sstudio" data-studio-workspace="system-design">
      <LessonLayout
        studio="system-design"
        lessonId={lesson.id}
        title={lesson.title}
        position={`Lesson ${String(index + 1)} of ${String(ORDER.length)}`}
        back={{ label: 'Problem bank', onClick: () => onLessonChange('bank') }}
        prev={prevLesson}
        next={nextLesson}
        actions={
          <Button onClick={() => setSaved('')} disabled={saved === ''}>
            Reset design
          </Button>
        }
        narrowNote="Problem holds the lesson; Design holds the design and what the model says about it."
        rightName="Design"
        narrowNoteClass="sstudio__narrow-note"
        task={task}
        reading={reading}
        right={
          <Workbench
            editor={
              <div className="lsn__tool" role="region" aria-label="Design" tabIndex={0}>
                {designPane}
              </div>
            }
            panelOpen={panelOpen}
            panelHeight={50}
            panel={<TestPanel label="Results" tabs={panelTabs} tab={panelTab} onTab={setPanelTab} summary={null} status="" open={panelOpen} onOpenChange={setPanelOpen} />}
          />
        }
        done={{
          experiment: saved !== '',
          practise: lesson.exercises.some((e) => (lessonProgress?.exercises[e.id]?.attempts.length ?? 0) > 0),
          review: lesson.exercises.every((e) => lessonProgress?.exercises[e.id]?.settled === true),
        }}
        pane={phonePane}
        onPaneChange={setPhonePane}
        tab={leftTab}
        onTabChange={setLeftTab}
      />
    </div>
  );
}
