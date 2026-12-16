import { runHttpCases, statusText, type HttpCase, type HttpOutcome } from '@odyssey/engine-http';
import { runTests, type TestCase, type TestOutcome } from '@odyssey/engine-prog';
import type { SqlEngine, WriteQueryVerdict } from '@odyssey/engine-sql';
import { verifyWriteQuery } from '@odyssey/engine-sql';
import { Button, StateMessage } from '@odyssey/ui';
import { useEffect, useState } from 'react';
import type { Work } from '../../content/project-types.js';
import { RichText } from '../../learning/RichText.js';

/**
 * The three ways a piece of project work is marked.
 *
 * They are three components rather than one because they are not three skins over the same
 * thing. An Ody milestone runs cases in the interpreter and reports pass counts; a SQL
 * milestone executes two queries against real PostgreSQL and compares result sets; an HTTP
 * milestone sends a sequence of requests to a handler and reports each exchange with its
 * status line. Collapsing them would mean inventing a shared vocabulary that lies about at
 * least two of the three.
 *
 * What they do share is the editor, the hints, and the rule that nothing is marked by looking
 * at the learner's text.
 */

export interface RunnerProps {
  readonly title: string;
  readonly goal: string;
  readonly work: Work;
  readonly hints: ReadonlyArray<string>;
  readonly explanation?: string;
  /** The stored text, if any, and how to keep it. */
  readonly value: string;
  readonly onChange: (next: string) => void;
  /** For SQL work only. Absent means there is no engine, and the runner says so. */
  readonly engine?: SqlEngine | null;
  readonly datasetId?: string;
  readonly engineGate?: React.ReactNode;
}

function Editor({
  id,
  label,
  value,
  onChange,
  rows,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows: number;
}) {
  return (
    <>
      <label className="u-visually-hidden" htmlFor={id}>
        {label}
      </label>
      <textarea
        className="pjrun__src u-mono"
        id={id}
        rows={rows}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
        }}
      />
    </>
  );
}

function Hints({ hints }: { hints: ReadonlyArray<string> }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    setShown(0);
  }, [hints]);
  return (
    <>
      {shown < hints.length && (
        <Button
          onClick={() => {
            setShown((n) => n + 1);
          }}
        >
          Hint
        </Button>
      )}
      {shown > 0 && (
        <ol className="pjrun__hints">
          {hints.slice(0, shown).map((h) => (
            <li key={h}><RichText>{h}</RichText></li>
          ))}
        </ol>
      )}
    </>
  );
}

const slug = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/* ---------------------------------------------------------------------- Ody */

function OdyRunner(props: RunnerProps & { work: Extract<Work, { engine: 'ody' }> }) {
  const [outcome, setOutcome] = useState<TestOutcome | null>(null);
  const id = `src-${slug(props.title)}`;

  useEffect(() => {
    setOutcome(null);
  }, [props.work.starter]);

  return (
    <section className="pjrun" aria-label={props.title} data-engine="ody">
      <h3 className="pjrun__title">{props.title}</h3>
      <p className="pjrun__goal u-measure"><RichText>{props.goal}</RichText></p>
      <Editor id={id} label={`Your code for ${props.title}`} value={props.value} onChange={props.onChange} rows={12} />
      <div className="pjrun__actions">
        <Button
          variant="primary"
          onClick={() => {
            setOutcome(runTests(props.value, props.work.cases));
          }}
        >
          Run the tests
        </Button>
        <Hints hints={props.hints} />
      </div>
      {outcome !== null && (
        <div className="pjrun__result" data-all={outcome.allPassed}>
          <p className="pjrun__score">
            {outcome.passed} of {outcome.total} cases pass
          </p>
          <ul className="pjrun__cases">
            {outcome.cases.map((c) => (
              <li key={c.name} data-passed={c.passed}>
                <span aria-hidden="true">{c.passed ? '✓' : '✕'}</span>
                <span className="pjrun__case-name">{c.name}</span>
                <span className="pjrun__case-state">{c.passed ? 'passed' : 'failed'}</span>
                {!c.passed && (
                  <span className="pjrun__case-detail u-mono">
                    {c.fault ?? `got ${c.actual || '(nothing)'}, wanted ${c.expected}`}
                  </span>
                )}
              </li>
            ))}
          </ul>
          {outcome.allPassed && props.explanation !== undefined && (
            <p className="pjrun__why u-measure"><RichText>{props.explanation}</RichText></p>
          )}
        </div>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------------- SQL */

function SqlRunner(props: RunnerProps & { work: Extract<Work, { engine: 'sql' }> }) {
  const [verdict, setVerdict] = useState<WriteQueryVerdict | null>(null);
  const [running, setRunning] = useState(false);
  const id = `src-${slug(props.title)}`;
  const engine = props.engine ?? null;

  useEffect(() => {
    setVerdict(null);
  }, [props.work.starter]);

  const run = async (): Promise<void> => {
    if (engine === null) return;
    setRunning(true);
    try {
      // The same verifier the SQL lessons use: both queries executed against the same real
      // PostgreSQL over the same dataset, result sets compared. No answer key of text.
      const v = await verifyWriteQuery(
        engine,
        { expectedColumns: props.work.expectColumns, expectedRowCount: null },
        props.value,
        {
          referenceSql: props.work.reference,
          ...(props.work.ordered === true ? { ordered: true } : {}),
          ...(props.datasetId === undefined ? {} : { datasetId: props.datasetId }),
        },
      );
      setVerdict(v);
    } finally {
      setRunning(false);
    }
  };

  return (
    <section className="pjrun" aria-label={props.title} data-engine="sql">
      <h3 className="pjrun__title">{props.title}</h3>
      <p className="pjrun__goal u-measure"><RichText>{props.goal}</RichText></p>
      <Editor id={id} label={`Your SQL for ${props.title}`} value={props.value} onChange={props.onChange} rows={10} />
      {engine === null ? (
        <div className="pjrun__gate">{props.engineGate}</div>
      ) : (
        <div className="pjrun__actions">
          <Button
            variant="primary"
            onClick={() => {
              void run();
            }}
            disabled={running}
          >
            {running ? 'Running…' : 'Run against the database'}
          </Button>
          <Hints hints={props.hints} />
        </div>
      )}
      {verdict !== null && (
        <div className="pjrun__result" data-all={verdict.status === 'pass'}>
          {verdict.status === 'pass' && (
            <>
              <p className="pjrun__score">
                {verdict.rowCount.toLocaleString()}{' '}
                {verdict.rowCount === 1 ? 'row' : 'rows'}, matching the reference result exactly.
              </p>
              <p className="pjrun__cols u-mono">{verdict.columns.join(' · ')}</p>
              {verdict.countDisagreement !== null && (
                <p className="pjrun__disagree u-measure">{verdict.countDisagreement}</p>
              )}
              {props.explanation !== undefined && (
                <p className="pjrun__why u-measure"><RichText>{props.explanation}</RichText></p>
              )}
            </>
          )}
          {verdict.status === 'fail' && (
            <>
              <p className="pjrun__score">{verdict.reason}</p>
              {verdict.detail !== null && <p className="pjrun__why u-measure">{verdict.detail}</p>}
            </>
          )}
          {verdict.status === 'fault' && (
            <>
              <p className="pjrun__score">The database refused that.</p>
              <p className="pjrun__fault u-mono">{verdict.message}</p>
              {verdict.remedy !== null && <p className="pjrun__why u-measure">{verdict.remedy}</p>}
            </>
          )}
        </div>
      )}
    </section>
  );
}

/* --------------------------------------------------------------------- HTTP */

function HttpRunner(props: RunnerProps & { work: Extract<Work, { engine: 'http' }> }) {
  const [outcome, setOutcome] = useState<HttpOutcome | null>(null);
  const id = `src-${slug(props.title)}`;

  useEffect(() => {
    setOutcome(null);
  }, [props.work.starter]);

  return (
    <section className="pjrun" aria-label={props.title} data-engine="http">
      <h3 className="pjrun__title">{props.title}</h3>
      <p className="pjrun__goal u-measure"><RichText>{props.goal}</RichText></p>
      <Editor id={id} label={`Your handler for ${props.title}`} value={props.value} onChange={props.onChange} rows={14} />
      <div className="pjrun__actions">
        <Button
          variant="primary"
          onClick={() => {
            setOutcome(runHttpCases(props.value, props.work.cases));
          }}
        >
          Send the requests
        </Button>
        <Hints hints={props.hints} />
      </div>
      <p className="pjrun__transport">
        Your handler really runs, and HTTP’s rules really are enforced — a status outside
        100–599 is refused, and a 204 carrying a body is refused. There is no socket, no port
        and no server: the request line and headers below are constructed by Odyssey, and are
        marked <strong>derived</strong> for that reason.
      </p>
      {outcome !== null && (
        <div className="pjrun__result" data-all={outcome.allPassed}>
          <p className="pjrun__score">
            {outcome.passed} of {outcome.total} cases pass
          </p>
          <ul className="pjrun__cases">
            {outcome.cases.map((c) => (
              <li key={c.name} data-passed={c.passed}>
                <span aria-hidden="true">{c.passed ? '✓' : '✕'}</span>
                <span className="pjrun__case-name">{c.name}</span>
                <span className="pjrun__case-state">{c.passed ? 'passed' : 'failed'}</span>
                <ol className="pjexch">
                  {c.steps.map((s, i) => (
                    <li className="pjexch__step" key={i} data-passed={s.passed}>
                      <code className="pjexch__req u-mono">
                        {s.request.method} {s.request.path}
                        {s.request.query === undefined
                          ? ''
                          : `?${Object.entries(s.request.query)
                              .map(([k, v]) => `${k}=${v}`)
                              .join('&')}`}
                      </code>
                      {s.response === null ? (
                        <span className="pjexch__fault">{s.fault ?? 'no response'}</span>
                      ) : (
                        <>
                          <code className="pjexch__status u-mono">
                            {s.response.status} {statusText(s.response.status)}
                          </code>
                          {s.response.headers.length > 0 && (
                            <code className="pjexch__headers u-mono">
                              {s.response.headers.map(([k, v]) => `${k}: ${v}`).join(' · ')}
                              <span className="pjexch__derived"> derived</span>
                            </code>
                          )}
                          {!s.passed && (
                            <span className="pjexch__want u-mono">wanted {s.expected}</span>
                          )}
                        </>
                      )}
                    </li>
                  ))}
                </ol>
              </li>
            ))}
          </ul>
          {outcome.allPassed && props.explanation !== undefined && (
            <p className="pjrun__why u-measure"><RichText>{props.explanation}</RichText></p>
          )}
        </div>
      )}
    </section>
  );
}

/* --------------------------------------------------------------- the switch */

export function Runner(props: RunnerProps) {
  if (props.work.engine === 'ody') {
    return <OdyRunner {...props} work={props.work} />;
  }
  if (props.work.engine === 'http') {
    return <HttpRunner {...props} work={props.work} />;
  }
  if (props.engine === undefined) {
    return (
      <StateMessage
        kind="empty"
        heading="This project needs the database, and this workspace has not been given one."
        next="That is a defect in the studio, not in your SQL."
      />
    );
  }
  return <SqlRunner {...props} work={props.work} />;
}
