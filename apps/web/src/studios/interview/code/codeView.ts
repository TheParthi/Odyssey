import type { ShownValue } from '@odyssey/engine-dsa/algo';
import type { LearnerStep } from '@odyssey/learner-js';
import { PROP_HEIGHT, PROP_SIZE, type PropKind } from '../../../sim/props.js';
import type { View, ViewFrame } from '../../../sim/view.js';
import { extentOf, type Bounds, type Link, type Obj, type Role, type Title, type World } from '../../../sim/world.js';
import { WorldScene } from '../../../sim/WorldScene.js';
import type { CodeInput, CodeTask, Row } from './types.js';

/**
 * The learner's own code at work, drawn as the part of the design it is: requests wait on the
 * left, the part stands in the middle with everything the code remembers written under it, and
 * the answers come out on the right, the wrong ones in red.
 *
 * All of it is read from the recorded run. Which request the code is on is seen from its own
 * variables, in any of the four languages; nothing depends on the starter being kept.
 */

const GAP = 1.15;
const W = { ask: 4.6, part: 5.4, answer: 4.4, narrow: 4.7 } as const;
const ROW = 0.58;
const PLATE = 0.68;
const NARROW_PX = 560;
/** The most rows under the part, and the most requests shown at once. */
const ROWS = 9;

const cut = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);

/** A recorded value as plain words: no quotes, no brackets. */
export function plain(v: ShownValue): string {
  if (v.kind === 'primitive' || v.kind === 'seen') return held(v.text);
  if (v.kind === 'array') return v.items.length === 0 ? 'empty' : [...v.items.map(plain), ...(v.more > 0 ? ['…'] : [])].join(', ');
  if (v.entries.length === 0) return 'empty';
  return isSet(v) ? v.entries.map(([, x]) => plain(x)).join(', ') : v.entries.map(([k, x]) => `${keyed(k)} ${plain(x)}`).join(', ');
}
/** A record as what it holds: `Road[to=Main, minutes=5]` in Java and `{Main, 5}` in C++. */
function held(t: string): string {
  const m = /^(?:[A-Za-z_$][\w$]*\[(.*)\]|\{(.*)\})$/s.exec(t);
  return m === null ? unquoted(t) : m[1] !== undefined ? m[1].replace(/(^|, )(\w+)=/g, '$1$2 ') : m[2]!;
}
/** A key that is not a piece of text can arrive as a recorded value of its own. */
function keyed(k: string): string {
  if (k.startsWith('{"kind":')) {
    try {
      return plain(JSON.parse(k) as ShownValue);
    } catch {
      return k;
    }
  }
  return unquoted(k);
}
const isSet = (v: ShownValue) => v.kind === 'object' && v.className !== null && /set$/i.test(v.className);
function unquoted(t: string): string {
  if (/^".*"$/s.test(t)) {
    try {
      return String(JSON.parse(t));
    } catch {
      return t.slice(1, -1);
    }
  }
  return /^'.*'$/s.test(t) ? t.slice(1, -1) : t;
}

/** The answer as it is written on its card. */
export const answerText = (a: unknown): string => (Array.isArray(a) ? (a.length === 0 ? 'nothing' : a.map(String).join(', ')) : a === true ? 'yes' : a === false ? 'no' : String(a));
const shownAnswer = (v: ShownValue): string => {
  const t = plain(v);
  return v.kind === 'array' && v.items.length === 0 ? 'nothing' : t === 'true' || t === 'True' ? 'yes' : t === 'false' || t === 'False' ? 'no' : t;
};

/** `addressOf` as `address of`, `code_of` as `code of`. */
const nameInWords = (n: string) => n.replace(/^this\.|^self\./, '').replace(/_/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();

/** True when a recorded record is this request: the same names with the same values. */
function isRequest(v: ShownValue, r: Row): boolean {
  if (v.kind !== 'object') return false;
  const names = Object.keys(r);
  return v.entries.length === names.length && v.entries.every(([k, x]) => names.includes(unquoted(k)) && plain(x) === String(r[unquoted(k)]));
}

type Vars = ReadonlyMap<string, ShownValue>;
interface Moment {
  /** The request being worked on, or -1 before the first. */
  readonly on: number;
  readonly answers: ReadonlyArray<string>;
  readonly groups: ReadonlyArray<Group>;
}
interface Group {
  readonly name: string;
  readonly rows: ReadonlyArray<readonly [key: string, text: string]>;
  readonly hidden: number;
}

/** What is held after each step: a step's own variables are those from before its line ran. */
function heldAfter(steps: ReadonlyArray<LearnerStep>): Vars[] {
  const base: Vars[] = [];
  let last: Vars = new Map();
  for (const s of steps) {
    const now = new Map(s.vars);
    // Inside a helper function the main function's variables are out of sight, not gone.
    last = (s.depth ?? 1) > 1 ? new Map([...last].map(([k, v]) => [k, now.has(k) && now.get(k)!.kind === v.kind && v.kind !== 'primitive' ? now.get(k)! : v])) : now;
    base.push(last);
  }
  return steps.map((_, i) => base[Math.min(i + 1, steps.length - 1)]!);
}

export function momentsOf(input: CodeInput, steps: ReadonlyArray<LearnerStep>, answer: unknown): Moment[] {
  const held = heldAfter(steps);
  const requests = input.requests;
  const final = Array.isArray(answer) ? answer.map(answerText) : null;

  // The list the answers go into: the one called `answers`, or the one that ends up being the result.
  const lists = new Set(held.flatMap((h) => [...h].filter(([, v]) => v.kind === 'array').map(([k]) => k)));
  const isResult = (name: string) => {
    const v = [...held].reverse().find((h) => h.get(name)?.kind === 'array')?.get(name);
    return final !== null && v?.kind === 'array' && v.items.length === final.length && v.items.every((x, i) => shownAnswer(x) === final[i]);
  };
  const into = lists.has('answers') ? 'answers' : ([...lists].find(isResult) ?? null);

  const given = new Map(Object.entries(input).map(([k, v]) => [k, v] as const));
  const sameAsGiven = (name: string, v: ShownValue): boolean => {
    if (/^(input|in|requests|data)$/.test(name)) return true;
    for (const g of given.values()) {
      if (!Array.isArray(g)) {
        if (given.has(name) && plain(v) === String(given.get(name))) return true;
      } else if (v.kind === 'array' && v.items.length === g.length && g.length > 0 && typeof g[0] === 'object' && v.items.every((x, i) => isRequest(x, flat(g[i] as Row)))) return true;
    }
    return false;
  };

  let on = -1;
  let first = -1;
  const seenAt = held.map((h, i) => {
    const list = into === null ? undefined : h.get(into);
    const answers = list?.kind === 'array' ? list.items.map(shownAnswer) : [];
    const seen = [...h.values()];
    const at = requests.findIndex((r, k) => k >= Math.max(on, answers.length) && (seen.some((v) => isRequest(v, r)) || Object.entries(r).every(([k2, v]) => h.has(k2) && plain(h.get(k2)!) === String(v))));
    // A request that looks like the one before it is told apart by the answers already given.
    if (at >= 0 && (on < 0 || at === on || at === on + 1)) on = at;
    if (on < 0 && answers.length > 0) on = 0;
    if (on >= 0 && first < 0) first = i;
    return { on, answers, h };
  });
  // The line that gives an answer often goes straight on to the next request. Show the answer first, then the next request.
  const raw = seenAt.map((m, i) => {
    const was = seenAt[i - 1];
    return was !== undefined && m.answers.length > was.answers.length && m.on > was.on && was.on >= 0 ? { ...m, on: was.on } : m;
  });

  /** Names held before the first request are what the code remembers; the rest is work in progress. */
  const kept = new Set(first < 0 ? [] : [...held.slice(0, first).flatMap((h) => [...h.keys()])]);
  const isBox = (v: ShownValue) => v.kind === 'array' || v.kind === 'object';
  const wanted = (name: string, v: ShownValue, r: Row | undefined): boolean => {
    if (name === into || /^ƒ|^undefined$/.test(v.kind === 'primitive' ? v.text : '') || sameAsGiven(name, v)) return false;
    if (requests.some((q) => isRequest(v, q))) return false;
    return !(r !== undefined && name in r && plain(v) === String(r[name]));
  };
  const visible = raw.map(({ h, on: k }) => [...h].filter(([n, v]) => wanted(n, v, requests[k])));
  const most = Math.max(1, ...visible.map((vs) => vs.filter(([, v]) => isBox(v)).length));
  const each = most === 1 ? 7 : most === 2 ? 4 : most === 3 ? 2 : 1;

  let before = new Map<string, string>();
  return raw.map(({ on: k, answers }, i) => {
    const now = new Map<string, string>();
    const groups: Group[] = [];
    const lines: Array<readonly [string, string]> = [];
    const ordered = [...visible[i]!].sort((a, b) => Number(kept.has(b[0])) - Number(kept.has(a[0])));
    for (const [name, v] of ordered) {
      if (!isBox(v)) {
        now.set(name, plain(v));
        lines.push([name, `${nameInWords(name)} = ${plain(v)}`]);
        continue;
      }
      const all = rowsOf(v).map(([key, text]) => [`${name}/${key}`, text] as const);
      for (const [key, text] of all) now.set(key, text);
      // The newest rows, and always the one that just changed.
      const touched = all.filter(([key, text]) => before.get(key) !== text);
      const tail = all.slice(-each);
      const extra = touched.find((t) => !tail.includes(t));
      const show = extra === undefined ? tail : [extra, ...tail.slice(1)];
      groups.push({ name: nameInWords(name), rows: show.length === 0 ? [[`${name}/`, 'empty']] : show, hidden: all.length - show.length });
    }
    const used = groups.reduce((a, g) => a + g.rows.length + 1, 0);
    const room = Math.max(1, ROWS - used);
    const keptLines = lines.filter(([n]) => kept.has(n));
    // Of the passing values, the ones that moved last say most.
    const passing = lines.filter(([n]) => !kept.has(n)).sort((a, b) => Number(before.get(b[0]) !== now.get(b[0])) - Number(before.get(a[0]) !== now.get(a[0])));
    const shown = [...keptLines, ...passing].slice(0, Math.min(room, 3 + keptLines.length));
    if (shown.length > 0) groups.push({ name: '', rows: shown, hidden: 0 });
    before = now;
    const done = i === raw.length - 1 && final !== null ? final : answers;
    return { on: i === raw.length - 1 && final !== null ? requests.length : k, answers: done, groups };
  });
}
/** Lists inside a setting are compared by their text. */
const flat = (r: Row): Row => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Array.isArray(v) ? (v.length === 0 ? 'empty' : v.join(', ')) : v]));

function rowsOf(v: ShownValue): Array<readonly [string, string]> {
  if (v.kind === 'array') return v.items.every((x) => x.kind === 'primitive') ? (v.items.length === 0 ? [] : [['all', plain(v)]]) : v.items.map((x, i) => [String(i), plain(x)]);
  if (v.kind !== 'object') return [];
  if (isSet(v)) return v.entries.length === 0 ? [] : [['all', plain(v)]];
  return v.entries.map(([k, x]) => [k, `${keyed(k) === '' ? '(top)' : keyed(k)} → ${plain(x)}`]);
}

export interface CodeSceneOf {
  readonly task: CodeTask;
  readonly partName: string;
  readonly prop: PropKind;
  readonly input: CodeInput;
  /** The right answers for this input. */
  readonly expected: ReadonlyArray<unknown>;
}

/** The view of a run, or null when the run never got to a request. */
export function codeView({ task, partName, prop, input, expected }: CodeSceneOf, steps: ReadonlyArray<LearnerStep>, drawn: View, end: { readonly answer?: unknown; readonly stopped: boolean; readonly cut?: boolean }): View | null {
  if (drawn.frames.length !== steps.length || steps.length === 0) return null;
  const moments = momentsOf(input, steps, end.answer);
  if (moments.every((m) => m.on < 0)) return null;
  const requests = input.requests;
  const right = expected.map(answerText);
  const onCard = Math.min(ROWS, requests.length);

  const world = (i: number, narrow: boolean): World => {
    const m = moments[i]!;
    const was = moments[i - 1];
    const objs: Obj[] = [];
    const titles: Title[] = [];
    const links: Link[] = [];
    const k = Math.min(m.on, requests.length - 1);
    const over = m.on >= requests.length;
    const answered = was !== undefined && m.answers.length > was.answers.length;
    // A phone has room for two columns: the part with its request and answer, and beside it what it remembers.
    const x = narrow ? { ask: -2.6, part: -2.6, held: 2.6, answer: -2.6 } : { ask: -(W.part / 2 + GAP + W.ask / 2), part: 0, held: 0, answer: W.part / 2 + GAP + W.answer / 2 };
    const foot = 0;
    const stand = (key: string, at: number, p: PropKind, label: string, w: number, role: Role) => {
      objs.push({ key: `${key}@`, shape: 'block', x: at, y: foot, ...PROP_SIZE[p], h: PROP_HEIGHT, label: '', role: 'idle', prop: p });
      objs.push({ key, shape: 'block', x: at, y: foot - 0.1 - PLATE, w, h: PLATE, d: 0.7, label, role });
    };
    const top = foot - 0.1 - PLATE;
    stand('part', x.part, prop, partName, narrow ? W.narrow : W.part, m.on >= 0 && !over ? 'active' : 'idle');

    // Requests and answers stand in the same rows, so that each answer is beside its request.
    const from = Math.max(0, Math.min(Math.max(k, 0) - Math.floor(onCard / 2), requests.length - onCard));
    const shown = narrow ? [Math.max(k, 0)] : Array.from({ length: onCard }, (_, n) => from + n);
    const rowY = (n: number) => top - (n - from + 1) * ROW;
    if (!narrow) {
      stand('ask', x.ask, 'asking', 'Requests', W.ask, 'idle');
      stand('answer', x.answer, 'answered', 'Answers', W.answer, 'idle');
    }
    for (const n of shown) {
      const y = narrow ? foot + PROP_HEIGHT + 0.35 : rowY(n);
      const role: Role = n === k && !over ? (end.stopped && i === moments.length - 1 ? 'bad' : 'active') : n < m.on ? 'muted' : 'idle';
      objs.push({ key: narrow ? 'r' : `r${String(n)}`, shape: 'block', x: x.ask, y, w: narrow ? W.narrow : W.ask, h: ROW - 0.05, d: 0.36, label: cut(`${String(n + 1)}. ${task.say(requests[n]!)}`, 34), role, lift: role === 'active' });
      const a = m.answers[n];
      if (a === undefined) continue;
      const fresh = answered && n === m.answers.length - 1;
      const wrong = a !== right[n];
      objs.push({ key: narrow ? 'a' : `a${String(n)}`, shape: 'block', x: x.answer, y: narrow ? top - ROW - 0.35 : y, w: narrow ? W.narrow : W.answer, h: ROW - 0.05, d: 0.36, label: cut(narrow ? `answer: ${a}` : a, 32), role: wrong ? 'bad' : fresh ? 'changed' : 'derived', lift: fresh, enter: 'fromLeft' });
    }

    let y = narrow ? foot + PROP_HEIGHT + 0.35 + ROW : top;
    for (const g of m.groups) {
      if (g.name === '') y -= m.groups.length > 1 ? 0.22 : 0;
      else {
        y -= ROW;
        titles.push({ key: `t${g.name}`, x: x.held, y: y + 0.2, text: g.hidden > 0 ? `${g.name}, and ${String(g.hidden)} more` : g.name, max: narrow ? W.narrow : W.part });
      }
      for (const [key, text] of g.rows) {
        y -= ROW;
        const fresh = was !== undefined && !was.groups.some((b) => b.rows.some(([q, t]) => q === key && t === text));
        objs.push({ key: `m${key}`, shape: 'block', x: x.held, y, w: narrow ? W.narrow : W.part - 0.12, h: ROW - 0.05, d: 0.36, label: cut(text, 38), role: fresh && !text.endsWith('empty') ? 'changed' : 'muted', lift: fresh });
      }
    }
    if (!narrow && !over && m.on >= 0) {
      if (answered) links.push({ key: 'out', from: 'part@', to: `a${String(m.answers.length - 1)}`, directed: true, bend: 0.2, role: m.answers.at(-1) === right[m.answers.length - 1] ? 'changed' : 'bad' });
      else if (m.answers.length <= k) links.push({ key: 'in', from: `r${String(k)}`, to: 'part@', directed: true, bend: 0.2, role: 'active' });
    }
    return { objs, links, tags: [], titles };
  };

  const good = (m: Moment) => m.answers.filter((a, n) => a === right[n]).length;
  const frames = moments.map((m, i): ViewFrame => {
    const g = drawn.frames[i]!;
    const was = moments[i - 1];
    const last = i === moments.length - 1;
    const tell = (word: string, what: string, why: string, mark: ViewFrame['mark'] = null) => ({ word, caption: { what, why, next: '' }, mark });
    const said = (() => {
      if (last && end.stopped) return tell('Stopped', `The code stopped while it worked on request ${String(Math.max(m.on, 0) + 1)}.`, g.caption.what);
      if (last && end.cut === true) return tell('Not the end', `The picture ends here, after ${String(m.answers.length)} of ${String(requests.length)} answers.`, 'The code did more than can be shown.');
      if (last && m.answers.length > 0) return tell('Finished', good(m) === requests.length ? `Finished. All ${String(requests.length)} answers are right.` : `Finished. ${String(good(m))} of ${String(requests.length)} answers are right.`, good(m) === requests.length ? '' : 'The wrong ones are red. Go back to where the first of them came out.', 'pass');
      // Taking the input apart is the starter's work, and says nothing about the part.
      if (m.on < 0 && /^(?:in|input|data|requests|one)\b/.test(g.caption.what)) return tell('Getting ready', 'The code reads what it was given.', 'No request has arrived yet.');
      if (m.on < 0) return tell('Getting ready', g.caption.what, 'No request has arrived yet.');
      const n = m.answers.length - 1;
      if (was !== undefined && m.answers.length > was.answers.length) {
        const a = m.answers[n]!;
        return a === right[n] ? tell('Answered', `Request ${String(n + 1)} is answered: ${cut(a, 60)}.`, '', 'swap') : tell('Wrong answer', `Request ${String(n + 1)} is answered: ${cut(a, 60)}. It should be: ${cut(right[n] ?? 'nothing', 60)}.`, 'Look at what the code kept just before this step.', 'swap');
      }
      if (was === undefined || was.on !== m.on) return tell('New request', `Request ${String(m.on + 1)} arrives. ${task.say(requests[m.on]!)}.`, m.on === 0 ? `It goes to the part you are writing: ${partName}.` : '', 'pass');
      return tell('Working', g.caption.what, g.caption.why);
    })();
    const holds = m.groups.map((q) => `${q.name === '' ? 'values' : q.name}: ${q.rows.map(([, t]) => t).join('; ')}`).join('. ');
    return {
      line: g.line,
      ...(g.lines === undefined ? {} : { lines: g.lines }),
      vars: g.vars,
      word: said.word,
      stats: [['Answered', `${String(m.answers.length)} of ${String(requests.length)}`]],
      pointers: [],
      mark: said.mark,
      caption: said.caption,
      summary: `${partName}. ${holds === '' ? 'It remembers nothing yet' : `It remembers ${holds}`}. ${m.answers.length === 0 ? 'No answers yet.' : `Answers: ${m.answers.join('; ')}.`}`,
    };
  });

  return {
    frames,
    legend: [['compare', 'Working on this'], ['swap', 'Just changed'], ['derived', 'Answer'], ['bad', 'Not right']],
    scene: (canvas) => {
      const width = canvas.getBoundingClientRect().width || canvas.clientWidth || 1024;
      const narrow = width < NARROW_PX;
      const worlds = moments.map((_, i) => world(i, narrow));
      // One frame for the whole run: the part, its rows and both lists stay where they are.
      const all = worlds.map(extentOf).filter((b): b is Bounds => b !== null);
      const whole: Bounds = { x0: Math.min(...all.map((b) => b.x0)), x1: Math.max(...all.map((b) => b.x1)), y0: Math.min(...all.map((b) => b.y0)), y1: Math.max(...all.map((b) => b.y1)) };
      const s = new WorldScene(canvas, whole);
      return { show: (at, ms) => s.setWorld(worlds[at]!, ms, whole), refreshTheme: () => s.refreshTheme(), destroy: () => s.destroy() };
    },
  };
}
