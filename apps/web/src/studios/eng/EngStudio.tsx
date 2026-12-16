import { lessonOrder } from '@odyssey/contracts';
import { runGit, type GitSession } from '@odyssey/engine-git';
import { Button, StateMessage } from '@odyssey/ui';
import { useEffect, useMemo, useState } from 'react';
import {
  ENG_CURRICULUM,
  LESSON_SCRIPT,
  NOT_IMPLEMENTED,
  type EngExercise,
} from '../../content/eng-curriculum.js';
import { CodeEditor } from '../../ide/CodeEditor.js';
import { LessonLayout, NextLesson, Practice, TaskBox } from '../../learning/LessonLayout.js';
import { ReviewNote } from '../../learning/ReviewNote.js';
import { RichText } from '../../learning/RichText.js';
import { TestPanel, Workbench, type PanelTab, type PhonePane } from '../../problem/index.js';
import { DsaExerciseCard } from '../dsa/DsaExerciseCard.js';
import { useSavedText } from '../../app/useSavedDraft.js';
import { useProgress } from '../sql/useProgress.js';
import './EngStudio.css';

/**
 * The Engineering Practice lesson workspace, on the shared lesson page.
 *
 * The editor holds a command script rather than a program, because the thing being learned is a
 * sequence of commands and their effects. Under it: the transcript of the run, the repository
 * those commands produced, and what this module deliberately does not cover.
 *
 * The Git commands execute against a real object model (`@odyssey/engine-git`), so a conflict
 * here is produced by a three-way merge rather than scripted by the lesson. The studio says
 * repeatedly that this is Git's *model* and not Git.
 */

const ORDER = lessonOrder(ENG_CURRICULUM);

export function EngStudio({
  lessonId,
  onLessonChange,
}: {
  lessonId: string | null;
  onLessonChange: (lessonId: string) => void;
}) {
  const current = ORDER.find(({ lesson: l }) => l.id === lessonId) ?? ORDER[0];
  const lesson = current?.lesson;
  const unit = current?.unit;
  const script = lesson === undefined ? '' : (LESSON_SCRIPT[lesson.id] ?? '');

  const { progress, record } = useProgress();
  const [source, setSource] = useSavedText(`eng-script:${lesson?.id ?? ''}`, script);
  const [session, setSession] = useState<GitSession | null>(null);
  const [phonePane, setPhonePane] = useState<PhonePane>('problem');
  const [leftTab, setLeftTab] = useState('task');
  const [panelTab, setPanelTab] = useState('transcript');
  const [panelOpen, setPanelOpen] = useState(true);

  useEffect(() => {
    setSession(null);
    setLeftTab('task');
    setPanelTab('transcript');
    setPanelOpen(true);
    setPhonePane('problem');
  }, [lesson?.id, script]);

  useEffect(() => {
    if (lesson === undefined) return;
    record({ type: 'lesson-opened', lessonId: lesson.id, at: new Date().toISOString() });
  }, [lesson?.id, record, lesson]);

  const hasConsole = script.length > 0;
  const lessonProgress = lesson === undefined ? undefined : progress.lessons[lesson.id];
  const index = ORDER.findIndex(({ lesson: l }) => l.id === lesson?.id);
  const next = index >= 0 ? ORDER[index + 1] : undefined;

  const failed = useMemo(
    () => session?.outcomes.find((o) => !o.ok) ?? null,
    [session],
  );

  function doRun() {
    // The model is pure and fast, so there is no worker here and the studio does not pretend
    // otherwise: a few hundred commands against an in-memory graph is microseconds of work.
    setSession(runGit(source));
    setPanelTab('transcript');
    setPanelOpen(true);
    setPhonePane('code');
    if (lesson !== undefined) {
      record({ type: 'query-executed', lessonId: lesson.id, at: new Date().toISOString() });
    }
  }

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

  const reading = (
    <article className="elesson">
      <p className="elesson__unit">{unit.title}</p>
      <h2 className="elesson__title">{lesson.title}</h2>
      {lesson.blocks.map((b, i) => (
        <p className="elesson__block u-measure" data-kind={b.kind} key={i}>
          <RichText>{b.body}</RichText>
        </p>
      ))}
      <ReviewNote of={lesson.provenance} className="elesson__prov" />
    </article>
  );

  const task = (
    <>
      <TaskBox goal={lesson.objective}>
        <p>{hasConsole ? 'Run the commands in the editor, read what they did to the repository, then do the exercises below.' : 'Read the lesson, then do the exercises below.'} The Lesson tab explains the idea.</p>
      </TaskBox>
      <Practice>
            {lesson.exercises.map((e: EngExercise, i) => (
              <DsaExerciseCard
                key={e.id}
                exercise={e}
                index={i}
                structure="array"
                progress={lessonProgress?.exercises[e.id]}
                engineHasRun={session !== null}
                verdict={undefined}
                onAttempt={(result) =>
                  record({
                    type: 'attempt',
                    lessonId: lesson.id,
                    exerciseId: e.id,
                    result,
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
                    afterExecution: session !== null,
                    at: new Date().toISOString(),
                  })
                }
                onVerify={() => {
                  /* This studio has no write-operations exercises; nothing to verify. */
                }}
              />
            ))}
      </Practice>
      <NextLesson next={nextLesson} />
      <ReviewNote of={lesson.provenance} className="elesson__prov" />
    </>
  );

  const editor = !hasConsole ? (
    <div className="lsn__tool">
      <StateMessage
        kind="empty"
        heading="This lesson has no console."
        next="Read the lesson and answer its exercises; the version-control lessons are the ones with a repository to drive."
      />
    </div>
  ) : (
    <div className="lsn__editor">
      <div className="lsn__target">
        <p className="lsn__target-name">Commands</p>
      </div>
      <CodeEditor key={lesson.id} value={source} onChange={setSource} language="plain" label="Commands, one per line" onRun={doRun} />
      <p className="lsn__hint">
        One command per line, run in order from an empty repository. Lines starting with # are
        notes. The git prefix is optional. Press Ctrl+Enter to run; press Escape then Tab to leave
        the editor.
      </p>
    </div>
  );

  const transcriptPane = (
    <div className="econ">
      {session === null && (
        <StateMessage kind="empty" heading="Nothing has been run yet." next="Press Run to execute the commands." />
      )}
          {session !== null && (
            <ol className="econ__log" aria-label="Command transcript">
              {session.outcomes.map((o, i) => (
                <li className="econ__entry" key={i} data-ok={o.ok}>
                  <p className="econ__cmd u-mono">
                    <span className="econ__prompt" aria-hidden="true">
                      $
                    </span>{' '}
                    {o.command}
                  </p>
                  <pre className="econ__out u-mono">{o.lines.join('\n')}</pre>
                  {o.remedy !== null && <p className="econ__remedy">{o.remedy}</p>}
                </li>
              ))}
            </ol>
          )}

          {failed !== null && (
            <StateMessage
              kind="fault"
              heading={`\`${failed.command}\` did not run.`}
              next={failed.remedy ?? 'Fix the command and run the script again.'}
            >
              <p>
                Everything after it was skipped, as a shell script would skip it — reporting later
                commands against a state you did not intend would be worse than stopping.
              </p>
            </StateMessage>
          )}
    </div>
  );

  const repoPane = (
    <>
      {session === null ? (
        <StateMessage
          kind="empty"
          heading="Nothing has been run yet."
          next="Press Run to execute the commands and build a repository."
        />
      ) : (
        <div className="erepo">
          <section className="erepo__block" aria-labelledby="erepo-branches">
            <h3 className="erepo__h" id="erepo-branches">
              Branches
            </h3>
            <ul className="erepo__branches">
              {session.branches.map(([name, at]) => (
                <li key={name} data-head={name === session.head}>
                  <span className="u-mono">{name}</span>
                  <span className="erepo__at u-mono">{at.slice(0, 7)}</span>
                  {name === session.head && <span className="erepo__head">HEAD</span>}
                </li>
              ))}
            </ul>
          </section>

          <section className="erepo__block" aria-labelledby="erepo-log">
            <h3 className="erepo__h" id="erepo-log">
              Commits, newest first
            </h3>
            {session.log.length === 0 ? (
              <p className="erepo__empty">No commits yet.</p>
            ) : (
              <ol className="erepo__log">
                {session.log.map((c) => (
                  <li className="erepo__commit" key={c.id} data-merge={c.parents.length > 1}>
                    <span className="erepo__id u-mono">{c.id}</span>
                    <span className="erepo__msg">{c.message}</span>
                    <span className="erepo__parents u-mono">
                      {c.parents.length === 0
                        ? 'root'
                        : c.parents.length === 1
                          ? `parent ${c.parents[0]?.slice(0, 7) ?? ''}`
                          : `merge of ${c.parents.map((p) => p.slice(0, 7)).join(' + ')}`}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {session.conflicts.length > 0 && (
            <section className="erepo__block" aria-labelledby="erepo-conflicts">
              <h3 className="erepo__h" id="erepo-conflicts">
                Unresolved conflicts
              </h3>
              <p className="erepo__note">
                The merge base is the version both branches started from. It is not written into
                the file, which is most of why conflicts are confusing — so it is shown here.
              </p>
              {session.conflicts.map((c) => (
                <dl className="erepo__conflict" key={c.path}>
                  <div>
                    <dt>file</dt>
                    <dd className="u-mono">{c.path}</dd>
                  </div>
                  <div>
                    <dt>base</dt>
                    <dd className="u-mono">{c.base ?? '(did not exist)'}</dd>
                  </div>
                  <div>
                    <dt>ours</dt>
                    <dd className="u-mono">{c.ours}</dd>
                  </div>
                  <div>
                    <dt>theirs</dt>
                    <dd className="u-mono">{c.theirs}</dd>
                  </div>
                </dl>
              ))}
            </section>
          )}

          <section className="erepo__block" aria-labelledby="erepo-files">
            <h3 className="erepo__h" id="erepo-files">
              Working tree
            </h3>
            {session.files.length === 0 ? (
              <p className="erepo__empty">No files yet.</p>
            ) : (
              <dl className="erepo__files">
                {session.files.map(([path, content]) => (
                  <div key={path}>
                    <dt className="u-mono">{path}</dt>
                    <dd>
                      <pre className="u-mono">{content}</pre>
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <p className="erepo__envelope">
            Odyssey’s model of Git, not Git: no remotes, no packfiles, no rename detection, and the identifiers are a short content digest rather than SHA-1.
          </p>
        </div>
      )}
    </>
  );

  const scopePane = (
    <>
      <div className="escope">
        <p className="escope__intro u-measure">
          This studio covers the topics listed first. The rest need infrastructure Odyssey does not
          have and age faster than anything else here, so they are listed rather than quietly
          omitted.
        </p>
        <h3 className="escope__h">Implemented</h3>
        <ul className="escope__list">
          <li>Git — the index, branches, and real three-way merge conflicts</li>
          <li>Debugging — a procedure, worked from stack traces and reproductions</li>
          <li>Testing — what a test is evidence of</li>
          <li>HTTP and APIs — methods, status codes, and what they promise</li>
          <li>Authentication, authorisation and input handling</li>
        </ul>
        <h3 className="escope__h">Not implemented, and not claimed</h3>
        <ul className="escope__list" data-absent="true">
          {NOT_IMPLEMENTED.map(([topic]) => (
            <li key={topic}>
              <span>{topic}</span>
              {/* The curriculum records why in the project's own words; a learner needs only the fact. */}
              <span className="escope__why">Not built yet</span>
            </li>
          ))}
        </ul>
        <p className="escope__note u-measure">
          A learner who finishes these seven lessons has covered version control, debugging,
          testing and the basics of web APIs and security. They have not covered building,
          shipping or operating software, and should not leave thinking otherwise.
        </p>
      </div>
    </>
  );

  const panelTabs: ReadonlyArray<PanelTab> = [
    ...(hasConsole
      ? [
          { id: 'transcript', label: 'Transcript', render: () => transcriptPane },
          { id: 'repo', label: 'Repository', render: () => repoPane },
        ]
      : []),
    { id: 'scope', label: 'Scope', render: () => scopePane },
  ];
  const shownTab = panelTabs.some((t) => t.id === panelTab) ? panelTab : 'scope';

  const runButton = hasConsole ? (
    <Button variant="primary" onClick={doRun}>
      Run
    </Button>
  ) : undefined;

  return (
    <div className="lsn estudio" data-studio-workspace="engineering">
      <LessonLayout
        studio="engineering"
        lessonId={lesson.id}
        title={lesson.title}
        position={`Lesson ${String(index + 1)} of ${String(ORDER.length)}`}
        back={{ label: 'Studios', onClick: () => (location.hash = '#/') }}
        prev={prevLesson}
        next={nextLesson}
        actions={runButton}
        rightName="Console"
        narrowNote="Problem holds the lesson; Console holds your commands and the repository they build."
        narrowNoteClass="estudio__narrow-note"
        task={task}
        reading={reading}
        right={
          <Workbench
            editor={editor}
            panelOpen={panelOpen}
            panelHeight={55}
            panel={<TestPanel label="Results" tabs={panelTabs} tab={shownTab} onTab={setPanelTab} summary={null} status={hasConsole ? (session === null ? 'Not run yet' : failed === null ? 'Ran' : 'A command failed') : ''} open={panelOpen} onOpenChange={setPanelOpen} />}
          />
        }
        done={{
          experiment: session !== null,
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
