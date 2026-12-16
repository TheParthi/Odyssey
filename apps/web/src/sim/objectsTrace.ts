import { LLD_HARNESS, toRunResult } from '@odyssey/engine-lld';
import type { LanguageRunner, ProgramResult, SourceFile } from '../ide/runners/types.js';
import { opText, type ObjectsRun, type ObjStep } from './objects.js';
import { ODY_OBJ, ODY_WATCH, watchJava } from './objectsJava.js';

/**
 * A learner's own Java or Python design, watched at work in the browser's toolchain. The plain
 * program is run too; if watching changed what it gave back, nothing it saw is shown.
 */
export type ObjectsLanguage = 'java' | 'python';

const LIMIT_MS = 5_000;
const MARK = '@@ODYSSEY-OBJ@@';

const refused = (heading: string, message: string): ObjectsRun => ({ kind: 'refused', heading, message });

/** Everything the judge runs: the learner's files, the provided ones and the hidden main. */
export function plainFiles(language: ObjectsLanguage, files: ReadonlyArray<SourceFile>): SourceFile[] {
  const h = LLD_HARNESS[language];
  return [...files, ...h.provided, ...h.hidden.map((f) => (language === 'python' ? { name: 'main.py', content: f.content } : f))];
}

const PY_WATCH = String.raw`import enum, inspect, os, sys, types
OFFSETS = __OFFSETS__
MAX = 600
STEPS, ALL, LAST, STACK, IDS, MAKING, CUT = [], [], [], [], {}, set(), [False]

def _clip(t, room):
    return t[:room - 1] + '\u2026' if len(t) > room else t

def _known(v):
    return type(v) in CLASSES

def _id(o):
    if id(o) not in IDS:
        IDS[id(o)] = len(ALL)
        ALL.append(o)
        LAST.append(None)
    return IDS[id(o)]

def _many(k, one, more):
    return 'empty' if k == 0 else str(k) + ' ' + (one if k == 1 else more)

def _say(v, room):
    if v is None:
        return 'nothing'
    if isinstance(v, enum.Enum):
        return _clip(v.name, room)
    if _known(v):
        return type(v).__name__ + ' ' + str(_id(v) + 1)
    if isinstance(v, bool):
        return 'true' if v else 'false'
    if isinstance(v, (str, int, float)):
        return _clip(str(v), room)
    if isinstance(v, (dict, set, frozenset)):
        return _many(len(v), 'entry', 'entries')
    if isinstance(v, (list, tuple)) or type(v).__name__ == 'deque':
        if 0 < len(v) <= 4 and all(x is None or isinstance(x, (str, int, float)) for x in v):
            return _clip(', '.join(_say(x, 12) for x in v), room)
        return _many(len(v), 'item', 'items')
    if callable(v):
        return 'a function'
    return 'an object'

def _named(k):
    return k.split('__')[-1].lstrip('_') or k

def _raw(o):
    d = dict(getattr(o, '__dict__', {}))
    for c in type(o).__mro__:
        slots = c.__dict__.get('__slots__', ())
        for k in (slots,) if isinstance(slots, str) else slots:
            if k not in ('__dict__', '__weakref__') and hasattr(o, k):
                d[k] = getattr(o, k)
    return d

def _fields(o):
    return [[_named(k), _say(v, 22)] for k, v in _raw(o).items()]

def _inside(o):
    out = []
    for k, v in _raw(o).items():
        if isinstance(v, dict):
            e = [[_say(a, 22), _say(b, 22)] for a, b in list(v.items())[-8:]]
        elif isinstance(v, (list, tuple, set, frozenset)) or type(v).__name__ == 'deque':
            e = [['', _say(x, 22)] for x in list(v)[-8:]]
        else:
            continue
        if e:
            out.append([_named(k), e])
    return out

def _add(event, line):
    if len(STEPS) >= MAX:
        CUT[0] = True
        return
    changed = []
    i = 0
    while i < len(ALL):
        f, e = _fields(ALL[i]), _inside(ALL[i])
        if [f, e] != LAST[i]:
            LAST[i] = [f, e]
            changed.append({'id': i, 'cls': type(ALL[i]).__name__, 'fields': f, 'inside': e})
        i += 1
    STEPS.append({'event': event, 'line': line, 'changed': changed})

def _line(f):
    name = os.path.basename(f.__code__.co_filename)
    return OFFSETS.get(name, 0) + f.__code__.co_firstlineno if name in OFFSETS else None

def _wrap(f, name):
    line = _line(f)
    def watched(self, *a, **k):
        to = _id(self)
        frm = STACK[-1] if STACK else None
        shown = frm != to and id(self) not in MAKING
        if shown:
            _add({'kind': 'call', 'from': frm, 'to': to, 'method': name, 'args': _clip(', '.join(_say(x, 20) for x in [*a, *k.values()]), 44)}, line)
        STACK.append(to)
        try:
            r = f(self, *a, **k)
        except Exception as e:
            STACK.pop()
            if shown:
                _add({'kind': 'return', 'from': frm, 'to': to, 'method': name, 'value': _clip(str(e) or 'an error', 80), 'threw': True}, line)
            raise
        STACK.pop()
        if shown:
            _add({'kind': 'return', 'from': frm, 'to': to, 'method': name, 'value': _say(r, 60), 'threw': False}, line)
        return r
    watched.__name__ = f.__name__
    watched.__doc__ = f.__doc__
    watched.__wrapped__ = f
    return watched

def _wrap_init(f, line):
    def made(self, *a, **k):
        if id(self) in MAKING or not _known(self):
            return f(self, *a, **k)
        MAKING.add(id(self))
        try:
            f(self, *a, **k)
        finally:
            MAKING.discard(id(self))
        if id(self) not in IDS:
            _add({'kind': 'new', 'id': _id(self)}, LINES.get(type(self), line))
    made.__wrapped__ = f
    return made

import simulation
CLASSES, LINES = set(), {}
for m in [m for m in list(sys.modules.values()) if os.path.basename(getattr(m, '__file__', None) or '') in OFFSETS]:
    for c in list(vars(m).values()):
        if isinstance(c, type) and c.__module__ == m.__name__ and not issubclass(c, (BaseException, enum.Enum, tuple)):
            CLASSES.add(c)
            try:
                LINES[c] = OFFSETS[os.path.basename(m.__file__)] + inspect.getsourcelines(c)[1]
            except Exception:
                pass
for c in CLASSES:
    for k, f in list(vars(c).items()):
        if not isinstance(f, types.FunctionType) or inspect.isgeneratorfunction(f) or inspect.iscoroutinefunction(f):
            continue
        if k == '__init__':
            setattr(c, k, _wrap_init(f, LINES.get(c)))
        elif not k.startswith('__'):
            setattr(c, k, _wrap(f, k))

class _Script(list):
    def _take(self, i):
        if not STACK and i not in SEEN:
            SEEN.add(i)
            _add({'kind': 'op', 'index': i}, None)
    def __iter__(self):
        for i in range(len(self)):
            self._take(i)
            yield list.__getitem__(self, i)
    def __getitem__(self, i):
        if isinstance(i, int) and -len(self) <= i < len(self):
            self._take(i % len(self))
        return list.__getitem__(self, i)
SEEN = set()
`;

/** The same program, reporting. Null when the learner has written no class to watch. */
export function watchedFiles(language: ObjectsLanguage, files: ReadonlyArray<SourceFile>): { readonly files: SourceFile[]; readonly lines: ReadonlyMap<string, number> } | null {
  const h = LLD_HARNESS[language];
  const main = h.hidden[0]!.content.replace(/\r\n/g, '\n');
  if (language === 'java') {
    const w = watchJava(files);
    if (w.classes.length === 0) return null;
    const heard = main
      .replace('Simulation.simulate(ops)', 'Simulation.simulate(new OdyW.Script(ops))')
      .replace('System.out.print(b);', 'System.out.print(b);\n    System.out.print(OdyW.out());');
    return { files: [...w.files, ...h.provided, { name: 'Main.java', content: heard }, { name: 'OdyObj.java', content: ODY_OBJ }, { name: 'OdyW.java', content: ODY_WATCH }], lines: w.lines };
  }
  if (!files.some((f) => /^\s*class\s/m.test(f.content))) return null;
  const offsets: Record<string, number> = {};
  let at = 0;
  for (const f of files) {
    offsets[f.name] = at;
    at += f.content.split('\n').length;
  }
  const heard = main
    .replace('simulation.simulate(script)', 'simulation.simulate(_Script(script))')
    .replace('_out("\\n".join(lines + ["@@odyssey:end"]))', `_out("\\n".join(lines + ["@@odyssey:end"]))\n    _out("${MARK}" + json.dumps({"steps": STEPS, "cut": CUT[0]}))`);
  return { files: [...files, ...h.provided, { name: 'main.py', content: `${PY_WATCH.replace('__OFFSETS__', JSON.stringify(offsets))}\n${heard}` }], lines: new Map() };
}

type RawStep = Omit<ObjStep, 'event'> & { readonly event: ObjStep['event'] | { readonly kind: 'op'; readonly index: number } };

/** Both runs, read and compared. */
export function readObjects(plain: ProgramResult, watched: ProgramResult, lines: ReadonlyMap<string, number>, script: unknown): ObjectsRun {
  if (plain.kind === 'unavailable') return refused('This run cannot be simulated.', plain.reason);
  if (plain.kind === 'compile-error') {
    const e = plain.messages.find((m) => m.severity === 'error') ?? plain.messages[0];
    return refused('The code did not compile.', e === undefined ? 'The compiler gave no message.' : `${e.file}${e.line > 0 ? `, line ${String(e.line)}` : ''}: ${e.message}`);
  }
  const own = plain.runs[0];
  if (own === undefined) return refused('The run did not finish.', 'It was stopped before it ran.');
  const expected = toRunResult(own);
  if (!expected.ok) return refused('The program stopped with an error.', expected.error);
  const o = watched.kind === 'ran' ? watched.runs[0] : undefined;
  if (o === undefined) return refused('This design cannot be animated yet.', 'Your program runs, but Odyssey could not add its watcher to this code.');
  const stdout = o.stdout.replace(/\r\n/g, '\n');
  const at = stdout.lastIndexOf(MARK);
  const got = toRunResult({ ...o, stdout: at < 0 ? stdout : stdout.slice(0, at) });
  if (at < 0 || !got.ok || JSON.stringify(got.output) !== JSON.stringify(expected.output)) return refused('This design cannot be animated truthfully.', 'Watching the objects changed what the program gave back, so nothing it saw is shown.');
  const record = JSON.parse(stdout.slice(at + MARK.length).split('\n')[0]!) as { steps: RawStep[]; cut: boolean };
  if (record.steps.length === 0 || !record.steps.some((s) => s.event.kind !== 'op')) return refused('No objects worked together in this run.', 'The script ran, but no object of your classes was made or called.');
  const ops = Array.isArray(script) ? (script as unknown[]) : [];
  const steps = record.steps.map((s): ObjStep => {
    const e = s.event;
    if (e.kind === 'op') return { ...s, line: null, event: { kind: 'op', index: e.index, text: opText(ops[e.index]) } };
    if (e.kind === 'new') return { ...s, event: e, line: s.line !== null && s.line > 0 ? s.line : (lines.get(s.changed.find((c) => c.id === e.id)?.cls ?? '') ?? null) };
    return { ...s, event: e };
  });
  return { kind: 'ok', steps, output: JSON.stringify(expected.output), cut: record.cut, skipped: [] };
}

const runners = new Map<ObjectsLanguage, LanguageRunner>();
async function runnerOf(language: ObjectsLanguage): Promise<LanguageRunner> {
  const had = runners.get(language);
  if (had !== undefined) return had;
  const made = language === 'java' ? (await import('../ide/runners/java/javaRunner.js')).createJavaRunner() : (await import('../ide/runners/python/pythonRunner.js')).createPythonRunner();
  runners.set(language, made);
  return made;
}
export function cancelObjectRuns(): void {
  for (const r of runners.values()) r.cancel();
}

export async function recordForeignObjects(language: ObjectsLanguage, files: ReadonlyArray<SourceFile>, script: unknown): Promise<ObjectsRun> {
  const w = watchedFiles(language, files);
  const runner = await runnerOf(language);
  const run = (fs: SourceFile[]) => runner.run(fs, [JSON.stringify(script)], { timeoutMs: LIMIT_MS });
  const plain = await run(plainFiles(language, files));
  // A program that does not run is told about first: that is what the learner has to fix.
  const broken = plain.kind !== 'ran' || plain.runs[0] === undefined || !toRunResult(plain.runs[0]).ok;
  if (broken) return readObjects(plain, plain, new Map(), script);
  if (w === null) return refused('There are no objects to watch yet.', 'The animation shows objects of your classes working together. Declare a class first.');
  return readObjects(plain, await run(w.files), w.lines, script);
}
