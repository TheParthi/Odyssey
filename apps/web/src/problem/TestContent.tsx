import { Button, Icon, StateMessage } from '@odyssey/ui';
import { useId } from 'react';
import type { ConsoleLine } from '../ide/IdeWorkspace.js';
import type { HiddenResult, Raw, SampleResult, TestField } from './types.js';

/** The Test case tab: the problem's input fields, editable, each with its own error under it. */
export function TestCaseForm({ fields, value, onChange, errors }: { fields: ReadonlyArray<TestField>; value: Raw; onChange: (next: Raw) => void; /** Field -> error, from parsing the whole input. */ errors?: Readonly<Record<string, string>> }) {
  const ids = useId();
  return (
    <div className="pcase">
      {fields.map((f) => {
        const v = value[f.name] ?? '';
        const err = errors?.[f.name] ?? f.validate?.(v) ?? null;
        const described = err !== null || f.hint !== undefined;
        const id = `${ids}-${f.name}`;
        return (
          <div key={f.name} className="pfield">
            <label htmlFor={id} className="pfield__label">
              {f.label}
            </label>
            {f.multiline === true ? (
              <textarea
                id={id}
                className="pfield__input pfield__area u-mono"
                rows={4}
                value={v}
                spellCheck={false}
                aria-invalid={err !== null}
                {...(described ? { 'aria-describedby': `${id}-err` } : {})}
                onChange={(e) => onChange({ ...value, [f.name]: e.target.value })}
              />
            ) : (
              <input
                id={id}
                className="pfield__input u-mono"
                value={v}
                spellCheck={false}
                autoComplete="off"
                aria-invalid={err !== null}
                {...(described ? { 'aria-describedby': `${id}-err` } : {})}
                onChange={(e) => onChange({ ...value, [f.name]: e.target.value })}
              />
            )}
            {err !== null ? (
              <p id={`${id}-err`} className="pfield__err">
                {err}
              </p>
            ) : (
              f.hint !== undefined && (
                <p id={`${id}-err`} className="pfield__hint">
                  {f.hint}
                </p>
              )
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Splits on whitespace and punctuation, keeping separators, so a diff can underline whole tokens. */
export function tokens(s: string): string[] {
  return s.split(/(\s+|[,[\]{}()])/).filter((t) => t !== '');
}

/** Expected vs got, side by side, mono; tokens of `got` that differ are underlined, not only coloured. */
export function ExpectedGot({ expected, got }: { expected: string; got: string }) {
  const e = tokens(expected);
  const g = tokens(got);
  return (
    <dl className="pex__dl pdiff">
      <dt>Expected</dt>
      <dd className="u-mono">{expected}</dd>
      <dt>Got</dt>
      <dd className="u-mono">
        {g.map((t, i) =>
          t === e[i] ? (
            <span key={i}>{t}</span>
          ) : (
            <mark key={i} className="pdiff__bad">
              {t}
            </mark>
          ),
        )}
      </dd>
    </dl>
  );
}

export function SampleResults({ samples }: { samples: ReadonlyArray<SampleResult> }) {
  if (samples.length === 0) return <StateMessage kind="empty" heading="This problem has no samples" next="Use the Test case tab to try your own input." />;
  return (
    <ol className="psamples">
      {samples.map((s) => (
        <li key={s.name} className="psample" data-pass={s.pass === null ? 'none' : String(s.pass)}>
          <p className="psample__head">
            {s.pass === null ? null : <Icon name={s.pass ? 'check' : 'close'} size={16} />}
            <strong>{s.pass === null ? 'Not run' : s.pass ? 'Passed' : 'Failed'}</strong>
            <span>{s.name}</span>
          </p>
          <dl className="pex__dl">
            <dt>Input</dt>
            <dd className="u-mono">{s.input}</dd>
          </dl>
          {s.got === null ? (
            <dl className="pex__dl">
              <dt>Expected</dt>
              <dd className="u-mono">{s.expected}</dd>
            </dl>
          ) : (
            <ExpectedGot expected={s.expected} got={s.got} />
          )}
        </li>
      ))}
    </ol>
  );
}

/** Hidden tests: counts only, plus the smallest failing input. Hidden inputs are otherwise never shown. */
export function HiddenResults({ result, hiddenCount }: { result: HiddenResult | null; hiddenCount: number }) {
  if (result === null) return <StateMessage kind="empty" heading="Not submitted yet" next={`Submit to run the samples and ${String(hiddenCount)} hidden tests.`} />;
  return (
    <div className="phidden">
      <p className="phidden__count">
        <strong>
          {result.passed} of {result.total}
        </strong>{' '}
        hidden tests passed
      </p>
      {result.smallestFailing !== undefined && (
        <section>
          <h4 className="pprob__h">Smallest failing input</h4>
          <dl className="pex__dl">
            <dt>Input</dt>
            <dd className="u-mono">{result.smallestFailing.input}</dd>
          </dl>
          <ExpectedGot expected={result.smallestFailing.expected} got={result.smallestFailing.got} />
        </section>
      )}
    </div>
  );
}

export function ConsoleView({ lines, onClear }: { lines: ReadonlyArray<ConsoleLine>; onClear: () => void }) {
  if (lines.length === 0) return <p className="pconsole__empty">Nothing printed yet. Output from console.log appears here when you run.</p>;
  return (
    <div className="pconsole">
      <pre className="pconsole__out" aria-live="polite">
        {lines.map((l, i) => (
          <span key={i} className="pconsole__line" data-kind={l.kind}>
            <span className="pconsole__stream">{l.kind}</span>
            {l.text}
            {'\n'}
          </span>
        ))}
      </pre>
      <Button variant="quiet" onClick={onClear}>
        Clear console
      </Button>
    </div>
  );
}
