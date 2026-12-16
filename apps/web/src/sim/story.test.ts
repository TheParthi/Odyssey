import { describe, expect, it } from 'vitest';
import { afterBuilding, forReader, preludeEnd } from './prelude.js';
import { instruct, storyOf, type StorySource } from './story.js';
import type { View, ViewFrame } from './view.js';
import { plain, sqlWordsUsed, wordsUsed } from './words.js';

const SOURCE = ['function find(nums, x) {', '  let best = -1;', '  for (const n of nums) {', '    if (n === x) {', '      best = n;', '    }', '  }', '  return best;', '}'].join('\n');
const frame = (line: number, vars: ViewFrame['vars'] = []): ViewFrame => ({ line, vars, word: 'Running', stats: [], pointers: [], mark: null, caption: { what: `line ${String(line)}`, why: '', next: '' }, summary: '' });
const v = (name: string, text: string, changed = true) => ({ name, text, changed }) as ViewFrame['vars'][number];
const shows: number[] = [];
const view: View = {
  frames: [frame(1), frame(2, [v('best', '-1')]), frame(3, [v('best', '-1', false), v('n', '4')]), frame(4, [v('best', '-1', false), v('n', '4', false)]), frame(5, [v('best', '4')]), frame(8, [v('best', '4', false)])],
  legend: [],
  scene: () => ({ show: (k: number) => void shows.push(k), refreshTheme: () => undefined, destroy: () => undefined }),
};
const source: StorySource = {
  goal: 'Find x in the list.',
  idea: 'Look at each number once.',
  source: SOURCE,
  notes: [
    { line: 1, what: 'Declares the function.', why: '' },
    { line: 2, what: 'Starts the best answer at -1.', why: 'Nothing is found yet.' },
    { line: 4, what: 'Checks whether this is x.', why: 'Only x counts.' },
    { line: 5, what: 'Keeps the number.', why: 'It is the one.' },
    { line: 8, what: 'Returns the answer.', why: '' },
  ],
  authored: [],
  inputs: { nums: 'The list' },
  answer: '4',
};

describe('a run told without code', () => {
  const story = storyOf(view, source);
  const said = story.frames.map((f) => f.caption.what);

  it('opens with the goal and the idea, and ends when it is done', () => {
    expect(said.slice(0, 2)).toEqual(['What we want', 'How we will do it']);
    expect(story.frames[0]!.caption.why).toBe('Find x in the list.');
    expect(said.at(-1)).toBe('Done.');
  });
  it('leaves out steps where nothing can be seen, and keeps every decision', () => {
    expect(said).not.toContain('Declare the function.');
    const asked = story.frames.find((f) => f.caption.what === 'Check whether this is x.');
    expect(asked?.caption.why).toBe('Yes.');
  });
  it('shows the picture of the step it speaks about', () => {
    const at = said.indexOf('Keep the number.');
    story.scene(undefined as never).show(at, 0);
    expect(shows.at(-1)).toBe(4);
  });
  it('holds each step long enough to read', () => {
    for (const f of story.frames) expect(f.hold).toBeGreaterThanOrEqual(2200);
  });
  it('keeps a comment only when both records visited its line equally often', () => {
    const told = (n: number) => storyOf(view, { ...source, authored: Array.from({ length: n }, () => ({ line: 5, explain: '4 is the one: keep it.' })) }).frames.map((f) => f.caption.what);
    expect(told(1)).toContain('4 is the one: keep it.');
    expect(told(2)).not.toContain('4 is the one: keep it.');
  });
});

describe('the words', () => {
  it('turns a description into an instruction', () => {
    expect(instruct('Carries the rest over.')).toBe('Carry the rest over.');
    expect(instruct('Pushes it.')).toBe('Push it.');
    expect(instruct('This stays.')).toBe('This stays.');
  });
  it('explains only words the run uses', () => {
    expect(wordsUsed(['Put it on the stack.']).map(([w]) => w)).toEqual(['stack']);
    expect(wordsUsed(['The square root of 9.'])).toEqual([]);
    expect(sqlWordsUsed(['2 rows stand in 1 group.']).map(([w]) => w)).toEqual(['table', 'row', 'group']);
  });
  it('drops code spelling', () => expect(plain('Remove `2` item(s) at two indices')).toBe('Remove 2 items at two positions'));
});

describe('the part that only builds the input', () => {
  const list = ['function f(values) {', '  let head = null;', '  for (let i = 2; i >= 0; i--) {', '    head = { val: values[i], next: head };', '  }', '  let prev = null;', '  let cur = head;', '  cur = null;', '  return prev;', '}'].join('\n');
  it('is found, and skipped', () => {
    expect(preludeEnd(list)).toBe(5);
    const steps = [2, 3, 4, 3, 6, 7, 8, 9].map((line) => ({ line, vars: [['values', '[]'], ['prev', 'null']], viz: null })) as never;
    const rest = afterBuilding(list, steps);
    expect(rest.map((s) => s.line)).toEqual([6, 7, 8, 9]);
    expect(rest[0]!.vars).toEqual([['prev', 'null']]);
  });
  it('takes code-only boxes off the picture', () => {
    const grid = (name: string, rows: string[][]) => ({ type: 'grid', name, rows, changed: [], at: [], cut: false });
    const viz = { kind: 'data', hidden: 0, panels: [grid('dirs', [['0', '1'], ['1', '0']]), grid('seen', [['true', 'false']]), grid('map', [['1', '0']])] };
    const [step] = forReader([{ line: 1, vars: [], viz }] as never) as never as [{ viz: { panels: ReadonlyArray<{ name: string; rows: string[][] }> } }];
    expect(step.viz.panels.map((p) => [p.name, p.rows])).toEqual([['seen', [['yes', '']]], ['map', [['1', '0']]]]);
  });
  it('is nothing in an ordinary listing', () => expect(preludeEnd(SOURCE)).toBe(0));
});
