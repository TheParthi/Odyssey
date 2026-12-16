import { plain } from './words.js';
import type { View, ViewFrame } from './view.js';
import { holdFor } from './way.js';

/**
 * A run told for someone who has never read code: the goal, the idea, then one plain sentence
 * for each move. The moves, the values and the pictures are the recorded run's own; the words are
 * the explanations written for this solution, line by line. Steps where nothing a reader
 * could see or decide happens are left out.
 */

export interface Note {
  readonly line: number;
  readonly what: string;
  readonly why: string;
}
export interface Authored {
  readonly line: number;
  readonly explain: string;
}
export interface StorySource {
  readonly goal: string;
  readonly idea: string;
  /** The listing the steps ran. */
  readonly source: string;
  readonly notes: ReadonlyArray<Note>;
  /** The solution's own commentary on this input, when it has one. */
  readonly authored: ReadonlyArray<Authored>;
  /** The names given to the inputs on screen. */
  readonly inputs: Readonly<Record<string, string>>;
  readonly answer: string | null;
}
export interface Kept {
  readonly name: string;
  readonly text: string;
  readonly means: string;
  readonly changed: boolean;
}
export interface Story extends View {
  /** What is being kept track of at each frame, with what each name stands for. */
  readonly kept: ReadonlyArray<ReadonlyArray<Kept>>;
}

/** "Checks whether…" as an instruction: "Check whether…". */
export function instruct(sentence: string): string {
  return sentence.replace(/^([A-Z][a-z]+)\b/, (w) => {
    if (!/[^s]s$/.test(w) || /^(This|Its|Is|As|Was|Has|Does|Plus|Minus|Always|Less|Thus)$/.test(w)) return w;
    if (/ies$/.test(w) && w.length > 5) return `${w.slice(0, -3)}y`;
    if (w === 'Goes') return 'Go';
    if (/(ch|sh|x|ss|zz)es$/.test(w)) return w.slice(0, -2);
    return w.slice(0, -1);
  });
}

const CONDITION = /^\s*(?:\}\s*)?(?:else\s+)?(if|while)\s*\(/;
const LOOP = /^\s*(?:\}\s*)?(?:for|while)\b/;
const DEFINES = /^\s*(?:export\s+)?(?:async\s+)?(?:function\b|class\b|constructor\b|(?:static\s+)?[\w#]+\s*\([^)]*\)\s*\{)|=>\s*\{\s*$/;
const NEIGHBOUR = /^(?:[dn](?:[rcxyij]|ew[RCXY]|row|col)|new(?:Row|Col|[RCXY])|next(?:Row|Col)|dir|direction)$/i;
const KEYWORD_CALL = /^\s*(?:\}\s*)?(?:else\s+)?(?:if|for|while|switch|catch)\b/;

/** Whether a question was answered yes, read from where the run went. Null when that does not show it. */
function wentInside(lines: ReadonlyArray<string>, line: number, next: number | undefined): boolean | null {
  const text = lines[line - 1] ?? '';
  if (next === undefined) return /\breturn\b/.test(text) ? true : null;
  if (/\{\s*(?:\/\/.*)?$/.test(text)) {
    const at = lines.slice(line).findIndex((l) => l.trim() !== '' && !/^\s*\/\//.test(l));
    return at < 0 ? null : next === line + at + 1;
  }
  // The answer shares the line with the question; only leaving the function would show it.
  return /\)\s*return\b/.test(text) ? false : null;
}

/** What a name stands for, taken from the explanation of the line that first set it. */
function meanings(lines: ReadonlyArray<string>, s: StorySource): ReadonlyMap<string, string> {
  const out = new Map(Object.entries(s.inputs));
  for (const n of s.notes) {
    const text = lines[n.line - 1] ?? '';
    if (DEFINES.test(text) && !KEYWORD_CALL.test(text)) continue;
    const loop = /\bfor\s*\(\s*(?:let|const|var)\s+(\w+)/.exec(text)?.[1];
    if (loop !== undefined) {
      if (!out.has(loop)) out.set(loop, 'the one being looked at now');
      continue;
    }
    const names = [...text.matchAll(/(?:\b(?:let|const|var)\s+|,\s*)(\w+)\s*=(?!=)/g)].map((m) => m[1]!);
    if (names.length !== 1 || out.has(names[0]!)) continue;
    const name = names[0]!;
    let m = plain(n.what.split(/(?<=[a-z)])[.:;]/)[0] ?? '')
      .replace(/^[A-Z][a-z]+s\s+/, '')
      .replace(new RegExp(`^${name}\\b[\\s,:]*`), '')
      .replace(new RegExp(`,?\\s+(?:as|in|into|called|named)\\s+${name}$`), '')
      .replace(new RegExp(`,\\s+${name}\\b`), '')
      .replace(new RegExp(`^.* into ${name}, `), '')
      .replace(/^(?:out|up|down) /, '')
      .replace(/,?\s+(?:at|to|with)\s+(?:-?\d|empty|one\b|zero|the first|the last|position).*$/, '')
      .replace(/[\s.,:;]+$/, '');
    if (m.length > 70) m = m.split(/,| so | because /)[0] ?? m;
    // What is left must still name a thing: "at -1" or "with no chains" does not.
    if (m.length > 2 && m.length <= 70 && !/^(?:at|to|on|in|with|from|above|below|past|whether|that|n\b|as)\s/.test(m) && !m.includes(' = ')) out.set(name, m);
  }
  return out;
}

const shown = (text: string) => plain(text).replace(/^"(.*)"$/, '$1');
const brief = (text: string) => text.length <= 36 && !/^\w*\s?\{|^(?:ƒ|function\b|\[Function)/.test(text);
/** A reason that talks about the listing or about a language is not for someone who reads no code. */
const aboutCode = /\b[Ll]ines? \d|\bJava(?:Script)?\b|C\+\+|Python|\bO\(|overflow|syntax|playground|\bfunction\b/;
const join = (xs: ReadonlyArray<string>) => (xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)!}`);


/** A call or its end, as one job handing a smaller one on. */
function smaller(told: string): { what: string; why: string } {
  const call = /^The code calls (\S+?)(?: with (.*))?\.$/.exec(told);
  if (call !== null) return { what: `Start a smaller job${call[2] === undefined ? '' : `: ${plain(call[2])}`}.`, why: `This job is called ${call[1]!}. The one before it waits until this is finished.` };
  const back = /^(\S+) finishes and gives back (.*)\.$/.exec(told);
  if (back !== null) return { what: `That job is finished. Its result is ${plain(back[2]!)}.`, why: 'The job that was waiting carries on from where it stopped.' };
  return { what: 'That job is finished.', why: 'The job that was waiting carries on from where it stopped.' };
}

export function storyOf(view: View, s: StorySource): Story {
  const lines = s.source.split('\n');
  const note = new Map(s.notes.map((n) => [n.line, n]));
  const means = meanings(lines, s);

  // A written comment belongs to a step only when the two records visited its line equally often.
  const times = (xs: ReadonlyArray<{ readonly line: number }>) => xs.reduce((m, x) => m.set(x.line, (m.get(x.line) ?? 0) + 1), new Map<number, number>());
  const [ran, told] = [times(view.frames), times(s.authored)];
  const byLine = new Map<number, string[]>();
  for (const a of s.authored) if (ran.get(a.line) === told.get(a.line)) byLine.set(a.line, [...(byLine.get(a.line) ?? []), a.explain]);
  const seen = new Map<number, number>();

  const at: number[] = [];
  const frames: ViewFrame[] = [];
  const add = (index: number, f: ViewFrame) => {
    at.push(index);
    frames.push(f);
  };
  const first = view.frames[0];
  if (first !== undefined) {
    const quiet = { ...first, mark: null, vars: first.vars.map((v) => ({ ...v, changed: false })) };
    const [goal, idea] = [plain(s.goal), plain(s.idea)];
    add(0, { ...quiet, word: 'The goal', caption: { what: 'What we want', why: goal, next: '' }, hold: holdFor(goal) });
    if (idea !== '') add(0, { ...quiet, word: 'The idea', caption: { what: 'How we will do it', why: idea, next: '' }, hold: holdFor(idea) });
  }

  view.frames.forEach((f, i) => {
    const text = lines[f.line - 1] ?? '';
    const n = note.get(f.line);
    const nth = seen.get(f.line) ?? 0;
    seen.set(f.line, nth + 1);
    const last = i === view.frames.length - 1;
    const news = f.vars.filter((v) => v.changed);
    const asks = CONDITION.test(text);
    const defines = DEFINES.test(text) && !KEYWORD_CALL.test(text);
    const yes = asks ? wentInside(lines, f.line, view.frames[i + 1]?.line) : null;
    const calls = f.word === 'Calling' || f.word === 'Returning';
    // Nothing to see and nothing decided: a definition, a loop that simply goes round again.
    if (!last && !calls && news.length === 0 && (defines || !asks || (LOOP.test(text) && nth > 0 && yes !== false)) && f.mark === null) return;

    // Working out which neighbour is next is arithmetic once it has been shown: what is decided about it stays.
    if (!last && !calls && !asks && nth > 1 && f.mark === null && news.length > 0 && news.every((v) => NEIGHBOUR.test(v.name))) return;

    const own = byLine.get(f.line)?.[nth];
    const what = n === undefined ? '' : n.what;
    const written = own !== undefined && (what === '' || !own.startsWith(what.slice(0, 24)));
    const now = news.filter((v) => brief(shown(v.text)) && v.text !== 'undefined').slice(0, 3).map((v) => `${v.name} is now ${shown(v.text)}`);
    // "Is it smaller or larger?" has no yes or no, and a comment that already states the outcome needs none.
    const open = written && (!/\?\s*$/.test(own) || /\bor\b[^.]*\?\s*$/.test(own));
    const reply = yes === null || open ? '' : yes ? 'Yes.' : LOOP.test(text) ? 'No, so this part is over.' : 'No.';
    // Why a move is made is said the first times it happens, then left out: the reader knows it.
    const because = calls || n === undefined || nth > 1 || aboutCode.test(n.why) ? '' : plain(n.why);
    const call = calls ? smaller(f.caption.what) : null;
    const closing = last && s.answer !== null;
    const say = closing ? 'Done.' : call !== null ? call.what : written ? plain(own) : plain(instruct(what === '' ? f.caption.what : what));
    const why = closing ? (written ? plain(own) : '') : call !== null ? call.why : [reply, written || now.length === 0 ? '' : `${join(now)}.`].filter((x) => x !== '').join(' ');
    const next = closing ? '' : because === say ? '' : because;
    add(i, { ...f, word: last ? 'Finished' : asks ? 'Deciding' : f.word === 'Running' ? 'Working' : f.word, caption: { what: say, why, next }, hold: holdFor(say, why, next) });
  });

  // The cards keep their places: a name appears when it is first set and then stays in order.
  const order: string[] = [];
  for (const f of frames) for (const v of f.vars) if (!order.includes(v.name)) order.push(v.name);
  const kept = frames.map((f) => {
    const has = new Map(f.vars.map((v) => [v.name, v]));
    return order.flatMap((name): Kept[] => {
      const v = has.get(name);
      if (v === undefined || !brief(shown(v.text))) return [];
      return [{ name, text: shown(v.text), means: means.get(name) ?? '', changed: v.changed }];
    });
  });
  return {
    frames,
    kept,
    legend: view.legend,
    scene: (canvas) => {
      const inner = view.scene(canvas);
      return { show: (k, ms) => inner.show(at[k]!, ms), refreshTheme: () => inner.refreshTheme(), destroy: () => inner.destroy() };
    },
  };
}
