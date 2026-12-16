import { lessonOrder } from '@odyssey/contracts';
import {
  PRINCIPLE_NAMES,
  review,
  toCode,
  type DesignModel,
  type TypeKind,
} from '@odyssey/engine-lld';
import { Button, StateMessage } from '@odyssey/ui';
import { useEffect, useMemo, useState } from 'react';
import {
  LESSON_MODEL,
  LLD_CURRICULUM,
  type LldExercise,
} from '../../content/lld-curriculum.js';
import { useSavedText } from '../../app/useSavedDraft.js';
import { LessonLayout, NextLesson, Practice, TaskBox } from '../../learning/LessonLayout.js';
import { ReviewNote } from '../../learning/ReviewNote.js';
import { RichText } from '../../learning/RichText.js';
import { TestPanel, Workbench, type PanelTab, type PhonePane } from '../../problem/index.js';
import { DsaExerciseCard } from '../dsa/DsaExerciseCard.js';
import { useProgress } from '../sql/useProgress.js';
import './LldStudio.css';

/**
 * The Low-Level Design workspace.
 *
 * Panes: **Lesson / Model / Code / Findings**. The Code pane is *generated from the model*, not
 * typed alongside it — `phase0.5/02` lists diagram↔code consistency as M05's open risk, and the
 * answer taken here is that there is only one source, so there is nothing to drift.
 *
 * The Findings pane reports structural facts and never a score. Each finding states the count
 * it came from and is phrased as something to consider, because "is this a good design" has no
 * measurable answer and a studio that pretended otherwise would be inventing authority.
 */

const ORDER = lessonOrder(LLD_CURRICULUM);
const KINDS: ReadonlyArray<TypeKind> = ['class', 'interface', 'abstract'];

/** The learner's edited model as it was kept, or the lesson's own when there is none readable. */
function readModel(saved: string, fallback: DesignModel | null): DesignModel | null {
  if (saved === '') return fallback;
  try {
    const m = JSON.parse(saved) as DesignModel;
    return Array.isArray(m.types) ? m : fallback;
  } catch {
    return fallback;
  }
}

export function LldStudio({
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
  // The learner's changes to the model are a draft like any other: kept between visits.
  const starting = lesson === undefined ? null : (LESSON_MODEL[lesson.id] ?? null);
  const [saved, setSaved] = useSavedText(`lld-model:${lesson?.id ?? ''}`, '');
  const model = useMemo(() => readModel(saved, starting), [saved, starting]);
  const setModel = (change: (m: DesignModel | null) => DesignModel | null) => {
    const changed = change(model);
    if (changed !== null) setSaved(JSON.stringify(changed));
  };
  const [phonePane, setPhonePane] = useState<PhonePane>('problem');
  const [leftTab, setLeftTab] = useState('task');
  const [panelTab, setPanelTab] = useState('findings');
  const [panelOpen, setPanelOpen] = useState(true);

  useEffect(() => {
    setLeftTab('task');
    setPanelTab('findings');
    setPanelOpen(true);
    setPhonePane('problem');
  }, [lesson?.id]);

  useEffect(() => {
    if (lesson === undefined) return;
    record({ type: 'lesson-opened', lessonId: lesson.id, at: new Date().toISOString() });
  }, [lesson?.id, record, lesson]);

  const result = useMemo(() => (model === null ? null : review(model)), [model]);
  const code = useMemo(() => (model === null ? '' : toCode(model)), [model]);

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

  const setKind = (id: string, kind: TypeKind) =>
    setModel((m) =>
      m === null ? m : { types: m.types.map((t) => (t.id === id ? { ...t, kind } : t)) },
    );

  const toggleUnsupported = (typeId: string, methodName: string) =>
    setModel((m) =>
      m === null
        ? m
        : {
            types: m.types.map((t) =>
              t.id === typeId
                ? {
                    ...t,
                    methods: t.methods.map((x) =>
                      x.name === methodName ? { ...x, unsupported: x.unsupported !== true } : x,
                    ),
                  }
                : t,
            ),
          },
    );

  const dropField = (typeId: string, fieldName: string) =>
    setModel((m) =>
      m === null
        ? m
        : {
            types: m.types.map((t) =>
              t.id === typeId ? { ...t, fields: t.fields.filter((f) => f.name !== fieldName) } : t,
            ),
          },
    );

  const reading = (
    <article className="llesson">
      <p className="llesson__unit">{unit.title}</p>
      <h2 className="llesson__title">{lesson.title}</h2>
      {lesson.blocks.map((b, i) => (
        <p className="llesson__block u-measure" data-kind={b.kind} key={i}>
          <RichText>{b.body}</RichText>
        </p>
      ))}
      <ReviewNote of={lesson.provenance} className="llesson__prov" />
    </article>
  );

  const task = (
    <>
      <TaskBox goal={lesson.objective}>
        <p>Change the model beside this and read the findings and the code it generates, then do the exercises below. The Lesson tab explains the idea.</p>
      </TaskBox>
      <Practice>
            {lesson.exercises.map((e: LldExercise, i) => (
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
      <div className="llesson__next">
        <Button variant="quiet" onClick={() => onLessonChange('bank')}>
          Open the LLD problem bank
        </Button>
      </div>
      <ReviewNote of={lesson.provenance} className="llesson__prov" />
    </>
  );

  const modelPane = (
    <>
      {model === null ? (
        <StateMessage
          kind="empty"
          heading="This lesson has no model to edit."
          next="Open another lesson in this studio."
        />
      ) : (
        <div className="lmodel">
          <p className="lmodel__note">
            Change the model and the generated code and the findings follow. They are computed from this,
            which is why they cannot disagree with it.
          </p>
          {model.types.map((t) => (
            <section className="lmodel__type" key={t.id} aria-label={t.name}>
              <div className="lmodel__head">
                <h3 className="lmodel__name">{t.name}</h3>
                <label className="u-visually-hidden" htmlFor={`kind-${t.id}`}>
                  Kind of {t.name}
                </label>
                <select
                  className="lmodel__kind"
                  id={`kind-${t.id}`}
                  value={t.kind}
                  onChange={(e) => setKind(t.id, e.target.value as TypeKind)}
                >
                  {KINDS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>

              {t.parents.length > 0 && (
                <p className="lmodel__parents">
                  extends {t.parents.map((p) => model.types.find((x) => x.id === p)?.name ?? p).join(', ')}
                </p>
              )}

              {t.fields.length > 0 && (
                <ul className="lmodel__fields">
                  {t.fields.map((f) => (
                    <li key={f.name}>
                      <span className="u-mono">
                        {f.name}: {model.types.find((x) => x.id === f.type)?.name ?? 'value'}
                      </span>
                      <Button onClick={() => dropField(t.id, f.name)}>Remove</Button>
                    </li>
                  ))}
                </ul>
              )}

              <ul className="lmodel__methods">
                {t.methods.map((m) => (
                  <li key={m.name} data-unsupported={m.unsupported === true}>
                    <span className="u-mono">{m.name}()</span>
                    <span className="lmodel__concern">{m.concern}</span>
                    <Button onClick={() => toggleUnsupported(t.id, m.name)}>
                      {m.unsupported === true ? 'Mark supported' : 'Mark unsupported'}
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );

  const codePane = (
    <>
      {model === null ? (
        <StateMessage
          kind="empty"
          heading="There is no model to render."
          next="Open a lesson with a model in it."
        />
      ) : (
        <div className="lcode">
          <pre className="lcode__text u-mono">{code}</pre>
          <p className="lcode__note">
            Generated from the model, every time it changes. There is no second copy to fall out
            of step with the diagram — which is the usual way a design document stops being true.
          </p>
        </div>
      )}
    </>
  );

  const findingsPane = (
    <>
      {result === null ? (
        <StateMessage
          kind="empty"
          heading="There is no model to review."
          next="Open a lesson with a model in it."
        />
      ) : (
        <div className="lfind">
          {result.findings.length === 0 ? (
            <StateMessage kind="refusal" heading="Nothing to report.">
              <p>
                No class declares more than one concern, nothing depends on a concrete type,
                nothing is unsupported and there are no cycles. That is not a verdict that the
                design is good — only that none of the structural facts this studio can compute
                is unusual.
              </p>
            </StateMessage>
          ) : (
            <ul className="lfind__list">
              {result.findings.map((f, i) => (
                <li className="lfind__item" key={i}>
                  <p className="lfind__principle">{PRINCIPLE_NAMES[f.principle]}</p>
                  <p className="lfind__observed">{f.observed}</p>
                  <p className="lfind__consider">{f.consider}</p>
                </li>
              ))}
            </ul>
          )}

          <section className="lfind__block" aria-labelledby="lfind-metrics">
            <h3 className="lfind__h" id="lfind-metrics">
              The counts these came from
            </h3>
            <table className="lfind__table">
              <thead>
                <tr>
                  <th scope="col">Type</th>
                  <th scope="col">Methods</th>
                  <th scope="col">Concerns</th>
                  <th scope="col">Depends on</th>
                  <th scope="col">…concrete</th>
                </tr>
              </thead>
              <tbody>
                {result.metrics.map((m) => (
                  <tr key={m.typeId}>
                    <th scope="row">{m.name}</th>
                    <td className="u-mono">{m.methods}</td>
                    <td className="u-mono">{m.concerns}</td>
                    <td className="u-mono">{m.dependsOn}</td>
                    <td className="u-mono">{m.dependsOnConcrete}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="lfind__note">
              Every finding above is <strong>derived</strong> from these counts, which you can
              check against the model yourself. None of them is a judgement about whether the
              design is good — that part is yours.
            </p>
          </section>

          <p className="lfind__envelope">Odyssey’s design checker · structural facts only, no score</p>
        </div>
      )}
    </>
  );

  const panelTabs: ReadonlyArray<PanelTab> = [
    { id: 'findings', label: 'Findings', render: () => findingsPane },
    { id: 'code', label: 'Generated code', render: () => codePane },
  ];

  return (
    <div className="lsn lstudio" data-studio-workspace="lld">
      <LessonLayout
        studio="lld"
        lessonId={lesson.id}
        title={lesson.title}
        position={`Lesson ${String(index + 1)} of ${String(ORDER.length)}`}
        back={{ label: 'Problem bank', onClick: () => onLessonChange('bank') }}
        prev={prevLesson}
        next={nextLesson}
        actions={
          <Button onClick={() => setSaved('')} disabled={saved === ''}>
            Reset model
          </Button>
        }
        rightName="Model"
        narrowNote="Problem holds the lesson; Model holds the design, its findings and its code."
        narrowNoteClass="lstudio__narrow-note"
        task={task}
        reading={reading}
        right={
          <Workbench
            editor={
              <div className="lsn__tool" role="region" aria-label="Model" tabIndex={0}>
                {modelPane}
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
