import { argText, bare, short, type Linked, type Panel, type Part, type PartFacts } from './parts.js';
import type { Fill } from './fillTable.js';
import type { StructFrame, StructStep } from './structure.js';

/**
 * One or two plain sentences for a step. Everything said is read off two recorded pictures and
 * the line that ran between them; a step that changed nothing says so.
 */

export interface Telling {
  readonly text: string;
  readonly lines: ReadonlyArray<string>;
  readonly step: StructStep;
  readonly after: StructStep | undefined;
  /** 1 when the line entered a call, -1 when it came back from one. */
  readonly deeper: number;
  readonly was: ReadonlyArray<Part>;
  readonly now: ReadonlyArray<Part>;
  readonly facts: ReadonlyMap<string, PartFacts>;
  readonly recursive: boolean;
  /** The recursion is drawn as a tree of calls. */
  readonly branching: boolean;
}

type Told = Pick<StructFrame, 'word' | 'caption' | 'notable'>;
/** What changed, why it matters, and a word for the status bar. Empty `said` means nothing changed. */
interface News {
  readonly said: ReadonlyArray<string>;
  readonly word: string;
  readonly why: string;
}
const NONE: News = { said: [], word: '', why: '' };
const news = (word: string, said: ReadonlyArray<string>, why = ''): News => (said.length === 0 ? NONE : { said, word, why });

const words = (xs: ReadonlyArray<string>) => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${String(xs[xs.length - 1])}`);
const verb = (n: number, one: string, many: string) => (n === 1 ? one : many);

export function narrate(t: Telling): Told {
  const say = (word: string, what: string, why = '', notable = false): Told => ({ word, notable, caption: { what, why, next: '' } });
  if (t.after === undefined) return say('Finished', 'The code is finished.', '', true);

  const top = t.after.stack?.frames.at(-1);
  if (t.deeper > 0) {
    const args = top?.args.flatMap(([k, v]) => (argText(v) === null ? [] : [`${k} = ${String(argText(v))}`])).slice(0, 4) ?? [];
    return say('Calling', `The code calls ${top?.fn ?? 'a function'}${args.length > 0 ? ` with ${words(args)}` : ''}.`, t.branching ? 'A new branch grows. The call above it waits for it to finish.' : t.recursive ? 'A new call goes on top of the pile. The ones below wait for it to finish.' : 'The code that called it waits until it comes back.', true);
  }
  if (t.deeper < 0) {
    const r = t.after.returned;
    const gave = r !== undefined && !/^(null|None|undefined|void)?$/.test(r.value);
    return say('Returning', gave ? `${r.func} finishes and gives back ${short(r.value, 40)}.` : 'This call is finished.', `The code carries on in ${top?.fn ?? 'the call below'}, where it had stopped.`, true);
  }

  const earlier = new Map(t.was.map((p) => [p.name, p]));
  const all = t.now.filter((p) => !p.dim).map((p) => tellPart(p, earlier.get(p.name), t.facts.get(p.name)));
  // A change to the data is the news; a pointer that moved along with it comes after.
  const told = all.filter((n) => n.said.length > 0).sort((a, b) => Number(a.word === 'Moving') - Number(b.word === 'Moving'));
  const first = told[0];
  if (first !== undefined) {
    const said = first.word === 'Moving' ? first.said : told.filter((n) => n.word !== 'Moving').flatMap((n) => n.said);
    return say(first.word, said.slice(0, 2).join(' '), first.why, true);
  }

  const asked = question(t);
  if (asked !== null) return say('Checking', asked.what, asked.why);
  const before = new Map(t.step.vars);
  const moved = t.after.vars.filter(([n, v]) => before.get(n) !== v && bare(v).length <= 40);
  if (moved.length > 0) return say('Running', `${words(moved.slice(0, 3).map(([n, v]) => `${n} is now ${/^\w* ?\{/.test(v) ? bare(v) : v}`))}.`);
  if (/^\s*return\b/.test(t.text)) return say('Returning', 'The code is ready to give its answer.');
  if (/^\s*break\b/.test(t.text)) return say('Running', 'The code leaves the loop.');
  if (/^\s*continue\b/.test(t.text)) return say('Running', 'The code goes straight to the next turn of the loop.');
  const check = /^\s*(?:\}\s*)?(?:else\s+)?(?:if|while)\s*\((.*)$/.exec(t.text) ?? /^\s*(?:if|elif|while)\s+(.*?):/.exec(t.text);
  if (check !== null) return say('Checking', `The code checks: ${short(condition(check[1] ?? ''), 70)}`, 'Nothing in the picture changes.');
  return say('Running', 'This line runs. Nothing in the picture changes.');
}

/** The text up to the bracket that closes a condition. */
function condition(rest: string): string {
  let depth = 1;
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === '(') depth++;
    else if (rest[i] === ')' && --depth === 0) return rest.slice(0, i);
  }
  return rest;
}

/** An `if` or `while` whose body starts on the next line: where the code went is the answer. */
function question(t: Telling): { what: string; why: string } | null {
  const m = /^\s*(?:\}\s*)?(?:else\s+)?(if|elif|while)\b\s*(.*?)\s*[{:]\s*(?:\/\/.*|#.*)?$/.exec(t.text);
  if (m === null || t.after === undefined) return null;
  const rest = t.lines.slice(t.step.line);
  const at = rest.findIndex((l) => l.trim() !== '' && !/^\s*(\/\/|#)/.test(l));
  if (at < 0) return null;
  const test = (m[2] ?? '').replace(/^\((.*)\)$/, '$1');
  const yes = t.after.line === t.step.line + at + 1;
  return { what: `The code asks: ${short(test, 70)}?`, why: yes ? 'Yes, so it goes inside.' : m[1] === 'while' ? 'No, so the loop is over.' : 'No, so it skips this part.' };
}

function tellPart(p: Part, o: Part | undefined, f: PartFacts | undefined): News {
  if (p.kind === 'group') {
    if (o?.kind !== 'group') return NONE;
    const came = p.items.filter((x) => !o.items.some((y) => y.id === x.id)).map((x) => bare(x.label));
    const left = o.items.filter((x) => !p.items.some((y) => y.id === x.id)).map((x) => bare(x.label));
    return news(
      'Updating',
      [...(left.length > 0 ? [`${words(left)} ${verb(left.length, 'leaves', 'leave')} ${p.name}.`] : []), ...(came.length > 0 ? [`${words(came)} ${verb(came.length, 'joins', 'join')} ${p.name}.`] : [])],
      `${p.name} holds the nodes that still have to be handled.`,
    );
  }
  if (p.kind === 'viz') return o?.kind === 'viz' ? tellLinked(p.viz, o.viz) : NONE;
  if (p.kind === 'ntree') return tellMoves(p.marks, o?.kind === 'ntree' ? o.marks : {}, (i) => `node ${p.labels[i] ?? String(i)}`);
  if (p.kind === 'fill') return tellFill(p.name, p.fill);
  if (p.kind !== 'panel' || f === undefined) return NONE;
  return tellPanel(p.panel, o?.kind === 'panel' ? o.panel : undefined, f);
}

type Marks = Readonly<Record<string, number | null>>;
function tellMoves(now: Marks, was: Marks, label: (id: number) => string): News {
  const said = Object.entries(now)
    .filter(([k, id]) => was[k] !== id)
    .map(([k, id]) => (id === null ? `${k} is now null` : k in was ? `${k} moves to ${label(id)}` : `${k} points at ${label(id)}`));
  return said.length === 0 ? NONE : news('Moving', [`${words(said.slice(0, 3))}.`]);
}

function tellLinked(v: Linked, o: Linked): News {
  if (v.kind === 'list' && o.kind === 'list') {
    const val = new Map(v.nodes.map((n) => [n.id, bare(String(n.value))]));
    const was = new Map(o.nodes.map((n) => [n.id, n]));
    const said: string[] = [];
    let why = '';
    for (const n of v.nodes) {
      const b = was.get(n.id);
      const me = bare(String(n.value));
      if (b === undefined) said.push(`A new node holding ${me} is made.`);
      else if (b.next !== n.next) {
        said.push(n.next === null ? `${me} no longer points at anything.` : n.next === -1 ? `${me} now points somewhere that is not drawn.` : `${me} now points at ${val.get(n.next) ?? '?'}.`);
        why = 'The numbers stay where they are. Only the arrow changes.';
      } else if (String(b.value) !== String(n.value)) said.push(`${bare(String(b.value))} becomes ${me}.`);
    }
    return said.length > 0 ? news('Relinking', said, why) : tellMoves(v.marks, o.marks, (id) => val.get(id) ?? '?');
  }
  if (v.kind === 'tree' && o.kind === 'tree') {
    const val = new Map(v.nodes.map((n) => [n.id, bare(String(n.value))]));
    const was = new Map(o.nodes.map((n) => [n.id, n]));
    const said: string[] = [];
    for (const n of v.nodes) {
      const b = was.get(n.id);
      const me = bare(String(n.value));
      if (b === undefined) {
        said.push(`A new node holding ${me} is made.`);
        continue;
      }
      for (const side of ['left', 'right'] as const) {
        const kid = n[side];
        if (b[side] !== kid) said.push(kid === null ? `${me} has no ${side} child any more.` : `The ${side} child of ${me} is now ${val.get(kid) ?? '?'}.`);
      }
      if (String(b.value) !== String(n.value)) said.push(`${bare(String(b.value))} becomes ${me}.`);
    }
    return said.length > 0 ? news('Rebuilding', said) : tellMoves(v.learner?.marks ?? {}, o.learner?.marks ?? {}, (id) => val.get(id) ?? '?');
  }
  if (v.kind === 'trie' && o.kind === 'trie') {
    const was = new Map(o.nodes.map((n) => [n.id, n]));
    const said = v.nodes.flatMap((n) => {
      const b = was.get(n.id);
      return b === undefined && n.parent !== null ? [`A new branch for the letter ${n.ch} grows.`] : b !== undefined && b.end === 0 && n.end > 0 ? [`The letter ${n.ch} now ends a word.`] : [];
    });
    if (said.length > 0) return news('Growing', said, 'Words that start the same share the same branches.');
    const ch = new Map(v.nodes.map((n) => [n.id, n.parent === null ? 'the root' : n.ch]));
    return tellMoves(v.learner?.marks ?? {}, o.learner?.marks ?? {}, (id) => ch.get(id) ?? '?');
  }
  if (v.kind === 'graph' && o.kind === 'graph') {
    const fresh = v.settled.filter((i) => !o.settled.includes(i));
    const c = v.learner?.column;
    const d = o.learner?.column;
    const said = [
      ...(fresh.length > 0 ? [`${verb(fresh.length, 'Node', 'Nodes')} ${words(fresh.map(String))} ${verb(fresh.length, 'is', 'are')} marked as visited.`] : []),
      ...(c != null && d != null && c.name === d.name ? c.values.flatMap((x, i) => (x === d.values[i] ? [] : [`${c.name} of node ${String(i)} becomes ${x}.`])) : []),
    ];
    return said.length > 0 ? news('Visiting', said, fresh.length > 0 ? 'Marking it means the code will not start on it twice.' : '') : tellMoves(v.learner?.marks ?? {}, o.learner?.marks ?? {}, (id) => `node ${String(id)}`);
  }
  return NONE;
}

/** A slot filled in: what went in, and the answers it came from. The sum is said only when it adds up. */
function tellFill(name: string, t: Fill): News {
  if (t.target === null) return NONE;
  const value = bare(t.values[t.target] ?? '');
  if (t.reads.length === 0) return news('Starting', [`Slot ${String(t.target)} of ${name} gets ${value}.`], t.whole ? 'This one is known from the start. The others are built from it.' : '');
  const from = t.reads.map((i) => Number(t.values[i]));
  const adds = t.whole && from.length > 1 && from.reduce((a, b) => a + b, 0) === Number(value);
  return news('Filling', [`Slot ${String(t.target)} of ${name} gets ${value}.`], adds ? `${from.join(' + ')} = ${value}. It adds ${from.length === 2 ? 'the two answers' : 'the answers'} already in slots ${words(t.reads.map(String))}.` : `It is worked out from the ${t.reads.length === 1 ? 'answer already in slot' : 'answers already in slots'} ${words(t.reads.map(String))}.`);
}

function tellPanel(p: Panel, o: Panel | undefined, f: PartFacts): News {
  switch (p.type) {
    case 'row':
      return tellRow(p, o?.type === 'row' ? o : undefined, f);
    case 'tree': {
      if (o?.type !== 'tree') return NONE;
      const top = p.values[p.root];
      const why = p.by === 'library' && top !== undefined ? `The top is now ${bare(top)}. A heap always keeps the next one to take on top.` : '';
      if (p.values.length > o.values.length) return news('Heap', [`A value is added to ${p.name}.`], why);
      if (p.values.length < o.values.length) return news('Heap', [`${bare(o.values[o.root] ?? '')} comes off the top of ${p.name}.`], why);
      return p.values.some((v, i) => v !== o.values[i]) ? news('Heap', [`${p.name} is rearranged.`], why) : NONE;
    }
    case 'grid': {
      if (o?.type !== 'grid') return news('Setting up', [`${p.name} is a board of ${String(p.rows.length)} by ${String(p.rows[0]?.length ?? 0)}.`]);
      const diff = p.rows.flatMap((r, i) => r.flatMap((v, j) => (o.rows[i]?.[j] === v ? [] : [`row ${String(i)}, column ${String(j)} becomes ${bare(v)}`])));
      return diff.length === 0 ? NONE : news('Filling', [diff.length > 3 ? `${String(diff.length)} squares of ${p.name} change.` : `In ${p.name}, ${words(diff)}.`]);
    }
    case 'map': {
      const was = new Map(o?.type === 'map' ? o.entries : []);
      const now = new Map(p.entries);
      const added = p.entries.filter(([k]) => !was.has(k));
      const gone = [...was.keys()].filter((k) => !now.has(k)).map(bare);
      const moved = p.entries.filter(([k, v]) => was.has(k) && was.get(k) !== v);
      const said = [
        ...(o === undefined && p.entries.length === 0 ? [`${p.name} starts empty.`] : []),
        ...(added.length === 0 ? [] : p.set ? [`${short(words(added.map(([k]) => bare(k))), 40)} ${verb(added.length, 'goes', 'go')} into ${p.name}.`] : added.length > 3 ? [`${String(added.length)} entries go into ${p.name}.`] : [`${p.name} remembers ${words(added.map(([k, v]) => `${bare(k)} → ${short(bare(v), 16)}`))}.`]),
        ...(moved.length === 0 ? [] : [`In ${p.name}, ${words(moved.slice(0, 3).map(([k, v]) => `${bare(k)} is now ${short(bare(v), 16)}`))}.`]),
        ...(gone.length === 0 ? [] : [`${short(words(gone), 40)} ${verb(gone.length, 'is', 'are')} removed from ${p.name}.`]),
      ];
      return news('Remembering', said, p.set ? 'A set answers one question at once: have I seen this before?' : 'A map finds the value for a key at once, without searching.');
    }
    case 'bits': {
      const rows = p.rows.filter((r) => p.changed.includes(r.label));
      return rows.length === 0 ? NONE : news('Bits', [`${words(rows.slice(0, 3).map((r) => `${r.label} is now ${String(r.value)}`))}.`], 'Each little block is one bit: 1 is on, 0 is off.');
    }
    case 'spans': {
      if (o?.type !== 'spans') return NONE;
      const placed = p.changed.slice(0, 2).flatMap((i) => (p.spans[i] === undefined ? [] : [`${String(p.spans[i][0])} to ${String(p.spans[i][1])}`]));
      return placed.length === 0 ? NONE : news('Placing', [`${words(placed)} ${verb(placed.length, 'is', 'are')} placed in ${p.name}.`]);
    }
    case 'forest': {
      if (o?.type !== 'forest') return NONE;
      const d = p.parent.flatMap((q, i) => (o.parent[i] === q ? [] : [i === q ? `${String(i)} points at itself` : `${String(i)} now points up to ${String(q)}`]));
      return d.length === 0 ? NONE : news('Joining', [`${words(d.slice(0, 3))}.`], 'Follow the arrows up to reach the root.');
    }
  }
}

function tellRow(p: Extract<Panel, { type: 'row' }>, o: Extract<Panel, { type: 'row' }> | undefined, f: PartFacts): News {
  const v = p.values;
  if (o === undefined) return news('Setting up', [v.length === 0 ? `${p.name} starts empty.` : `${p.name} is ready, with ${String(v.length + p.more)} ${p.chars ? verb(v.length, 'letter', 'letters') : verb(v.length, 'item', 'items')}.`]);
  const was = o.values;
  const step = v.length - was.length;
  if (step !== 0) {
    const n = Math.abs(step);
    const [long, less] = step > 0 ? [v, was] : [was, v];
    // The end it happened at is read from which end still matches.
    const atFront = less.length > 0 && !less.every((x, i) => x === long[i]) && less.every((x, i) => x === long[i + n]);
    const front = f.use === 'stack' ? f.topFirst : less.length === 0 ? f.topFirst || f.use === 'queue' : atFront;
    const items = short(words((front ? long.slice(0, n) : long.slice(-n)).map(bare)), 40);
    if (step > 0) {
      const how = f.use === 'stack' ? `${verb(n, 'goes', 'go')} on top of ${p.name}` : f.use === 'queue' ? `${verb(n, 'joins', 'join')} the back of ${p.name}` : `${verb(n, 'is', 'are')} added to ${f.use === 'deque' ? `the ${front ? 'front' : 'back'} of ` : ''}${p.name}`;
      return news('Adding', [`${items} ${how}.`], f.use === 'stack' ? 'A stack is like a pile of plates: the last one on is the first one off.' : f.use === 'queue' ? 'A queue is like a line of people: the first one in is the first one out.' : '');
    }
    if (v.length === 0 && n > 1) return news('Removing', [`${p.name} is emptied.`]);
    const how = f.use === 'stack' ? `${verb(n, 'is', 'are')} taken off the top of ${p.name}` : f.use === 'queue' ? `${verb(n, 'leaves', 'leave')} the front of ${p.name}` : `${verb(n, 'is', 'are')} taken out of ${f.use === 'deque' ? `the ${front ? 'front' : 'back'} of ` : ''}${p.name}`;
    return news('Removing', [`${items} ${how}.`], f.use === 'stack' ? 'Only the top of a stack can be reached.' : f.use === 'queue' ? 'The one that has waited longest goes first.' : '');
  }
  const d = v.flatMap((x, i) => (x === was[i] ? [] : [i]));
  if (d.length === 0) {
    const m = Object.entries(p.marks).filter(([k, i]) => o.marks[k] !== i && v[i] !== undefined);
    return m.length === 0 ? NONE : news('Moving', [`${words(m.slice(0, 3).map(([k, i]) => `${k} ${k in o.marks ? 'moves to' : 'is at'} position ${String(i)} (${short(bare(v[i] as string), 12)})`))}.`]);
  }
  const [a, b] = d;
  if (d.length === 2 && a !== undefined && b !== undefined && v[a] === was[b] && v[b] === was[a]) return news('Swapping', [`${bare(was[a] as string)} and ${bare(was[b] as string)} swap places in ${p.name}.`]);
  return news('Writing', [d.length > 3 ? `${String(d.length)} places in ${p.name} change.` : `In ${p.name}, ${words(d.map((i) => `position ${String(i)} becomes ${short(bare(v[i] as string), 14)}`))}.`]);
}
