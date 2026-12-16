import type { ObjState, ObjectsRun, ObjStep } from './objects.js';
import { PROP_HEIGHT, PROP_SIZE } from './props.js';
import { plainName, THING_JOB, thingOf } from './things.js';
import type { View, ViewFrame } from './view.js';
import { extentOf, framing, type Bounds, type Link, type Obj, type Role, type Title, type World } from './world.js';
import { WorldScene } from './WorldScene.js';

/**
 * A design at work, told as people at a counter: a request comes in on the left, the objects that
 * deal with it stand in order to its right, each drawn as the thing it is, with what it holds
 * written under it. Every class has one place; it shows the object of that class at work now.
 */

const W = 3.9;
const ACROSS = 1.5;
const DOWN = 0.6;
const ROW = 0.6;
const PLATE = 0.72;
const ROWS = 5;
/** Up to this many classes stay on stage all the time; with more, only those a request needs. */
const ALWAYS = 3;
const MOST = 8;
const TALL = 3;
const NARROW_PX = 560;
const cut = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);
/** Short forms programmers write, said in full. */
const FULL: Readonly<Record<string, string>> = { tx: 'transaction', txs: 'transactions', txn: 'transaction', txns: 'transactions', acc: 'account', acct: 'account', amt: 'amount', qty: 'quantity', num: 'number', cnt: 'count', idx: 'index', msg: 'message', msgs: 'messages', emp: 'employee', mgr: 'manager', dept: 'department', addr: 'address', prev: 'previous', curr: 'current', topup: 'top up', cfg: 'settings', config: 'settings', dst: 'to', src: 'from' };
const spaced = (t: string) => t.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/_/g, ' ').trim().toLowerCase().split(' ').map((w) => FULL[w] ?? w).join(' ');
const value = (t: string) => (t === 'null' || t === 'nothing' ? 'none' : t === 'true' ? 'yes' : t === 'false' ? 'no' : t);
/** The fields that tell one object from another of its class, best first. */
const NAMES = ['id', 'plate', 'name', 'title', 'code', 'sku', 'user', 'email', 'label', 'number', 'key'];
const HELD = /^(?:empty|\d+ (?:entry|entries|items?))$/;

/** One line under a thing: a heading over a list, or a name and its value. */
interface Row {
  readonly id: string;
  readonly left: string;
  readonly right: string | null;
  /** The list it belongs to, or null. */
  readonly of: string | null;
}
interface Told {
  readonly event: ObjStep['event'];
  readonly request: number;
  readonly held: ReadonlyMap<number, ObjState>;
  readonly before: ReadonlyMap<number, ObjState>;
  readonly calls: ReadonlyArray<Call>;
  readonly answered: Call | null;
  /** The object each class shows. */
  readonly at: ReadonlyMap<string, number>;
  readonly op: string | null;
  readonly reply: string | null;
}
interface Call {
  readonly from: number | null;
  readonly to: number;
  readonly method: string;
  readonly args: string;
  readonly key: string;
}

export function objectsView(run: Extract<ObjectsRun, { kind: 'ok' }>): View {
  const { steps } = run;
  const classOf = new Map<number, string>();
  const total = new Map<string, number>();
  const nth = new Map<number, number>();
  const identity = new Map<number, string>();
  const busy = new Map<string, number>();
  for (const s of steps) {
    for (const o of s.changed) {
      if (!classOf.has(o.id)) {
        classOf.set(o.id, o.cls);
        total.set(o.cls, (total.get(o.cls) ?? 0) + 1);
        nth.set(o.id, total.get(o.cls)!);
      }
      if (!identity.has(o.id)) {
        const f = new Map(o.fields.map(([k, v]) => [k.toLowerCase(), v]));
        const n = NAMES.map((k) => f.get(k)).find((v) => v !== undefined && v !== '' && v !== 'null' && v !== 'nothing' && !HELD.test(v));
        if (n !== undefined) identity.set(o.id, cut(n, 14));
      }
    }
    if (s.event.kind === 'call') {
      const c = classOf.get(s.event.to);
      if (c !== undefined) busy.set(c, (busy.get(c) ?? 0) + 1);
    }
  }
  // Two objects of a class with the same name are told apart by number instead.
  const shared = new Set<string>();
  const seen = new Set<string>();
  for (const [id, n] of identity) {
    const k = `${classOf.get(id) ?? ''} ${n}`;
    if (seen.has(k)) shared.add(k);
    seen.add(k);
  }
  const ownName = (id: number): string => {
    const n = identity.get(id);
    return n === undefined || shared.has(`${classOf.get(id) ?? ''} ${n}`) ? String(nth.get(id) ?? '') : n;
  };
  const called = (id: number): string => {
    const c = classOf.get(id);
    if (c === undefined) return 'an object';
    return (total.get(c) ?? 0) > 1 ? `${plainName(c)} ${ownName(id)}` : plainName(c);
  };
  // The recorder numbers objects over the whole run; a reader is given their names.
  const rename = (t: string) => t.replace(/\b([A-Za-z_$][\w$]*) (\d+)\b/g, (all, c: string, n: string) => (classOf.get(Number(n) - 1) === c ? called(Number(n) - 1) : all));
  const heldId = (t: string): number | null => {
    const m = /^([A-Za-z_$][\w$]*) (\d+)$/.exec(t);
    return m !== null && classOf.get(Number(m[2]) - 1) === m[1] ? Number(m[2]) - 1 : null;
  };

  // ---- what an object holds, in lines
  /** An object inside a list, by what it says about itself: its first plain facts. */
  const facts = (id: number, held: ReadonlyMap<number, ObjState>, named: string): string => {
    const said = (held.get(id)?.fields ?? []).filter(([, v]) => !HELD.test(v) && v !== '' && v !== 'a function' && v !== 'an object' && v !== 'null' && v !== 'nothing').flatMap(([k, v]) => {
      const inner = heldId(v);
      const t = inner === null ? v : ownName(inner);
      if (t === named || t === identity.get(id) || t.length > 14 || !/^[\w .,:%-]+$/.test(t)) return [];
      return [v === 'true' ? spaced(k) : v === 'false' ? '' : t];
    }).filter((t) => t !== '');
    return said.length === 0 ? plainName(classOf.get(id) ?? '') : said.slice(0, 2).join(', ');
  };
  const rowsOf = (id: number, held: ReadonlyMap<number, ObjState>): Row[] => {
    const o = held.get(id);
    if (o === undefined) return [];
    const lists = new Map(o.inside ?? []);
    return o.fields.flatMap(([k, v]): Row[] => {
      const name = spaced(k);
      const list = lists.get(k);
      if (list !== undefined && list.length > 0) {
        const times = new Map<string, number>();
        return [
          { id: k, left: `${name} (${String(Math.max(list.length, Number.parseInt(v, 10) || 0))})`, right: null, of: k },
          ...list.map(([n, x]): Row => {
            const inner = heldId(x);
            const left = n !== '' ? rename(n) : inner !== null ? ownName(inner) : '';
            const right = inner === null ? value(rename(x)) : facts(inner, held, left);
            const once = `${left}|${n === '' && inner === null ? right : ''}`;
            times.set(once, (times.get(once) ?? 0) + 1);
            return { id: `${k}/${once}#${String(times.get(once))}`, left, right, of: k };
          }),
        ];
      }
      // A part it works with stands on stage itself; the rods show that better than a line would.
      const part = heldId(v);
      if (part !== null && busy.has(classOf.get(part) ?? '')) return [];
      if (v === 'a function' || v === 'an object') return [];
      return [{ id: k, left: name, right: part === null ? value(v) : ownName(part) === String(nth.get(part) ?? '') ? called(part) : ownName(part), of: null }];
    });
  };
  /** What fits, the changed lines first of all. */
  const fitted = (rows: Row[], hot: ReadonlySet<string>): Row[] => {
    const out = [...rows];
    while (out.length > ROWS) {
      const size = (r: Row) => out.filter((x) => x.of === r.of).length;
      const spare = out.filter((r) => !hot.has(r.id) && r.right !== null && (r.of === null || size(r) > 2)).sort((a, b) => (b.of === null ? 1 : size(b)) - (a.of === null ? 1 : size(a)));
      const go = spare[0];
      if (go === undefined) break;
      // Of a list the oldest goes first; of single facts, the last.
      const last = go.of === null ? spare.filter((r) => r.of === null).at(-1)! : go;
      out.splice(out.indexOf(last), 1);
    }
    return out.slice(0, ROWS);
  };

  // ---- the run, step by step
  const told: Told[] = [];
  {
    const held = new Map<number, ObjState>();
    const at = new Map<string, number>();
    const calls: Call[] = [];
    let request = 0;
    let op: string | null = null;
    let reply: string | null = null;
    steps.forEach((s, i) => {
      const before = new Map(held);
      for (const o of s.changed) {
        held.set(o.id, o);
        if (!at.has(o.cls)) at.set(o.cls, o.id);
      }
      const e = s.event;
      let answered: Call | null = null;
      if (e.kind === 'op') {
        request++;
        op = e.text;
        reply = null;
        calls.length = 0;
      } else if (e.kind === 'new') at.set(classOf.get(e.id) ?? '', e.id);
      else if (e.kind === 'call') {
        if (e.from === null) reply = null;
        calls.push({ from: e.from, to: e.to, method: e.method, args: rename(e.args), key: `m${String(i)}` });
        at.set(classOf.get(e.to) ?? '', e.to);
        if (e.from !== null) at.set(classOf.get(e.from) ?? '', e.from);
      } else {
        answered = calls.pop() ?? null;
        at.set(classOf.get(e.to) ?? '', e.to);
        if (e.from !== null) at.set(classOf.get(e.from) ?? '', e.from);
        if (e.from === null) reply = e.threw ? `refused: ${e.value}` : e.value === 'nothing' ? 'done' : value(rename(e.value));
      }
      told.push({ event: e, request, held: new Map(held), before, calls: [...calls], answered, at: new Map(at), op, reply });
    });
  }
  const requests = told.at(-1)?.request ?? 0;

  // ---- who stands where
  const stations = [...busy].sort((a, b) => b[1] - a[1]).slice(0, MOST).map(([c]) => c);
  const depth = new Map<string, number>();
  {
    const edges = steps.flatMap((s) => (s.event.kind === 'call' ? [[s.event.from === null ? null : (classOf.get(s.event.from) ?? null), classOf.get(s.event.to) ?? ''] as const] : []));
    let ring: Array<string | null> = [null];
    for (let d = 1; ring.length > 0 && d < 20; d++) {
      const next: string[] = [];
      for (const [a, b] of edges) if (ring.includes(a) && !depth.has(b)) {
        depth.set(b, d);
        next.push(b);
      }
      ring = next;
    }
  }
  const groups = new Map<number, Set<string>>();
  for (const t of told) {
    const g = groups.get(t.request) ?? new Set<string>();
    groups.set(t.request, g);
    for (const c of [...t.calls, ...(t.answered === null ? [] : [t.answered])]) for (const id of [c.from, c.to]) if (id !== null) g.add(classOf.get(id) ?? '');
  }
  const front = [...stations].sort((a, b) => (depth.get(a) ?? 9) - (depth.get(b) ?? 9) || (busy.get(b) ?? 0) - (busy.get(a) ?? 0));
  const fullCast = (request: number): string[] => {
    if (stations.length <= ALWAYS) return front;
    const g = groups.get(request) ?? new Set<string>();
    const need = front.filter((c) => g.has(c));
    return need.length === 0 ? front.slice(0, ALWAYS) : need;
  };
  /** Who asks whom, by class, over the whole run. */
  const askers = new Map<string, Set<string>>();
  for (const s of steps) if (s.event.kind === 'call') {
    const to = classOf.get(s.event.to) ?? '';
    askers.set(to, (askers.get(to) ?? new Set<string>()).add(s.event.from === null ? '' : (classOf.get(s.event.from) ?? '')));
  }
  /**
   * The places of a request. On a crowded stage, parts of the same kind asked by the same one (six
   * chess pieces, four rules) share a place, which shows the one at work. A place is named after its first class.
   */
  const shares = new Map<number, ReadonlyMap<string, string>>();
  const sharesOf = (request: number): ReadonlyMap<string, string> => {
    const had = shares.get(request);
    if (had !== undefined) return had;
    const cast = fullCast(request);
    const kin = new Map<string, string[]>();
    for (const c of cast) {
      const k = `${thingOf(c)} ${[...(askers.get(c) ?? [])].sort().join()}`;
      kin.set(k, [...(kin.get(k) ?? []), c]);
    }
    const of = new Map<string, string>();
    for (const g of kin.values()) for (const c of g) of.set(c, cast.length > 4 && g.length > 1 ? g[0]! : c);
    shares.set(request, of);
    return of;
  };
  const castOf = (request: number): string[] => [...new Set(sharesOf(request).values())];
  // Each place is as tall as the most its object ever shows, so nothing below it moves.
  const room = new Map<string, number>();
  for (const t of told) for (const [cls, c] of [...sharesOf(t.request), ...stations.map((x) => [x, x] as const)]) {
    const id = t.at.get(cls);
    if (id !== undefined) room.set(c, Math.max(room.get(c) ?? 0, Math.min(ROWS, rowsOf(id, t.held).length)));
  }
  const asked = (op: string | null): Array<readonly [string, string]> => {
    const rest = op === null || !op.includes(': ') ? '' : op.slice(op.indexOf(': ') + 2);
    return rest === '' ? [] : rest.split(/, (?=[A-Za-z_]\w* )/).map((p) => [spaced(p.slice(0, p.indexOf(' '))), p.slice(p.indexOf(' ') + 1)] as const).slice(0, 5);
  };
  const mostAsked = Math.max(1, ...told.map((t) => asked(t.op).length));
  const heightOf = (rows: number) => PROP_HEIGHT + 0.12 + PLATE + rows * ROW;
  const ASK = '(ask)';
  const placed = new Map<string, ReadonlyMap<string, { x: number; top: number }>>();
  const layout = (cast: ReadonlyArray<string>) => {
    const had = placed.get(cast.join());
    if (had !== undefined) return had;
    const columns: string[][] = [[ASK]];
    let d = -1;
    for (const c of cast) {
      const own = depth.get(c) ?? 9;
      const last = columns.at(-1)!;
      // The front object stands alone beside the request. Behind it, a column is filled before the next.
      // Two that talk to each other stand side by side, so a message never crosses a third.
      const talks = last.some((x) => askers.get(c)?.has(x) === true || askers.get(x)?.has(c) === true);
      if (columns.length === 1 || talks || (columns.length === 2 && own > d) || last.length >= (cast.length > 5 ? TALL : 2)) columns.push([c]);
      else last.push(c);
      d = own;
    }
    const tall = (c: string) => heightOf(c === ASK ? mostAsked + 2 : (room.get(c) ?? 0));
    const at = new Map<string, { x: number; top: number }>();
    columns.forEach((col, i) => {
      const h = col.reduce((a, c) => a + tall(c) + DOWN, -DOWN);
      let top = h / 2;
      for (const c of col) {
        at.set(c, { x: (i - (columns.length - 1) / 2) * (W + ACROSS), top });
        top -= tall(c) + DOWN;
      }
    });
    placed.set(cast.join(), at);
    return at;
  };

  const introduced = new Set<string>();
  const made = told.map((t, i): { world: World; frame: ViewFrame; pair: ReadonlyArray<string> } => {
    const e = t.event;
    const cast = castOf(t.request);
    const at = layout(cast);
    const share = sharesOf(t.request);
    const placeOf = (id: number | null) => (id === null ? ASK : (share.get(classOf.get(id) ?? '') ?? ''));
    /** Who stands in a place now: of those who share it, the last to have been at work. */
    const standing = new Map<string, number>();
    const last = [...told.slice(0, i + 1)].reverse();
    for (const c of cast) {
      const ours = [...share].flatMap(([cls, p]) => (p === c ? [cls] : []));
      if (ours.length === 1) {
        const id = t.at.get(c);
        if (id !== undefined) standing.set(c, id);
        continue;
      }
      const at1 = last.find((x) => x.event.kind !== 'op' && ours.includes(classOf.get(x.event.kind === 'new' ? x.event.id : x.event.to) ?? ''))?.event;
      const id = at1 === undefined || at1.kind === 'op' ? ours.map((x) => t.at.get(x)).find((x) => x !== undefined) : at1.kind === 'new' ? at1.id : at1.to;
      if (id !== undefined) standing.set(c, id);
    }
    const active = t.calls.at(-1);
    const waiting = new Set(t.calls.slice(0, -1).map((c) => c.to));
    const threw = e.kind === 'return' && e.threw;

    // ---- in words
    const who = (id: number | null) => (id === null ? 'The program' : called(id));
    let what = '';
    let why = '';
    let word = '';
    const job = (c: string): string => {
      if (introduced.has(c)) return '';
      introduced.add(c);
      return THING_JOB[thingOf(c)];
    };
    if (e.kind === 'op') [word, what, why] = ['Next request', `Request ${String(t.request)}: ${t.op ?? ''}.`, 'Someone outside asks the system to do something.'];
    else if (e.kind === 'new') {
      const c = classOf.get(e.id) ?? 'object';
      const own = (total.get(c) ?? 0) > 1 && identity.has(e.id) ? `, ${ownName(e.id)},` : '';
      [word, what, why] = [t.request === 0 ? 'Getting ready' : 'Creating', `A new ${plainName(c)}${own} is created.`, job(c)];
    } else if (e.kind === 'call') {
      const c = classOf.get(e.to) ?? '';
      word = 'Asking';
      what = `${who(e.from)} asks ${called(e.to)}: ${spaced(e.method)}${e.args === '' ? '' : ` (${rename(e.args)})`}.`;
      why = job(c);
      if (why === '' && e.from !== null) why = `${who(e.from)} waits for the answer.`;
    } else {
      word = e.threw ? 'Refused' : 'Answering';
      what = e.threw ? `${called(e.to)} refuses: ${e.value}.` : e.value === 'nothing' ? `${called(e.to)} is done.` : `${called(e.to)} answers: ${value(rename(e.value))}.`;
      if (e.from === null) why = 'That is the reply to the request.';
    }

    // ---- what changed, over everything on stage and off it
    const isNew = (id: number, r: Row) => !rowsOf(id, t.before).some((x) => x.id === r.id);
    const hotOf = (id: number): Map<string, Row> => {
      if (!t.before.has(id)) return new Map();
      const old = new Map(rowsOf(id, t.before).map((r) => [r.id, r.right]));
      return new Map(rowsOf(id, t.held).flatMap((r) => (r.right !== null && old.get(r.id) !== r.right ? [[r.id, r] as const] : [])));
    };
    const shownIds = cast.flatMap((c) => standing.get(c) ?? []);
    const edits = shownIds.flatMap((id) =>
      [...hotOf(id).values()].map((r) => `${called(id)}: ${r.of === null ? `${r.left} is now ${r.right ?? ''}` : isNew(id, r) ? `${spaced(r.of)} now has ${[r.left, r.right ?? ''].filter((x) => x !== '').join(': ')}` : r.left === '' ? `${spaced(r.of)} now has ${r.right ?? ''}` : `${spaced(r.of)}, ${r.left} is now ${r.right ?? ''}`}`),
    );
    if (edits.length > 0) why = `${edits.slice(0, 2).join('. ')}.`;

    // ---- on stage
    const objs: Obj[] = [];
    const titles: Title[] = [];
    const stand = (key: string, prop: NonNullable<Obj['prop']>, name: string, role: Role, rows: ReadonlyArray<{ left: string; right: string | null; role: Role }>, ghost: boolean) => {
      const p = at.get(key)!;
      const foot = p.top - PROP_HEIGHT;
      const size = PROP_SIZE[prop];
      const dim = ghost ? { dim: true } : {};
      objs.push({ key: `${key}@`, shape: 'block', x: p.x, y: foot, w: size.w, h: PROP_HEIGHT, d: size.d, label: '', role: 'idle', prop, ...dim });
      objs.push({ key, shape: 'block', x: p.x, y: foot - 0.12 - PLATE, w: W, h: PLATE, d: 0.7, label: cut(name, 24), role, ...dim });
      rows.forEach((r, n) => {
        const y = foot - 0.12 - PLATE - (n + 1) * ROW;
        const k = `${key}=${String(n)}`;
        const lit = r.role === 'changed';
        if (r.right === null || r.left === '') objs.push({ key: `${k}a`, shape: 'block', x: p.x, y, w: W - 0.1, h: ROW - 0.05, d: 0.36, label: cut(r.right ?? r.left, 34), role: r.role, lift: lit });
        else {
          // The longer side gets the room.
          const share = Math.min(0.66, Math.max(0.34, (r.left.length + 2) / (r.left.length + r.right.length + 4)));
          const w = (W - 0.1) * share;
          objs.push({ key: `${k}a`, shape: 'block', x: p.x - (W - 0.1 - w) / 2, y, w: w - 0.04, h: ROW - 0.05, d: 0.36, label: cut(r.left, 22), role: lit ? 'changed' : 'muted', lift: lit });
          objs.push({ key: `${k}b`, shape: 'block', x: p.x + w / 2, y, w: W - 0.1 - w, h: ROW - 0.05, d: 0.36, label: cut(r.right, 26), role: r.role, lift: lit });
        }
      });
    };
    const params = asked(t.op);
    stand(
      ASK,
      t.reply === null ? 'asking' : 'answered',
      t.op === null ? 'The program starts' : cut(spaced(t.op.split(': ')[0] ?? ''), 26),
      e.kind === 'op' ? 'changed' : t.reply !== null ? (threw ? 'bad' : 'done') : t.calls.length > 0 ? 'wait' : 'idle',
      [...params.map(([left, right]) => ({ left, right, role: 'idle' as Role })), ...(t.reply === null ? [] : [{ left: 'reply', right: null, role: 'muted' as Role }, { left: t.reply, right: null, role: (threw ? 'bad' : 'done') as Role }])],
      false,
    );
    titles.push({ key: 'ask#t', x: at.get(ASK)!.x, y: at.get(ASK)!.top + 0.35, text: t.request === 0 ? 'getting ready' : `request ${String(t.request)} of ${String(requests)}` });
    for (const c of cast) {
      const id = standing.get(c);
      if (id === undefined || !t.held.has(id)) {
        stand(c, thingOf(c), plainName(c), 'muted', [{ left: 'not made yet', right: null, role: 'muted' }], true);
        continue;
      }
      const hot = hotOf(id);
      const role: Role = e.kind === 'new' && e.id === id ? 'changed' : active?.to === id && e.kind !== 'new' ? 'active' : t.answered?.to === id ? (threw ? 'bad' : 'done') : active?.to === id || waiting.has(id) ? 'wait' : 'idle';
      stand(c, thingOf(classOf.get(id) ?? c), called(id), role, fitted(rowsOf(id, t.held), new Set(hot.keys())).map((r) => ({ left: r.left, right: r.right, role: hot.has(r.id) ? 'changed' : r.right === null ? 'muted' : 'idle' })), false);
    }
    const links: Link[] = [...t.calls, ...(t.answered === null ? [] : [t.answered])].flatMap((c): Link[] => {
      const [a, b] = [placeOf(c.from), placeOf(c.to)];
      if (!at.has(a) || !at.has(b) || a === b) return [];
      const over = c === t.answered;
      const level = Math.abs(at.get(a)!.x - at.get(b)!.x) > 0.1;
      // An answer travels back the way the question came.
      return [{ key: c.key, from: `${over ? b : a}@`, to: `${over ? a : b}@`, big: true, directed: true, over: true, bend: level ? 0.3 : 0.05, role: over ? (threw ? 'bad' : 'done') : c === active ? 'active' : 'wait', ...(over || c === active && t.answered === null ? { label: over && e.kind === 'return' ? cut(e.value === 'nothing' ? 'done' : value(rename(e.value)), 20) : cut(`${spaced(c.method)}${c.args === '' ? '' : `: ${c.args}`}`, 22) } : {}) }];
    });
    const now = e.kind === 'call' || e.kind === 'return' ? [placeOf(e.from), placeOf(e.to)] : e.kind === 'new' ? [placeOf(e.id)] : [ASK];
    const onStage = now.filter((k) => at.has(k));
    return {
      world: { objs, links, tags: [], titles },
      pair: onStage.length === 0 ? [ASK] : onStage,
      frame: {
        line: steps[i]!.line ?? -1,
        vars: [],
        word,
        stats: [['Objects', String(t.held.size)]],
        pointers: [],
        mark: e.kind === 'op' ? 'pass' : null,
        caption: { what, why, next: '' },
        summary: `${String(t.held.size)} objects: ${cut([...t.held.keys()].map(called).join(', '), 200)}. ${cut(shownIds.map((id) => `${called(id)} holds ${rowsOf(id, t.held).filter((r) => r.right !== null).map((r) => `${r.left} ${r.right ?? ''}`.trim()).join(', ') || 'nothing yet'}`).join('. '), 400)}.`,
      },
    };
  });
  // The camera holds still while a request is dealt with.
  const wide: Bounds[] = [];
  for (let i = 0; i < made.length; ) {
    let j = i;
    while (j < made.length && castOf(told[j]!.request).join() === castOf(told[i]!.request).join()) j++;
    const group = made.slice(i, j).map((m) => m.world);
    wide.push(...framing(group, extentOf(group[0]!) ?? { x0: -1, x1: 1, y0: 0, y1: 1 }, group.length + 1));
    i = j;
  }
  /** On a phone: only the two that are talking. */
  const close = made.map((m, i): Bounds => {
    const objs = m.world.objs.filter((o) => m.pair.some((k) => o.key === k || o.key === `${k}@` || o.key.startsWith(`${k}=`)));
    return extentOf({ objs, links: [], tags: [], titles: m.pair.includes(ASK) ? m.world.titles : [] }) ?? wide[i]!;
  });
  return {
    frames: made.map((m, i) => ({ ...m.frame, caption: { ...m.frame.caption, next: made[i + 1] === undefined ? '' : `Next: ${made[i + 1]!.frame.caption.what}` } })),
    legend: [['compare', 'Working now'], ['read', 'Waiting'], ['swap', 'Just changed'], ['fixed', 'Answered']],
    scene: (canvas) => {
      const width = canvas.getBoundingClientRect().width || canvas.clientWidth || 1024;
      const views = width < NARROW_PX ? close : wide;
      const w = new WorldScene(canvas, views[0]!);
      return { show: (n, ms) => w.setWorld(made[n]!.world, ms, views[n]!), refreshTheme: () => w.refreshTheme(), destroy: () => w.destroy() };
    },
  };
}
