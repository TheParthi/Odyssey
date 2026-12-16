import { Button } from '@odyssey/ui';
import type { sdInterview } from '@odyssey/engine-sysdesign';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSavedText } from '../../../app/useSavedDraft.js';
import { LANGUAGES, type LanguageId } from '../../../ide/languages.js';
import { readLanguage } from '../../../ide/languagePreference.js';
import { RichText } from '../../../learning/RichText.js';
import { useTimedLock } from '../../../practice/index.js';
import type { PracticeEvent } from '../../../problem/PracticeBench.js';
import { SolutionReveal } from '../../../problem/index.js';
import { DesignSim, type DesignOpen, type DesignSimProps } from '../../../sim/DesignSim.js';
import { tokenize } from '../../../sim/highlight.js';
import { decodeInput, encodeInput } from '../../sysdesign/bank/inputJson.js';
import { SdWorkbench } from '../../sysdesign/bank/SdWorkbench.js';
import { PartPicture } from '../canvas/PartPicture.js';
import { SOLUTIONS } from '../solution/SolutionTab.js';
import { propFor } from '../solution/solutionView.js';
import { answerText, codeView } from './codeView.js';
import { problemOf, solutionIn, solveOf, type CodeInput, type CodeTask, type Field } from './index.js';
import '../../sysdesign/bank/sdBank.css';
import './code.css';

type Prompt = sdInterview.InterviewPrompt;

const KIND: Readonly<Record<'number' | 'text' | 'texts', string>> = { number: 'a whole number', text: 'a text', texts: 'a list of texts' };
const NAME: Readonly<Record<LanguageId, string>> = { javascript: 'JavaScript', java: 'Java', cpp: 'C++', python: 'Python' };

function Fields({ fields }: { fields: ReadonlyArray<Field> }) {
  return (
    <dl className="icode__fields">
      {fields.map((f) => (
        <div key={f.name}>
          <dt>
            <code>{f.name}</code>
          </dt>
          <dd>
            <RichText>{f.what}</RichText>
            <span className="icode__kind"> ({f.kind === 'records' ? 'a list' : KIND[f.kind]})</span>
            {f.kind === 'records' && (
              <>
                . Each one has:
                <Fields fields={f.fields} />
              </>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** A setting on one line: `roads` as “Home, Main, 5 · Main, Station, 10”. */
const inWords = (v: unknown): string => (Array.isArray(v) ? v.map((x) => (typeof x === 'object' && x !== null ? Object.values(x as Record<string, unknown>).map(inWords).join(', ') : String(x))).join('; ') : String(v));

function CaseTable({ task, index }: { task: CodeTask; index: number }) {
  const c = task.cases[index]!;
  return (
    <div className="icode__case">
      <h4 className="icode__name">{c.name}</h4>
      {task.settings.length > 0 && (
        <ul className="icode__given">
          {task.settings.map((f) => (
            <li key={f.name}>
              <code>{f.name}</code>: {inWords(c.input[f.name])}
            </li>
          ))}
        </ul>
      )}
      <div className="iprompt__scroll" role="region" aria-label={`Requests and answers: ${c.name}`} tabIndex={0}>
        <table className="iprompt__table">
          <thead>
            <tr>
              <th scope="col">Request</th>
              <th scope="col">Answer</th>
            </tr>
          </thead>
          <tbody>
            {c.input.requests.map((r, i) => (
              <tr key={i}>
                <td>{task.say(r)}</td>
                <td>{answerText(c.expected[i])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>{c.why}</p>
    </div>
  );
}

/** The worked solution in any of the four languages, in plain steps and as code. */
function Solved({ task, onWatch }: { task: CodeTask; onWatch: (o: DesignOpen) => void }) {
  const [lang, setLang] = useState<LanguageId>(readLanguage);
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    setCode(null);
    void solutionIn(task.id, lang).then((s) => live && setCode(s));
    return () => {
      live = false;
    };
  }, [task, lang]);
  return (
    <>
      <ol className="iprompt__list">
        {task.steps.map((s) => (
          <li key={s}>
            <RichText>{s}</RichText>
          </li>
        ))}
      </ol>
      <div className="icode__bar">
        <label>
          <span>Language</span>
          <select value={lang} onChange={(e) => setLang(e.target.value as LanguageId)}>
            {LANGUAGES.filter((l) => l.available).map((l) => (
              <option key={l.id} value={l.id}>
                {NAME[l.id]}
              </option>
            ))}
          </select>
        </label>
        <Button variant="primary" disabled={code === null} onClick={() => code !== null && onWatch({ kind: 'solution', language: NAME[lang], source: code })}>
          Watch this code work
        </Button>
      </div>
      <pre className="icode__code" tabIndex={0} aria-label={`The solution in ${NAME[lang]}`}>
        {code === null
          ? 'Loading…'
          : code.split('\n').map((line, i) => (
              <span key={i} className="icode__line">
                {tokenize(line, lang).map((t, j) => (
                  <span key={j} data-tok={t.kind}>
                    {t.text}
                  </span>
                ))}
                {'\n'}
              </span>
            ))}
      </pre>
    </>
  );
}

/** Left side: what to write, in plain words, with hints and the solution. */
export function CodeTab({ prompt, task, attempted, onWatch }: { prompt: Prompt; task: CodeTask; attempted: boolean; onWatch: (o: DesignOpen) => void }) {
  const { locked } = useTimedLock();
  const [hints, setHints] = useState(0);
  const sol = SOLUTIONS[prompt.id]!;
  const more = task.cases.map((c, i) => [c, i] as const).filter(([c]) => c.kind !== 'example');
  return (
    <div className="icode">
      <section aria-labelledby="icode-task">
        <h3 id="icode-task" className="iprompt__h3">
          {task.title}
        </h3>
        <div className="icode__part">
          <div className="isol__pic">
            <PartPicture prop={propFor(prompt.architecture, sol, task.part)} />
          </div>
          <div>
            <p className="icode__name">The part you write: {sol.parts[task.part]!.name}</p>
            <p>{task.story}</p>
          </div>
        </div>
        <p className="iprompt__note">
          This is extra practice. Most design interviews ask for the drawing and the reasons, not for code. Some also ask you to write one small part, and this is the part they would pick.
        </p>
      </section>
      <section aria-labelledby="icode-rules">
        <h3 id="icode-rules" className="iprompt__h3">
          The rules
        </h3>
        <ol className="iprompt__list">
          {task.rules.map((r) => (
            <li key={r}>
              <RichText>{r}</RichText>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="icode-io">
        <h3 id="icode-io" className="iprompt__h3">
          What goes in, what comes out
        </h3>
        <p>
          <RichText>Your `solve` gets one `input`. In it is a list called `requests`. Work through it in order, and give back a list with one answer for each request. The editor already reads the input for you.</RichText>
        </p>
        {task.settings.length > 0 && (
          <>
            <h4 className="icode__name">Given once</h4>
            <Fields fields={task.settings} />
          </>
        )}
        <h4 className="icode__name">In every request</h4>
        <Fields fields={task.request} />
        <h4 className="icode__name">The answer ({task.answer})</h4>
        <p>
          <RichText>{task.answerWhat}</RichText>
        </p>
      </section>
      <section aria-labelledby="icode-ex">
        <h3 id="icode-ex" className="iprompt__h3">
          Examples
        </h3>
        {task.cases.map((c, i) => (c.kind === 'example' ? <CaseTable key={c.name} task={task} index={i} /> : null))}
        <details className="icode__more">
          <summary>The other {more.length} cases Submit checks</summary>
          {more.map(([c, i]) => (
            <CaseTable key={c.name} task={task} index={i} />
          ))}
        </details>
      </section>
      <section aria-labelledby="icode-hints">
        <h3 id="icode-hints" className="iprompt__h3">
          Hints
        </h3>
        {locked ? (
          <p className="iprompt__muted">Hints are hidden while a timed session runs.</p>
        ) : (
          <>
            {hints > 0 && (
              <ol className="iprompt__list">
                {task.hints.slice(0, hints).map((h) => (
                  <li key={h}>
                    <RichText>{h}</RichText>
                  </li>
                ))}
              </ol>
            )}
            {hints < task.hints.length && (
              <p>
                <Button variant="secondary" onClick={() => setHints((n) => n + 1)}>
                  Show hint {hints + 1} of {task.hints.length}
                </Button>
              </p>
            )}
          </>
        )}
      </section>
      <section aria-labelledby="icode-sol">
        <h3 id="icode-sol" className="iprompt__h3">
          The solution
        </h3>
        <SolutionReveal attempted={attempted}>{() => <Solved task={task} onWatch={onWatch} />}</SolutionReveal>
      </section>
      <section aria-labelledby="icode-real">
        <h3 id="icode-real" className="iprompt__h3">
          In a real system
        </h3>
        <p>{task.real}</p>
      </section>
    </div>
  );
}

const inputKey = (t: CodeTask) => `sd-input:${t.id}-code`;

/** Right side: the shared editor and tests, opened with this task's starter. */
export function CodeBench({ task, onAttempt }: { task: CodeTask; onAttempt: () => void }) {
  const { problem, starters } = useMemo(() => problemOf(task), [task]);
  const [text, setText] = useSavedText(inputKey(task), encodeInput(problem.sample));
  const onEvent = (e: PracticeEvent) => {
    if (e.kind === 'ran' || e.kind === 'submitted') onAttempt();
  };
  return <SdWorkbench problem={problem} input={text} onInput={setText} onEvent={onEvent} openCase={0} starters={starters} casesAre="You can read them under Examples, on the Code it tab." />;
}

/** The code at work, full screen, drawn as the part of the design it is. */
export function CodeSim({ prompt, task, open, onClose }: { prompt: Prompt; task: CodeTask; open: DesignOpen; onClose: () => void }) {
  const [text] = useSavedText(inputKey(task), '');
  const inputs = useMemo(() => {
    const cases = task.cases.map((c) => ({ name: c.name, value: c.input as unknown }));
    if (text === '') return cases;
    try {
      const own = decodeInput(text);
      const at = encodeInput(own);
      // The learner's own test input leads, unless it is one of the cases.
      const same = cases.find((c) => encodeInput(c.value) === at);
      return same === undefined ? [{ name: 'Your test input', value: own }, ...cases] : [same, ...cases.filter((c) => c !== same)];
    } catch {
      return cases;
    }
  }, [task, text]);
  const picture = useCallback<NonNullable<DesignSimProps['picture']>>(
    (input, steps, drawn, end) => {
      const sol = SOLUTIONS[prompt.id]!;
      try {
        const given = input as CodeInput;
        return codeView({ task, partName: sol.parts[task.part]!.name, prop: propFor(prompt.architecture, sol, task.part), input: given, expected: solveOf(task.id)(structuredClone(given)) }, steps, drawn, end);
      } catch {
        // A test input that is not in the task's shape: the usual picture of the variables.
        return null;
      }
    },
    [prompt, task],
  );
  return <DesignSim kind="sysdesign" id={task.id} title={task.title} open={open} inputs={inputs} picture={picture} onClose={onClose} />;
}
