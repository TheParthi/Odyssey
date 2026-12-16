import { Icon } from '@odyssey/ui';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import './CaseResults.css';

export type CaseStatus = 'pass' | 'wrong' | 'error' | 'limit' | 'invalid';

/** One test as the learner needs to read it: what went in, what came out, what should have. */
export interface CaseResult {
  /** The short name on the chip: "Case 1", "Your input", "Hidden 7". */
  readonly name: string;
  /** The longer title in the detail, e.g. the example's own name. */
  readonly title?: string;
  readonly status: CaseStatus;
  /** The input, one entry per field, in the problem's own order. Null when it could not be read. */
  readonly input: ReadonlyArray<{ readonly label: string; readonly value: string }> | null;
  readonly got: string | null;
  readonly expected: string | null;
  /** Why it failed, when there is no output to compare: the error, the time limit, the refusal. */
  readonly message: string | null;
  /** What the code printed itself while running this test; null when prints were not recorded for it. */
  readonly printed: string | null;
  /** What it wrote to the error stream. */
  readonly stderr: string;
  readonly ms?: number;
  /** A line under the detail, e.g. how a failing input was shrunk. */
  readonly note?: string;
}

export const STATUS_LABEL: Readonly<Record<CaseStatus, string>> = {
  pass: 'Passed',
  wrong: 'Wrong answer',
  error: 'Error',
  limit: 'Too slow',
  invalid: 'Input not accepted',
};

/** The first test that did not pass, or the first test. */
export function firstToShow(cases: ReadonlyArray<CaseResult>): number {
  const at = cases.findIndex((c) => c.status !== 'pass');
  return at < 0 ? 0 : at;
}

/**
 * The result of a run, test by test: a row of tests to pick from, and for the picked one its
 * input, the code's output beside the expected one, anything the code printed, and the error if
 * it stopped. It opens on the first test that failed.
 */
export function CaseResults({ cases, label = 'Tests' }: { cases: ReadonlyArray<CaseResult>; label?: string }) {
  const ids = useId();
  const list = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState(() => firstToShow(cases));
  const at = Math.min(picked, cases.length - 1);
  const c = cases[at];
  if (c === undefined) return null;

  function keys(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const to = ({ ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: cases.length - 1 } as Record<string, number>)[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = (to + cases.length) % cases.length;
    setPicked(next);
    list.current?.querySelector<HTMLButtonElement>(`[data-case="${String(next)}"]`)?.focus();
  }

  const failed = c.status !== 'pass';
  return (
    <div className="pcases">
      <div className="pcases__list" role="tablist" aria-label={label} ref={list}>
        {cases.map((x, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            id={`${ids}-t${String(i)}`}
            data-case={i}
            data-status={x.status}
            className="pcases__chip"
            aria-selected={i === at}
            aria-controls={`${ids}-panel`}
            tabIndex={i === at ? 0 : -1}
            onClick={() => setPicked(i)}
            onKeyDown={(e) => keys(e, i)}
          >
            <span className="pcases__mark" aria-hidden="true">
              <Icon name={x.status === 'pass' ? 'check' : 'close'} size={16} />
            </span>
            {x.name}
            <span className="u-visually-hidden">, {STATUS_LABEL[x.status]}</span>
          </button>
        ))}
      </div>

      <div className="pcases__panel" role="tabpanel" id={`${ids}-panel`} aria-labelledby={`${ids}-t${String(at)}`} tabIndex={0} data-status={c.status}>
        <p className="pcases__verdict">
          <span className="pcases__mark" aria-hidden="true">
            <Icon name={failed ? 'close' : 'check'} size={16} />
          </span>
          <strong>{STATUS_LABEL[c.status]}</strong>
          {c.title !== undefined && c.title !== '' && <span className="pcases__title">{c.title}</span>}
          {c.ms !== undefined && c.status !== 'invalid' && <span className="pcases__ms">{c.ms < 1 ? 'under 1 ms' : `${String(Math.round(c.ms))} ms`}</span>}
        </p>

        {c.message !== null && (
          <section className="pcases__block" data-tone="danger">
            <h4 className="pcases__h">{c.status === 'invalid' ? 'Why it was not run' : c.status === 'limit' ? 'What happened' : 'The error'}</h4>
            <pre className="pcases__pre">{c.message}</pre>
          </section>
        )}

        {c.input !== null && c.input.length > 0 && (
          <section className="pcases__block">
            <h4 className="pcases__h">Input</h4>
            <dl className="pcases__input">
              {c.input.map((f) => (
                <div key={f.label}>
                  <dt>{f.label}</dt>
                  <dd>
                    <pre className="pcases__pre">{f.value === '' ? '(empty)' : f.value}</pre>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {(c.got !== null || c.expected !== null) && (
          <div className="pcases__pair">
            <section className="pcases__block" data-tone={c.status === 'wrong' ? 'danger' : c.status === 'pass' ? 'success' : undefined}>
              <h4 className="pcases__h">Your output</h4>
              <pre className="pcases__pre">{c.got ?? 'No output: the code did not finish.'}</pre>
            </section>
            {c.expected !== null && (
              <section className="pcases__block">
                <h4 className="pcases__h">Expected output</h4>
                <pre className="pcases__pre">{c.expected}</pre>
              </section>
            )}
          </div>
        )}

        {c.printed !== null && (
        <section className="pcases__block">
          <h4 className="pcases__h">What your code printed</h4>
          {c.printed === '' ? <p className="pcases__none">Nothing. Print inside your code to see values here.</p> : <pre className="pcases__pre">{c.printed}</pre>}
        </section>
        )}

        {c.stderr !== '' && c.stderr.trim() !== (c.message ?? '').trim() && (
          <section className="pcases__block" data-tone="danger">
            <h4 className="pcases__h">Error output</h4>
            <pre className="pcases__pre">{c.stderr}</pre>
          </section>
        )}

        {c.note !== undefined && <p className="pcases__note">{c.note}</p>}
      </div>
    </div>
  );
}
