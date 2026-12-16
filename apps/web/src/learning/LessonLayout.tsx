import { Button } from '@odyssey/ui';
import { useEffect, useState, type ReactNode } from 'react';
import {
  LeftTabs,
  NotesPanel,
  ProblemBar,
  ProblemLayout,
  StepIndicator,
  useProblemNote,
  type LeftTab,
  type PhonePane,
  type StepDef,
} from '../problem/index.js';
import './lesson.css';
import './reading.css';
import './instrument.css';

/**
 * The one lesson page. It is the problem page (art direction Part 2, UI standard §13) with a
 * lesson in the left half: header and primary actions, step bar, Task | Lesson | Notes on the
 * left, the studio's own instrument on the right, and Problem | Code on a phone. Every piece is
 * the shared problem component; this file only decides what goes where for a lesson.
 */
export const LESSON_STEPS = [
  { id: 'understand', label: 'Understand' },
  { id: 'experiment', label: 'Experiment' },
  { id: 'practise', label: 'Practise' },
  { id: 'review', label: 'Review' },
] as const satisfies ReadonlyArray<StepDef>;

export interface LessonNeighbour {
  readonly title: string;
  readonly open: () => void;
}

export function LessonLayout({
  studio,
  lessonId,
  title,
  position,
  back,
  prev,
  next,
  actions,
  task,
  reading,
  right,
  done,
  pane,
  onPaneChange,
  tab,
  onTabChange,
  narrowNote,
  narrowNoteClass,
  rightName = 'Code',
}: {
  /** The phone's name for the right half: "Design", "Model", "Console". */
  rightName?: string;
  /** Phones only: says that one half shows at a time (Q-G5). */
  narrowNote: string;
  narrowNoteClass: string;
  studio: 'dsa' | 'system-design' | 'lld' | 'engineering';
  lessonId: string;
  title: string;
  /** "Lesson 2 of 7". */
  position: string;
  back: { label: string; onClick: () => void };
  prev?: LessonNeighbour | undefined;
  next?: LessonNeighbour | undefined;
  /** The instrument's primary buttons; in the header, and in the dock on a phone. */
  actions?: ReactNode;
  /** The Task tab: what to do, then the exercises. */
  task: ReactNode;
  /** The Lesson tab: the explanation. */
  reading: ReactNode;
  right: ReactNode;
  /** Which steps have really happened in this lesson. */
  done: { read?: boolean; experiment: boolean; practise: boolean; review: boolean };
  pane: PhonePane;
  onPaneChange: (p: PhonePane) => void;
  tab: string;
  onTabChange: (tab: string) => void;
}) {
  const note = useProblemNote(studio, lessonId);
  const [step, setStep] = useState<string>('understand');
  const [read, setRead] = useState(false);
  useEffect(() => {
    setStep('understand');
    setRead(false);
  }, [lessonId]);

  const completed = new Set<string>([
    ...(read || done.read === true ? ['understand'] : []),
    ...(done.experiment ? ['experiment'] : []),
    ...(done.practise ? ['practise'] : []),
    ...(done.review ? ['review'] : []),
  ]);

  const selectStep = (id: string) => {
    setStep(id);
    if (id === 'experiment') onPaneChange('code');
    else {
      onTabChange(id === 'understand' ? 'lesson' : 'task');
      if (id === 'understand') setRead(true);
      onPaneChange('problem');
    }
  };

  const tabs: ReadonlyArray<LeftTab> = [
    { id: 'task', label: 'Task', render: () => <div className="lsn__tab">{task}</div> },
    { id: 'lesson', label: 'Lesson', render: () => <div className="lsn__tab">{reading}</div> },
    {
      id: 'notes',
      label: 'Notes',
      render: () => (
        <div className="lsn__tab">
          <NotesPanel text={note.note.text} onText={note.setText} save={note.save} notice={note.notice} />
        </div>
      ),
    },
  ];

  return (
    <>
    <p className={`lsn__narrow ${narrowNoteClass}`}>{narrowNote}</p>
    <ProblemLayout
      studio={studio}
      resetKey={lessonId}
      rightName={rightName}
      pane={pane}
      onPaneChange={onPaneChange}
      bar={
        <ProblemBar
          headingLevel={1}
          title={title}
          difficulty={{ tier: null, label: position }}
          back={back}
          {...(prev === undefined ? {} : { prev: { onClick: prev.open, title: prev.title } })}
          {...(next === undefined ? {} : { next: { onClick: next.open, title: next.title } })}
          {...(actions === undefined ? {} : { actions })}
        />
      }
      steps={<StepIndicator steps={LESSON_STEPS} current={step} completed={completed} onSelect={selectStep} />}
      left={
        <LeftTabs
          label="Lesson sections"
          tabs={tabs}
          value={tab}
          onChange={(t) => {
            onTabChange(t);
            if (t === 'lesson') setRead(true);
          }}
        />
      }
      right={right}
      {...(actions === undefined ? {} : { phoneDock: actions })}
    />
    </>
  );
}

/** "Your task", in the first view of every lesson. */
export function TaskBox({ goal, children }: { goal: string; children?: ReactNode }) {
  return (
    <section className="lsn__task" aria-labelledby="lsn-task-h">
      <h2 className="lsn__task-h" id="lsn-task-h">
        Your task
      </h2>
      <p className="lsn__task-goal u-measure">{goal}</p>
      {children !== undefined && <div className="lsn__task-how u-measure">{children}</div>}
    </section>
  );
}

/** The list of exercises under the task, then the way on. */
export function Practice({ children }: { children: ReactNode }) {
  return (
    <section className="lsn__practice" aria-label="Exercises">
      <h2 className="lsn__h">Practice</h2>
      <ol className="lsn__list">{children}</ol>
    </section>
  );
}

export function NextLesson({ next }: { next: LessonNeighbour | undefined }) {
  if (next === undefined) return null;
  return (
    <div className="lsn__next">
      <Button variant="primary" onClick={next.open}>
        Next: {next.title}
      </Button>
    </div>
  );
}
