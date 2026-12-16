import { sdInterview } from '@odyssey/engine-sysdesign';
import { Button, StateMessage } from '@odyssey/ui';
import { useState } from 'react';
import { BANK_KEYS } from '../../app/bankKeys.js';
import { creditsRoute } from '../../app/creditSources.js';
import { useBank } from '../dsa/bank/bankStore.js';
import { PromptPage } from './PromptPage.js';
import './interview.css';

type Prompt = sdInterview.InterviewPrompt;

/** The 18 prompts, in checklist order I1..I18, exactly as the engine lists them. */
export const PROMPTS: ReadonlyArray<Prompt> = sdInterview.INTERVIEW;

const LIST_ROUTE = 'interview';
const PAGE_PREFIX = 'interview-';

/** True for `interview` (the list) and `interview-<id>` (one prompt), whether or not the id exists. */
export function isInterviewRoute(lessonId: string | null): boolean {
  return lessonId !== null && (lessonId === LIST_ROUTE || lessonId.startsWith(PAGE_PREFIX));
}

/**
 * The System Design interview prompts: `interview` for the list, `interview-<id>` for one prompt
 * (ids are the data's own, `sdi-01`..`sdi-18`). `onNavigate('')` returns to the lessons.
 */
export function InterviewBank({ route, onNavigate }: { route: string; onNavigate: (lessonId: string) => void }) {
  // Prompt ticks and stars share the System Design list's marks (prompt ids are sdi-NN).
  const bank = useBank(BANK_KEYS.sd);
  const open = (id: string) => onNavigate(`${PAGE_PREFIX}${id}`);
  const toList = () => onNavigate(LIST_ROUTE);
  if (route === LIST_ROUTE) {
    return <PromptList onOpen={open} onLessons={() => onNavigate('')} />;
  }
  const id = route.startsWith(PAGE_PREFIX) ? route.slice(PAGE_PREFIX.length) : route;
  const index = PROMPTS.findIndex((p) => p.id === id);
  const prompt = PROMPTS[index];
  if (prompt === undefined) {
    return (
      <div className="ilist">
        <StateMessage
          kind="lost"
          heading={`There is no interview prompt "${id}".`}
          next="Open the list of prompts and choose one from there."
          action={<Button onClick={toList}>Open the list of prompts</Button>}
        />
      </div>
    );
  }
  return <PromptPage key={prompt.id} bank={bank} prompt={prompt} prev={PROMPTS[index - 1]} next={PROMPTS[index + 1]} onOpen={open} onList={toList} />;
}

function PromptList({ onOpen, onLessons }: { onOpen: (id: string) => void; onLessons: () => void }) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const shown = q === '' ? PROMPTS : PROMPTS.filter((p) => p.source.title.toLowerCase().includes(q));
  const experiments = PROMPTS.reduce((n, p) => n + p.experiments.length, 0);
  const exercises = PROMPTS.reduce((n, p) => n + p.exercises.length, 0);

  return (
    <section className="ilist" aria-labelledby="ilist-title">
      <header className="ilist__head">
        <h2 id="ilist-title" className="ilist__title">
          System Design interview <em className="ilist__accent">prompts</em>
        </h2>
        <p className="ilist__lede u-measure">
          {PROMPTS.length} prompts, each worked through the same 18 sections, from the problem statement to an interview
          rubric. Each has a starter architecture that runs through Odyssey's stated queueing model, and between them they
          carry {experiments} experiments you can run and {exercises} exercises with hints. The titles come from the
          practice list; the designs are Odyssey's own. Every source is named on{' '}
          <a className="iprompt__link" href={creditsRoute('sd-interview')}>
            Sources and credits
          </a>
          .
        </p>
        <div className="ilist__actions">
          <Button onClick={onLessons}>
            Back to the lessons
          </Button>
        </div>
      </header>

      <form className="ilist__filters" role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="ilist__search">
          <label htmlFor="ilist-q">Search titles</label>
          <input id="ilist-q" type="search" placeholder="Search titles" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
        </div>
      </form>

      <p className="ilist__count" aria-live="polite">
        {q === '' ? `${String(PROMPTS.length)} prompts` : `${String(shown.length)} of ${String(PROMPTS.length)} prompts match`}
      </p>

      {shown.length === 0 ? (
        <div className="ilist__empty">
          <p className="ilist__empty-reading">Search “{query.trim()}”</p>
          <p className="ilist__empty-head">No prompt title matches that search.</p>
          <p className="ilist__empty-next u-measure">Try a shorter word, or clear the search to see all of them.</p>
          <div className="ilist__empty-action">
            <Button onClick={() => setQuery('')}>Clear the search</Button>
          </div>
        </div>
      ) : (
        <ol className="ilist__list">
          {shown.map((p) => (
            <li key={p.id} className="ilist__row">
              <button type="button" className="ilist__open" onClick={() => onOpen(p.id)}>
                <span className="ilist__name">
                  <span className="ilist__num">{p.source.label}.</span> {p.source.title}
                </span>
                <span className="ilist__sub">
                  Starter design: {p.architecture.components.length} components · {p.experiments.length} experiments ·{' '}
                  {p.exercises.length} exercises
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
