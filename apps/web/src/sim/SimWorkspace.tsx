import { traceAlgorithm, traceApproach, type AlgorithmDef } from '@odyssey/engine-dsa/algo';
import { Button, StateMessage } from '@odyssey/ui';
import { createContext, useEffect, useMemo, useRef, useState } from 'react';
import type { SimLang } from './model.js';
import { loadRefs, type RefKey, type RefSet } from './refSources.js';
import { TraceRunner, type TraceOutcome } from './runTrace.js';
import { foreignAnswer } from '../studios/dsa/bank/ForeignPractice.js';
import { SimShell } from './SimShell.js';
import { patternView } from './patternView.js';
import { afterBuilding, forReader } from './prelude.js';
import { storyOf, type Story } from './story.js';
import { wordsUsed } from './words.js';
import { viewOf, type View } from './view.js';
import { Explained, useWay, WaySwitch } from './way.js';

type Def = AlgorithmDef<never, never>;
type Raw = Readonly<Record<string, string>>;

export type SimOpen = { readonly kind: 'mine'; readonly lang: SimLang; readonly source: string } | { readonly kind: 'solution'; readonly approach: number };

/** Set by a problem page whose simulation is built: Simulate opens the workspace through it. */
export const SimOpenContext = createContext<((open: SimOpen) => void) | null>(null);

const LANG_NAME: Record<SimLang, string> = { java: 'Java', cpp: 'C++', python: 'Python', javascript: 'JavaScript' };

/** The simulation of a DSA problem: the learner's own code, or any of its reference solutions. */
export function SimWorkspace({ def, open, raw, preferred, onClose }: { def: Def; open: SimOpen; raw: Raw; preferred: SimLang; onClose: () => void }) {
  const approaches = def.approaches ?? [];
  // The reference solutions in Java, C++ and Python arrive on demand; until then (and if they cannot be read) JavaScript is offered.
  const [refs, setRefs] = useState<RefSet | null>(open.kind === 'mine' ? {} : null);
  useEffect(() => {
    if (open.kind === 'mine') return;
    let live = true;
    void loadRefs(def.id).then((r) => {
      if (live) setRefs(r);
    });
    return () => {
      live = false;
    };
  }, [def.id, open.kind]);
  const refSource = (lang: SimLang, key: RefKey) => (lang === 'javascript' ? undefined : refs?.[lang]?.[key]);
  const options = useMemo(() => {
    const inRefs = (key: RefKey) => (['java', 'cpp', 'python'] as const).some((l) => refs?.[l]?.[key] !== undefined);
    const own = approaches.map((a, i) => ({ index: i, key: a.key as RefKey, label: a.key === 'brute' ? 'Brute force' : 'Better', name: a.name, complexity: a.complexity as typeof def.complexity | null, idea: a.idea, listing: a.listing as string | null }));
    // An approach written only in Java, C++ and Python is still a real implementation: offer it there.
    const extra = (['brute', 'better'] as const)
      .filter((k) => !own.some((o) => o.key === k) && inRefs(k))
      .map((k, i) => ({ index: 100 + i, key: k as RefKey, label: k === 'brute' ? 'Brute force' : 'Better', name: '', complexity: null, idea: k === 'brute' ? def.teaching.bruteForce : '', listing: null }));
    const order = { brute: 0, better: 1, optimal: 2 };
    return [...own, ...extra, { index: -1, key: 'optimal' as RefKey, label: 'Optimal', name: def.optimalName ?? '', complexity: def.complexity as typeof def.complexity | null, idea: def.teaching.optimal, listing: def.listing as string | null }].sort((a, b) => order[a.key] - order[b.key]);
  }, [approaches, def, refs]);
  const [approach, setApproach] = useState(open.kind === 'solution' ? open.approach : -1);
  const option = options.find((o) => o.index === approach) ?? (options[options.length - 1] as (typeof options)[number]);
  const langs = (['java', 'cpp', 'python', 'javascript'] as const).filter((l) => (l === 'javascript' ? option.listing !== null : refSource(l, option.key) !== undefined));
  const [chosenLang, setChosenLang] = useState<SimLang>(preferred);
  const [way, setWay] = useWay();
  // The explanation is written against the JavaScript listing; an approach without one shows its code.
  const explained = open.kind === 'solution' && way === 'explain' && option.listing !== null;
  const lang: SimLang = explained ? 'javascript' : open.kind === 'mine' ? open.lang : langs.includes(chosenLang) ? chosenLang : (langs[0] ?? 'javascript');
  const source = open.kind === 'mine' ? open.source : lang === 'javascript' ? (option.listing ?? '') : (refSource(lang, option.key) ?? option.listing ?? '');
  const waiting = refs === null;

  const [input, setInput] = useState<Raw>(raw);
  const [draft, setDraft] = useState<Raw>(raw);
  const [inputError, setInputError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<TraceOutcome | 'loading'>('loading');

  const runner = useRef<TraceRunner | null>(null);
  useEffect(() => {
    const r = new TraceRunner();
    runner.current = r;
    return () => r.cancel();
  }, []);
  useEffect(() => {
    let live = true;
    setOutcome('loading');
    if (waiting) return;
    void runner.current?.run(def, lang, source, input).then(
      (o) => {
        if (live && o !== null) setOutcome(o);
      },
      (e: unknown) => {
        if (live) setOutcome({ ok: false, heading: 'The run could not start.', message: e instanceof Error ? e.message : String(e) });
      },
    );
    return () => {
      live = false;
    };
  }, [def, lang, source, input, waiting]);

  const isPattern = def.id.startsWith('pattern-');
  const run: View | null = useMemo(() => {
    if (outcome === 'loading' || !outcome.ok) return null;
    // A pattern-printing problem is drawn as the page it prints, not as the lists that hold it.
    const parsed = isPattern ? def.parse(outcome.raw) : null;
    const page = parsed?.ok === true ? patternView(outcome.source, outcome.steps, def.oracle(parsed.input) as ReadonlyArray<string>, outcome.answer) : null;
    return page ?? viewOf(outcome.source, explained ? forReader(afterBuilding(outcome.source, outcome.steps)) : outcome.steps);
  }, [def, explained, isPattern, outcome]);

  const story: Story | null = useMemo(() => {
    if (!explained || run === null || outcome === 'loading' || !outcome.ok) return null;
    const own = option.index < 0 ? undefined : approaches[option.index];
    const told = own === undefined ? traceAlgorithm(def, outcome.raw) : traceApproach(def, option.index, outcome.raw);
    return storyOf(run, {
      goal: def.teaching.statement,
      idea: option.index < 0 ? def.teaching.intuition : option.idea,
      source: outcome.source,
      notes: own === undefined ? def.notes : own.notes,
      authored: told.ok ? told.trace.steps : [],
      inputs: Object.fromEntries(def.fields.map((f) => [f.name, f.label])),
      answer: outcome.answer,
    });
  }, [approaches, def, explained, option, outcome, run]);
  const glossary = useMemo(() => (story === null ? [] : wordsUsed(story.frames.flatMap((f) => [f.caption.what, f.caption.why, f.caption.next]))), [story]);

  const applyInput = (next: Raw) => {
    const parsed = def.parse(next);
    if (!parsed.ok) {
      setInputError(parsed.errors.map((e) => e.message).join(' '));
      return;
    }
    setInputError(null);
    setDraft(next);
    setInput(next);
  };

  const runs = outcome !== 'loading' && outcome.ok ? outcome : null;
  const mine = open.kind === 'mine' && runs !== null && runs.answer != null ? verdict(def, lang, runs.answer, input) : null;
  return (
    <SimShell
      title={def.title}
      mode={open.kind === 'mine' ? `Your ${LANG_NAME[lang]} code` : `${option.label}${option.name === '' ? '' : `: ${option.name}`}`}
      studio="dsa"
      source={runs?.source ?? source}
      lang={lang}
      run={story ?? run}
      explain={story === null ? null : (at) => <Explain goal={story.frames[0]?.caption.why ?? ''} idea={story.frames[1]?.word === 'The idea' ? story.frames[1].caption.why : ''} story={story} at={at} words={glossary} />}
      loading={outcome === 'loading'}
      end={runs?.end ?? null}
      errorLine={outcome !== 'loading' && !outcome.ok ? (outcome.line ?? null) : null}
      answer={mine !== null ? (isPattern && mine.right !== null ? (mine.right === 'right' ? 'Your code prints the right pattern.' : 'This is not the pattern the problem asks for. Dots mark the places still empty.') : mine.text) : runs?.answer == null || isPattern ? null : explained ? `The answer is ${runs.answer}.` : `The code returns ${runs.answer}.`}
      verdict={mine?.right ?? null}
      onClose={onClose}
      pick={
        open.kind === 'solution' && (
          <div className="simws__pick">
            {options.length > 1 && (
              <div className="simws__seg" role="group" aria-label="Approach">
                {options.map((o) => (
                  <button key={o.index} type="button" className="simws__segbtn" aria-pressed={o.index === option.index} onClick={() => setApproach(o.index)}>
                    {o.label}
                  </button>
                ))}
              </div>
            )}
            {option.listing !== null && <WaySwitch way={way} onChange={setWay} />}
            {!explained && (
            <label className="simws__lang">
              <span className="u-visually-hidden">Language</span>
              <select value={lang} onChange={(e) => setChosenLang(e.target.value as SimLang)}>
                {langs.map((l) => (
                  <option key={l} value={l}>
                    {LANG_NAME[l]}
                  </option>
                ))}
              </select>
            </label>
            )}
          </div>
        )
      }
      about={
        open.kind === 'solution' && (
            <div className="simws__about">
              <p>
                <strong>Why it works.</strong> {option.idea}
              </p>
              <p>
                {option.complexity !== null && (
                  <>
                    <strong>Cost.</strong> Time {option.complexity.time}, extra space {option.complexity.space}. {option.complexity.reason}
                  </>
                )}
              </p>
            </div>
          )
      }
      message={
        <>
          {outcome === 'loading' && <StateMessage kind="loading" heading={`Running the ${LANG_NAME[lang]} code…`} {...(lang === 'cpp' ? { next: 'The first C++ run starts the compiler, which takes several seconds.' } : {})} />}
          {outcome !== 'loading' && !outcome.ok && (
            <StateMessage kind="fault" heading={outcome.heading} next={outcome.notTheCode === true ? 'Try again. If it keeps failing, simulate in another language.' : open.kind === 'mine' ? `Go back to the problem, fix ${outcome.line == null ? 'the code' : `line ${String(outcome.line)}`}, and simulate again.` : 'Try another language or approach above.'}>
              <pre className="simws__errtext">{outcome.message}</pre>
            </StateMessage>
          )}
          {run !== null && run.frames.length === 0 && <StateMessage kind="empty" heading="The code ran, but did no steps that can be shown." next="Write the solution, then simulate again." />}
        </>
      }
      inputs={
          <form
            className="simws__input"
            onSubmit={(e) => {
              e.preventDefault();
              applyInput(draft);
            }}
          >
            {def.fields.map((f) => (
              <label key={f.name} className="simws__field">
                <span>{f.label}</span>
                <input value={draft[f.name] ?? ''} onChange={(e) => setDraft({ ...draft, [f.name]: e.target.value })} spellCheck={false} autoComplete="off" aria-invalid={inputError !== null} />
              </label>
            ))}
            <Button type="submit" variant="secondary">
              Run this input
            </Button>
            <label className="simws__field simws__field--pick">
              <span className="u-visually-hidden">Load an example</span>
              <select
                value=""
                onChange={(e) => {
                  const ex = def.examples[Number(e.target.value)];
                  if (ex !== undefined) applyInput({ ...ex.raw });
                }}
              >
                <option value="">Examples</option>
                {def.examples.map((ex, i) => (
                  <option key={ex.name} value={i}>
                    {ex.name}
                  </option>
                ))}
              </select>
            </label>
            {inputError !== null && (
              <p className="simws__inputerr" role="alert">
                {inputError}
              </p>
            )}
          </form>
      }
    />
  );
}

/** The learner's answer beside the one brute force gives on the same input. */
function verdict(def: Def, lang: SimLang, answer: string, input: Raw): { text: string; right: 'right' | 'wrong' | null } {
  const p = def.parse(input);
  if (!p.ok) return { text: `Your code returns ${answer}.`, right: null };
  const expected = def.format(def.oracle(p.input));
  const mine = lang === 'javascript' ? { got: answer, agrees: answer === expected } : foreignAnswer(def, answer, expected);
  return {
    text: `Your code returns ${mine.got}. ${mine.agrees === true ? 'That is the right answer.' : mine.agrees === false ? `The right answer is ${expected}.` : `Expected: ${expected}.`}`,
    right: mine.agrees === true ? 'right' : mine.agrees === false ? 'wrong' : null,
  };
}

/** The side panel of an explained run, with what is being kept track of at this step. */
function Explain({ goal, idea, story, at, words }: { goal: string; idea: string; story: Story; at: number; words: ReadonlyArray<readonly [string, string]> }) {
  const kept = story.kept[at] ?? [];
  return (
    <Explained goal={goal} idea={idea} words={words}>
      {kept.length > 0 && (
        <div className="simx__part">
          <h3 className="simx__head">What we are keeping track of</h3>
          <dl className="simx__kept">
            {kept.map((k) => (
              <div key={k.name} className="simx__card" data-changed={k.changed || undefined}>
                <dt>
                  <span className="simx__name">{k.name}</span>
                  {k.means !== '' && <span className="simx__means">{k.means}</span>}
                </dt>
                <dd>
                  {k.text}
                  {k.changed && <span className="u-visually-hidden"> (changed)</span>}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </Explained>
  );
}
