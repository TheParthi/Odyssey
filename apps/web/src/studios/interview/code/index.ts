import { sdBank } from '@odyssey/engine-sysdesign';
import type { LanguageId } from '../../../ide/languages.js';
import { FIRST } from './first.js';
import { SECOND } from './second.js';
import { startersOf } from './starters.js';
import { THIRD } from './third.js';
import type { CodeInput, CodeTask } from './types.js';

export type { CodeInput, CodeTask, Field, Row } from './types.js';
export const TASKS: ReadonlyArray<CodeTask> = [...FIRST, ...SECOND, ...THIRD];
export const TASK_OF: ReadonlyMap<string, CodeTask> = new Map(TASKS.map((t) => [t.id, t]));

// The JavaScript solution is also what answers a test input the learner types, so it is at hand.
const SOLVE = import.meta.glob<(input: CodeInput) => ReadonlyArray<unknown>>('./js/*.js', { import: 'solve', eager: true });
const JS = import.meta.glob<string>('./js/*.js', { query: '?raw', import: 'default', eager: true });
const REST = import.meta.glob<string>(['./java/*.java', './cpp/*.cpp', './python/*.py'], { query: '?raw', import: 'default' });

export const solveOf = (id: string) => SOLVE[`./js/${id}.js`]!;
/** The worked solution in a language, as the learner would write it. */
export async function solutionIn(id: string, language: LanguageId): Promise<string> {
  if (language === 'javascript') return JS[`./js/${id}.js`]!.replace(/\r\n/g, '\n').replace('export function solve', 'function solve');
  return (await REST[`./${language}/${id}.${{ java: 'java', cpp: 'cpp', python: 'py' }[language]}`]!()).replace(/\r\n/g, '\n');
}

/** A task in the shape the shared editor and judge take. */
export interface CodeProblem {
  readonly problem: sdBank.BankProblem<never, never>;
  readonly starters: ReturnType<typeof startersOf>;
}
export function problemOf(t: CodeTask): CodeProblem {
  const field = (f: CodeTask['request'][number]): string => (f.kind === 'records' ? `${f.name}: [{ ${f.fields.map(field).join(', ')} }]` : f.name);
  // Only these parts of a bank problem are read by the workbench and the judge.
  const used: Pick<sdBank.BankProblem<CodeInput, ReadonlyArray<unknown>>, 'id' | 'statement' | 'input' | 'output' | 'solve' | 'sample' | 'cases' | 'invalid'> = {
    id: `${t.id}-code`,
    statement: t.story,
    input: `{ ${[...t.settings.map(field), `requests: [{ ${t.request.map(field).join(', ')} }]`].join(', ')} }`,
    output: t.answerWhat,
    solve: (input) => solveOf(t.id)(input),
    sample: t.cases[0]!.input,
    cases: t.cases,
    invalid: [],
  };
  return { problem: used as unknown as sdBank.BankProblem<never, never>, starters: startersOf(t) };
}
