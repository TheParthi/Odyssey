import { StudioHeader } from '../../practice/StudioHeader.js';
import { Button, Panel, Select, StateMessage } from '@odyssey/ui';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { HAS_SERVER } from '../../account/apiBase.js';
import { onOutsideChange } from '../../account/sync/status.js';
import {
  EVALUATION_GATE,
  PLANNED_PROJECTS,
  PROJECTS,
  PROJECTS_CONTENT_VERSION,
  type Project,
} from '../../content/projects.js';
import { ReviewNote } from '../../learning/ReviewNote.js';
import { RichText } from '../../learning/RichText.js';
import { EngineGate } from '../sql/EngineGate.js';
import { useEngine } from '../sql/useEngine.js';
import { Runner } from './runners.js';
import {
  MAX_JOURNAL_CHARS,
  readJournal,
  readWork,
  PROJECT_KEYS,
  saveJournal,
  saveWork,
  workKey,
  type WorkText,
} from './workStore.js';
import './ProjectStudio.css';

/**
 * The Project Engineering Lab (M10).
 *
 * This is not a studio with lessons; it is a **workspace for one long piece of work**, and its
 * shape comes from `phase0.5/04-project-engineering-lab.md`: the twelve-part structure,
 * milestones that are vertical slices, a decision journal, an injected defect and a change
 * request chosen to interact with the decisions already recorded.
 *
 * The journal is the module's core mechanic, and what makes it work is **ordering**: a decision
 * is recorded at part 3 or 4, and its consequence is revealed at part 9 against the choice the
 * learner already made. Showing the consequence earlier would turn a trade-off into a quiz.
 *
 * Three projects, three engines. Picking one changes what the Build, Debug and Change stages
 * run against — Ody, real PostgreSQL, or a request handler held to HTTP's rules — and the
 * runner says which. The journal is per project, so switching does not mix them up.
 */

type Stage = 'brief' | 'build' | 'journal' | 'debug' | 'change' | 'review';

const STAGES: ReadonlyArray<{ id: Stage; label: string }> = [
  { id: 'brief', label: 'Brief' },
  { id: 'build', label: 'Build' },
  { id: 'journal', label: 'Journal' },
  { id: 'debug', label: 'Debug' },
  { id: 'change', label: 'Change' },
  { id: 'review', label: 'Review' },
];

const ENGINE_LABEL: Readonly<Record<Project['engine'], string>> = {
  ody: 'Ody 1, in this page',
  sql: 'Real PostgreSQL, in this page',
  http: 'Your handler, held to HTTP’s rules',
};

/** The one place that decides what a stored editor is called. Used by the save and the read. */
const slotFor = (stage: Stage, item: string): string => `${stage}:${item}`;

export function ProjectStudio() {
  const [projectId, setProjectId] = useState<string>(PROJECTS[0]?.id ?? '');
  const project = useMemo(
    () => PROJECTS.find((p) => p.id === projectId) ?? PROJECTS[0],
    [projectId],
  );
  const [stage, setStage] = useState<Stage>('brief');
  const [journal, setJournal] = useState<WorkText>({});
  const [work, setWork] = useState<WorkText>({});
  const [storage, setStorage] = useState<{ kind: 'fine' } | { kind: 'warn'; detail: string }>({
    kind: 'fine',
  });
  const [revealed, setRevealed] = useState(false);

  // The SQL engine is shared with SQL Studio — one per page, see `engineHost.ts`. Asked for
  // only by a project that needs it; an Ody or HTTP project never touches it.
  const sql = useEngine();
  const needsSql = project?.engine === 'sql';

  useEffect(() => {
    const j = readJournal();
    const w = readWork();
    if (j.kind === 'ok') setJournal(j.value);
    if (w.kind === 'ok') setWork(w.value);
    const bad = [j, w].find(
      (d): d is Extract<typeof d, { kind: 'malformed' | 'unavailable' }> =>
        d.kind === 'malformed' || d.kind === 'unavailable',
    );
    if (bad !== undefined) {
      setStorage({
        kind: 'warn',
        detail:
          bad.kind === 'malformed'
            ? `${bad.detail} Your earlier work has been left in the browser untouched, and this session starts from the project's own starting point.`
            : `${bad.detail} Work in this session will not survive a reload.`,
      });
    }
  }, []);

  // Both maps are written back whole, so entries that arrived from elsewhere must be in hand first.
  useEffect(
    () =>
      onOutsideChange(
        (k) => PROJECT_KEYS.includes(k),
        () => {
          const j = readJournal();
          const w = readWork();
          // Gone counts too: it was deleted, and must not be written back from memory.
          if (j.kind === 'ok' || j.kind === 'absent') setJournal(j.kind === 'ok' ? j.value : {});
          if (w.kind === 'ok' || w.kind === 'absent') setWork(w.kind === 'ok' ? w.value : {});
        },
      ),
    [],
  );

  // Switching project resets the stage and the reveal, because part 9's consequence belongs
  // to the decisions of the project it was recorded against.
  useEffect(() => {
    setStage('brief');
    setRevealed(false);
  }, [projectId]);

  const decide = useCallback(
    (id: string, option: string) => {
      if (project === undefined) return;
      const key = `${project.id}/${id}`;
      const next = { ...journal, [key]: option.slice(0, MAX_JOURNAL_CHARS) };
      setJournal(next);
      if (saveJournal(next) === 'refused') {
        setStorage({
          kind: 'warn',
          detail:
            'This browser refused to store that, so the journal holds for this session only. ' +
            'Nothing here claims it was saved.',
        });
      }
    },
    [journal, project],
  );

  const editorFor = useCallback(
    (slot: string, starter: string) => {
      if (project === undefined) return { value: starter, onChange: () => undefined };
      const key = workKey(project.id, slot);
      return {
        value: work[key] ?? starter,
        onChange: (next: string): void => {
          const updated = { ...work, [key]: next };
          setWork(updated);
          if (saveWork(updated) === 'refused') {
            setStorage({
              kind: 'warn',
              detail:
                'This browser refused to store your work, so it holds for this session only. ' +
                'Copy anything you want to keep.',
            });
          }
        },
      };
    },
    [project, work],
  );

  if (project === undefined) {
    return (
      <StateMessage
        kind="empty"
        heading="No project is implemented yet."
        next="This workspace is where M10's projects will appear."
      />
    );
  }

  const engine = needsSql && sql.state.kind === 'ready' ? sql.state.engine : null;
  const gate = needsSql ? (
    sql.needsConsent ? (
      <EngineGate
        posture={sql.posture}
        reading={sql.reading}
        onAccept={() => {
          sql.grant();
          void sql.request();
        }}
        onDecline={() => undefined}
      />
    ) : (
      <div className="pjengine">
        <p className="pjengine__note u-measure">
          This project runs your SQL against a real PostgreSQL inside this page, over the
          <strong> library-v1</strong> dataset — 1,200 books, 400 members, 3,000 loans. The
          engine has to start before anything can run, and nothing here will invent rows while
          it has not.
        </p>
        <Button
          variant="primary"
          onClick={() => {
            void sql.request();
          }}
        >
          Start the database
        </Button>
        {sql.state.kind === 'absent' && sql.state.reason.kind === 'loading' && (
          <p className="pjengine__loading">Starting the database…</p>
        )}
        {sql.state.kind === 'absent' && sql.state.reason.kind === 'failed' && (
          <p className="pjengine__failed">{sql.state.reason.detail}</p>
        )}
      </div>
    )
  ) : null;

  const common = { engine, ...(project.datasetId === undefined ? {} : { datasetId: project.datasetId }), engineGate: gate };

  const byStage: Readonly<Record<Stage, React.ReactNode>> = {
    brief: <Brief project={project} />,
    build: <Build project={project} editorFor={editorFor} common={common} />,
    journal: (
      <JournalPane project={project} journal={journal} revealed={revealed} onDecide={decide} />
    ),
    debug: <Debug project={project} editorFor={editorFor} common={common} />,
    change: (
      <Change
        project={project}
        journal={journal}
        onReveal={() => {
          setRevealed(true);
        }}
        revealed={revealed}
        editorFor={editorFor}
        common={common}
      />
    ),
    review: <ReviewPane project={project} />,
  };

  return (
    <div
      className="pjstudio"
      data-studio-workspace="projects"
      data-active-stage={stage}
      data-project={project.id}
      data-engine={project.engine}
    >
      {/* The brief is the Lab's landing page and carries the full head; a working stage keeps one line. */}
      {stage === 'brief' && (
        <p className="pjstudio__mark">
          <span>Project Lab</span>
          <span>
            {PROJECTS.length} built, {PLANNED_PROJECTS.length} behind the gate
          </span>
          <span>Six stages, in order</span>
        </p>
      )}
      <StudioHeader compact={stage !== 'brief'} studio="projects" title="Project Lab" lede="Build something end to end: a brief, your own files, the tests that judge it, and a decision journal." />
      <div className="pjstudio__head">
        <Select
          label="Project"
          value={project.id}
          options={PROJECTS.map((p) => ({
            value: p.id,
            label: `${String(p.number)}. ${p.title}`,
          }))}
          onChange={(v) => {
            setProjectId(v);
          }}
        />
        <p className="pjstudio__engine">
          Marked by: <strong>{ENGINE_LABEL[project.engine]}</strong>
        </p>
      </div>

      {storage.kind === 'warn' && (
        <p className="pjstudio__storage-warn" role="status">
          {storage.detail}
        </p>
      )}

      <div className="pjstudio__tabs" role="tablist" aria-label="Project stages">
        {STAGES.map((s, i) => (
          <button
            className="pjstudio__tab"
            key={s.id}
            role="tab"
            type="button"
            id={`pjtab-${s.id}`}
            aria-selected={stage === s.id}
            aria-controls={`pjpane-${s.id}`}
            tabIndex={stage === s.id ? 0 : -1}
            onClick={() => {
              setStage(s.id);
            }}
          >
            <span className="pjstudio__tab-n" aria-hidden="true">
              {String(i + 1).padStart(2, '0')}
            </span>
            {s.label}
          </button>
        ))}
      </div>
      <div
        className="pjstudio__body"
        id={`pjpane-${stage}`}
        role="tabpanel"
        aria-labelledby={`pjtab-${stage}`}
      >
        {byStage[stage]}
      </div>
    </div>
  );
}

type EditorFor = (slot: string, starter: string) => {
  value: string;
  onChange: (next: string) => void;
};

interface Common {
  engine: import('@odyssey/engine-sql').SqlEngine | null;
  datasetId?: string;
  engineGate: React.ReactNode;
}

/* ------------------------------------------------------------------- brief */

function Brief({ project }: { project: Project }) {
  return (
    <Panel title={`Project ${String(project.number)} — ${project.title}`} scroll>
      <div className="pjbrief">
        <p className="pjbrief__summary u-measure">{project.summary}</p>
        <p className="pjbrief__depends">Builds on: {project.dependsOn}</p>

        <h3 className="pjbrief__h">The twelve parts</h3>
        <ol className="pjbrief__parts">
          {project.parts.map((p) => (
            <li className="pjbrief__part" key={p.n} data-status={p.status}>
              <p className="pjbrief__part-title">
                <span className="pjbrief__n u-mono">{p.n}</span> {p.title}
                {p.status === 'not-implementable' && (
                  <span className="pjbrief__absent">not implemented</span>
                )}
              </p>
              <p className="pjbrief__part-body u-measure">
                <RichText>{p.body}</RichText>
              </p>
              {p.absent !== undefined && <p className="pjbrief__why u-measure">{p.absent}</p>}
            </li>
          ))}
        </ol>

        <h3 className="pjbrief__h">The evaluation gate, before project four</h3>
        <p className="pjbrief__note u-measure">
          Ten projects were specified and three are built. The gate below sits between the third
          and the fourth and is part of the Project Lab’s design: the point of building two or three
          first is to find out whether this structure teaches anything before another seven are
          written to the same pattern. None of its three questions can be answered by writing
          code — each needs a learner who has finished a project — so all three are open.
        </p>
        <ul className="pjbrief__gate">
          {EVALUATION_GATE.map((g) => (
            <li key={g.id}>
              <span className="pjbrief__gid u-mono">{g.id}</span>
              <span className="pjbrief__gq">{g.question}</span>
              <span className="pjbrief__gev">Needs: {g.evidenceNeeded}</span>
            </li>
          ))}
        </ul>

        <h3 className="pjbrief__h">Behind the gate</h3>
        <ul className="pjbrief__planned">
          {PLANNED_PROJECTS.map((p) => (
            <li key={p.number}>
              <span className="pjbrief__pnum u-mono">{p.number}</span>
              <span className="pjbrief__ptitle">{p.title}</span>
              <span className="pjbrief__pwhy">{p.why}</span>
            </li>
          ))}
        </ul>

        <ReviewNote of={project.provenance} className="pjbrief__prov" />
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------- build */

function Build({
  project,
  editorFor,
  common,
}: {
  project: Project;
  editorFor: EditorFor;
  common: Common;
}) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    setAt(0);
  }, [project.id]);
  const milestone = project.milestones[at];
  return (
    <Panel title="Build" scroll>
      <div className="pjbuild">
        <nav className="pjbuild__nav" aria-label="Milestones">
          {project.milestones.map((ms, i) => (
            <button
              key={ms.id}
              type="button"
              className="pjbuild__step"
              aria-current={i === at ? 'step' : undefined}
              onClick={() => {
                setAt(i);
              }}
            >
              <span className="u-mono">{i + 1}</span> {ms.title}
            </button>
          ))}
        </nav>
        <p className="pjbuild__note u-measure">
          Each milestone is a vertical slice: it works on its own, and it is tested before the
          next one starts. The tests run your work — a slice that does not pass is not done.
          What you type is kept in this browser, so you can come back to it.
        </p>
        {milestone === undefined ? null : (
          <Runner
            {...common}
            title={`Milestone ${String(at + 1)}: ${milestone.title}`}
            goal={milestone.goal}
            work={milestone}
            hints={milestone.hints}
            {...editorFor(slotFor('build', milestone.id), milestone.starter)}
          />
        )}
      </div>
    </Panel>
  );
}

/* ----------------------------------------------------------------- journal */

function JournalPane({
  project,
  journal,
  revealed,
  onDecide,
}: {
  project: Project;
  journal: WorkText;
  revealed: boolean;
  onDecide: (id: string, option: string) => void;
}) {
  return (
    <Panel title="Decision journal" scroll>
      <div className="pjjournal">
        <p className="pjjournal__intro u-measure">
          Record what you chose and why, before you build. The change request in the Change stage
          is chosen to interact with these, and the consequence is revealed there — not here.
          Nothing is marked right or wrong.
        </p>
        {project.decisions.map((d) => {
          const chosen = journal[`${project.id}/${d.id}`];
          return (
            <section className="pjjournal__item" key={d.id} aria-label={d.question}>
              <p className="pjjournal__at">{d.at}</p>
              <p className="pjjournal__q">{d.question}</p>
              <div className="pjjournal__options">
                {d.options.map((o) => (
                  <label className="pjjournal__option" key={o}>
                    <input
                      type="radio"
                      name={`${project.id}-${d.id}`}
                      checked={chosen === o}
                      onChange={() => {
                        onDecide(d.id, o);
                      }}
                    />
                    <span>{o}</span>
                  </label>
                ))}
              </div>
              {chosen !== undefined && (
                <p className="pjjournal__recorded">
                  Recorded. The consequence appears in the Change stage.
                </p>
              )}
              {revealed && chosen !== undefined && (
                <p className="pjjournal__consequence u-measure"><RichText>{d.consequence[chosen] ?? ''}</RichText></p>
              )}
            </section>
          );
        })}
        <p className="pjjournal__storage">
          {HAS_SERVER ? 'Saved to your account' : 'Kept in this browser only'}, like the rest of your work. The dashboard’s data controls
          export it and delete it.
        </p>
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------- debug */

function Debug({
  project,
  editorFor,
  common,
}: {
  project: Project;
  editorFor: EditorFor;
  common: Common;
}) {
  return (
    <Panel title="Debugging scenario" scroll>
      <div className="pjdebug">
        <p className="pjdebug__symptom u-measure">
          <strong>Reported symptom.</strong> <RichText>{project.defect.symptom}</RichText>
        </p>
        <p className="pjdebug__note u-measure">
          Reproduce it before you change anything. What is below is the reproduction; run it
          first and read what actually happened.
        </p>
        <Runner
          {...common}
          title="Find and fix it"
          goal="Make it right without changing what it is for."
          work={project.defect}
          hints={project.defect.hints}
          explanation={project.defect.explanation}
          {...editorFor(slotFor('debug', project.id), project.defect.starter)}
        />
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ change */

function Change({
  project,
  journal,
  revealed,
  onReveal,
  editorFor,
  common,
}: {
  project: Project;
  journal: WorkText;
  revealed: boolean;
  onReveal: () => void;
  editorFor: EditorFor;
  common: Common;
}) {
  const recorded = useMemo(
    () => project.decisions.filter((d) => journal[`${project.id}/${d.id}`] !== undefined),
    [project, journal],
  );

  return (
    <Panel title="Change request" scroll>
      <div className="pjchange">
        <p className="pjchange__request u-measure">
          <strong>From the user.</strong> <RichText>{project.change.request}</RichText>
        </p>

        {recorded.length === 0 ? (
          <StateMessage
            kind="empty"
            heading="No decisions recorded yet."
            next="Open the Journal stage and record your choices, then come back here."
          >
            <p>
              The point of this stage is to see what an earlier decision cost, and that needs the
              decision to have come first.
            </p>
          </StateMessage>
        ) : !revealed ? (
          <div className="pjchange__reveal">
            <p className="u-measure">
              You recorded {recorded.length} decision{recorded.length === 1 ? '' : 's'}. Try the
              change first, then see what each one cost.
            </p>
            <Button onClick={onReveal}>Show what my decisions cost</Button>
          </div>
        ) : (
          <ul className="pjchange__consequences">
            {recorded.map((d) => {
              const chosen = journal[`${project.id}/${d.id}`] ?? '';
              return (
                <li key={d.id}>
                  <p className="pjchange__choice">
                    {d.question} — <strong>{chosen}</strong>
                  </p>
                  <p className="pjchange__cost u-measure"><RichText>{d.consequence[chosen] ?? ''}</RichText></p>
                </li>
              );
            })}
          </ul>
        )}

        <Runner
          {...common}
          title="Make the change"
          goal="Deliver what was asked without breaking what already worked."
          work={project.change}
          hints={project.change.hints}
          {...editorFor(slotFor('change', project.id), project.change.starter)}
        />
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ review */

function ReviewPane({ project }: { project: Project }) {
  return (
    <Panel title="Quality review" scroll>
      <div className="pjreview">
        <p className="pjreview__intro u-measure">
          Answer these against the work you actually did. Nothing is scored — a checklist you
          answer honestly is worth more than one you pass.
        </p>
        <ul className="pjreview__list">
          {project.review.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ul>
        <p className="pjreview__envelope">
          {`Odyssey project lab · content ${PROJECTS_CONTENT_VERSION} · ${ENGINE_LABEL[project.engine]}`}
        </p>
      </div>
    </Panel>
  );
}
