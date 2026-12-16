/**
 * The Python harness (run by A's Pyodide runner). Python needs no generated readers: main.py holds
 * the signature as JSON and one small interpreter reads the same token text as the C++ and Java
 * harnesses (strings are length-prefixed in code points), builds the values, calls the learner,
 * and prints the answer JSON after the marker, exactly as they do.
 *
 * Files: solution.py (the learner's; compile errors name it) and main.py. The problem's classes
 * (TreeNode, node and record classes) are put into builtins before solution.py is imported, so the
 * learner uses them without importing anything.
 */
import { RESULT_MARKER } from './harness.js';
import { namedTypes, type Signature, type TypeNode } from './signature.js';

export const PYTHON_SOLUTION_FILE = 'solution.py';

const PY_SCALAR: Record<string, string> = { int: 'int', long: 'int', double: 'float', bool: 'bool', string: 'str' };
const PY_ZERO: Record<string, string> = { int: '0', long: '0', double: '0.0', bool: 'False', string: '""' };

function pyHint(t: TypeNode): string {
  switch (t.kind) {
    case 'scalar':
      return PY_SCALAR[t.of] ?? 'object';
    case 'opt':
      return `Optional[${PY_SCALAR[t.of] ?? 'object'}]`;
    case 'list':
      return `List[${pyHint(t.of)}]`;
    case 'record':
      return t.name;
    case 'tree':
      return `Optional[${t.node ?? 'TreeNode'}]`;
    case 'node':
      return `Optional[${t.name}]`;
    case 'json':
      return 'Any';
  }
}

const pyZero = (t: TypeNode): string => (t.kind === 'scalar' ? (PY_ZERO[t.of] ?? 'None') : t.kind === 'list' ? '[]' : 'None');

/** The problem's classes, as Python (shown in the starter, defined by main.py). */
export function pythonTypes(sig: Signature): string {
  const out: string[] = [];
  const hasPlainTree = JSON.stringify(sig).includes('"kind":"tree"') && !namedTypes(sig).some((n) => n.kind === 'node' && n.name === 'TreeNode');
  if (hasPlainTree) out.push('class TreeNode:\n    def __init__(self, val=0, left=None, right=None):\n        self.val = val\n        self.left = left\n        self.right = right');
  for (const n of namedTypes(sig)) {
    const fields = n.fields.map((f) => f.name);
    const defaults = n.kind === 'node' ? n.fields.map((f) => (f.pointer === 'many' ? 'None' : f.pointer === 'one' ? 'None' : f.type === null ? 'None' : pyZero(f.type))) : n.fields.map((f) => pyZero(f.type));
    const args = fields.map((f, i) => `${f}=${defaults[i] ?? 'None'}`).join(', ');
    const sets = n.fields.map((f) => (n.kind === 'node' && 'pointer' in f && f.pointer === 'many' ? `        self.${f.name} = ${f.name} if ${f.name} is not None else []` : `        self.${f.name} = ${f.name}`)).join('\n');
    out.push(`class ${n.name}:\n    def __init__(self${args === '' ? '' : `, ${args}`}):\n${sets === '' ? '        pass' : sets}`);
  }
  return out.join('\n\n');
}

export function pythonStarter(sig: Signature): string {
  const types = pythonTypes(sig);
  const given = types === '' ? '' : `# Odyssey provides these classes (no import needed):\n${types.split('\n').map((l) => `# ${l}`).join('\n')}\n\n`;
  const head = 'from typing import Any, List, Optional\n\n';
  const params = sig.params.map((p) => `${p.name}: ${pyHint(p.type)}`).join(', ');
  if (sig.design !== undefined) {
    const methods = sig.design.ops.map((o) => {
      const args = o.args.map((a) => `, ${a.name}: ${pyHint(a.type)}`).join('');
      return `    def ${o.method}(self${args}) -> ${o.returns === null ? 'None' : pyHint(o.returns)}:\n        ${o.returns === null ? 'pass' : `return ${pyZero(o.returns)}`}`;
    });
    return `${head}${given}class Solution:\n    def __init__(self${params === '' ? '' : `, ${params}`}):\n        pass\n\n${methods.join('\n\n')}\n`;
  }
  return `${head}${given}def solve(${params}) -> ${pyHint(sig.returns)}:\n    # Write your solution here. Return the answer.\n    return ${pyZero(sig.returns)}\n`;
}

const PY_MAIN = String.raw`import sys, json, math, builtins

SIG = json.loads(__SIG__)
MARKER = __MARKER__
TRACE_MARKER = '@@ODYSSEY-TRACE@@'
STEPS_MARKER = '@@ODYSSEY-STEPS@@'

def _text():
    if len(sys.argv) > 1 and sys.argv[1] != '':
        return sys.argv[1]
    return sys.stdin.read()

class _In:
    def __init__(self, s):
        self.s = s
        self.i = 0
    def tok(self):
        s, n = self.s, len(self.s)
        while self.i < n and s[self.i] <= ' ':
            self.i += 1
        j = self.i
        while self.i < n and s[self.i] > ' ':
            self.i += 1
        return s[j:self.i]
    def scalar(self, of):
        if of == 'string':
            n = int(self.tok())
            self.i += 1
            v = self.s[self.i:self.i + n]
            self.i += n
            return v
        t = self.tok()
        if of == 'bool':
            return int(t) != 0
        if of == 'double':
            return float(t)
        return int(t)

# The problem's classes.
__TYPES__

CLASSES = {}
for _n in SIG['named']:
    CLASSES[_n['name']] = globals()[_n['name']]
if 'TreeNode' in globals():
    CLASSES.setdefault('TreeNode', globals()['TreeNode'])
for _k, _c in CLASSES.items():
    setattr(builtins, _k, _c)

TABLES = {}

def rd(r, t):
    k = t['kind']
    if k == 'scalar':
        return r.scalar(t['of'])
    if k == 'opt':
        return None if int(r.tok()) == 0 else r.scalar(t['of'])
    if k == 'list':
        n = int(r.tok())
        return [rd(r, t['of']) for _ in range(n)]
    if k == 'tree':
        n = int(r.tok())
        a = [None if int(r.tok()) == 0 else r.scalar(t['of']) for _ in range(n)]
        cls = CLASSES[t.get('node') or 'TreeNode']
        if not a or a[0] is None:
            return None
        def mk(v):
            x = cls()
            x.val = v
            x.left = None
            x.right = None
            return x
        root = mk(a[0])
        q = [root]
        h = 0
        i = 1
        while h < len(q) and i < len(a):
            p = q[h]
            h += 1
            if i < len(a):
                if a[i] is not None:
                    p.left = mk(a[i])
                    q.append(p.left)
                i += 1
            if i < len(a):
                if a[i] is not None:
                    p.right = mk(a[i])
                    q.append(p.right)
                i += 1
        return root
    if k == 'record':
        x = CLASSES[t['name']]()
        for f in t['fields']:
            setattr(x, f['name'], rd(r, f['type']))
        return x
    if k == 'json':
        return json.loads(r.scalar('string'))
    if k == 'node':
        j = int(r.tok())
        return None if j < 0 else TABLES[t['name']][j]
    raise ValueError(k)

def rd_tables(r):
    for nt in SIG['named']:
        if nt['kind'] != 'node':
            continue
        n = int(r.tok())
        cls = CLASSES[nt['name']]
        rows = [cls() for _ in range(n)]
        TABLES[nt['name']] = rows
        for x in rows:
            for f in nt['fields']:
                if f['pointer'] == 'one':
                    j = int(r.tok())
                    setattr(x, f['name'], ('@', j))
                elif f['pointer'] == 'many':
                    c = int(r.tok())
                    setattr(x, f['name'], ('@@', [int(r.tok()) for _ in range(c)]))
                else:
                    setattr(x, f['name'], rd(r, f['type']))
        for x in rows:
            for f in nt['fields']:
                v = getattr(x, f['name'])
                if f['pointer'] == 'one':
                    setattr(x, f['name'], None if v[1] < 0 else rows[v[1]])
                elif f['pointer'] == 'many':
                    setattr(x, f['name'], [None if j < 0 else rows[j] for j in v[1]])

def w(b, t, v, path=None):
    k = t['kind']
    if k == 'scalar' or k == 'opt':
        if v is None:
            b.append('null')
            return
        of = t['of']
        if of == 'bool':
            b.append('true' if v else 'false')
        elif of == 'string':
            b.append(json.dumps(v))
        elif of == 'double':
            v = float(v)
            if math.isnan(v):
                b.append('null')
            elif math.isinf(v):
                b.append('1e999' if v > 0 else '-1e999')
            else:
                b.append(repr(v))
        else:
            if isinstance(v, bool):
                v = int(v)
            if isinstance(v, float) and v.is_integer():
                v = int(v)
            b.append(str(v))
        return
    if k == 'list':
        if v is None:
            b.append('null')
            return
        b.append('[')
        for i, x in enumerate(v):
            if i:
                b.append(',')
            w(b, t['of'], x)
        b.append(']')
        return
    if k == 'tree':
        q = [v]
        h = 0
        while h < len(q) and len(q) < 2000000:
            if q[h] is not None:
                q.append(q[h].left)
                q.append(q[h].right)
            h += 1
        while q and q[-1] is None:
            q.pop()
        b.append('[')
        for i, x in enumerate(q):
            if i:
                b.append(',')
            w(b, {'kind': 'opt', 'of': t['of']}, None if x is None else x.val)
        b.append(']')
        return
    if k == 'record':
        if v is None:
            b.append('null')
            return
        tup = t['tuple']
        b.append('[' if tup else '{')
        first = True
        for f in t['fields']:
            x = getattr(v, f['name'], None)
            if f['omittable'] and x is None:
                continue
            if not first:
                b.append(',')
            first = False
            if not tup:
                b.append(json.dumps(f['key']) + ':')
            w(b, f['type'], x)
        b.append(']' if tup else '}')
        return
    if k == 'node':
        if v is None:
            b.append('null')
            return
        path = path if path is not None else set()
        if id(v) in path:
            b.append('"<cycle>"')
            return
        path.add(id(v))
        nt = next(n for n in SIG['named'] if n['name'] == t['name'])
        b.append('{')
        first = True
        for f in nt['fields']:
            x = getattr(v, f['name'], None)
            if f['omittable'] and x is None:
                continue
            if not first:
                b.append(',')
            first = False
            b.append(json.dumps(f['key']) + ':')
            if f['pointer'] == 'one':
                w(b, t, x, path)
            elif f['pointer'] == 'many':
                b.append('[')
                for i, c in enumerate(x or []):
                    if i:
                        b.append(',')
                    w(b, t, c, path)
                b.append(']')
            else:
                w(b, f['type'], x)
        b.append('}')
        path.discard(id(v))
        return
    if k == 'json':
        b.append(json.dumps(_plain(v), separators=(',', ':')).replace('"\\u0000+inf"', '1e999').replace('"\\u0000-inf"', '-1e999'))
        return
    raise ValueError(k)

def _plain(v):
    if isinstance(v, tuple):
        return [_plain(x) for x in v]
    if isinstance(v, list):
        return [_plain(x) for x in v]
    if isinstance(v, dict):
        return {str(k): _plain(x) for k, x in v.items()}
    if isinstance(v, float) and math.isnan(v):
        return None
    if isinstance(v, float) and math.isinf(v):
        return '\u0000+inf' if v > 0 else '\u0000-inf'
    if isinstance(v, float) and v.is_integer() and abs(v) < 2**53:
        return int(v)
    return v

MODE = __MODE__
STEPS = []
COUNT = [0]
CUT = [False]
TRACE_CAP = 2000

def _shown(v, depth=0, seen=None):
    seen = seen if seen is not None else set()
    if v is None:
        return {'kind': 'primitive', 'text': 'null'}
    if isinstance(v, bool):
        return {'kind': 'primitive', 'text': 'true' if v else 'false'}
    if isinstance(v, float) and math.isinf(v):
        return {'kind': 'primitive', 'text': 'Infinity' if v > 0 else '-Infinity'}
    if isinstance(v, (int, float)):
        return {'kind': 'primitive', 'text': repr(v)}
    if isinstance(v, str):
        return {'kind': 'primitive', 'text': json.dumps(v)}
    if id(v) in seen:
        return {'kind': 'seen', 'text': type(v).__name__}
    if depth >= 3:
        return {'kind': 'seen', 'text': '...'}
    seen = seen | {id(v)}
    if isinstance(v, (list, tuple, set, frozenset)) or type(v).__name__ == 'deque':
        xs = list(v)
        return {'kind': 'array', 'items': [_shown(x, depth + 1, seen) for x in xs[:20]], 'more': max(0, len(xs) - 20)}
    if isinstance(v, dict):
        ks = list(v.items())
        return {'kind': 'object', 'className': None, 'entries': [[str(k), _shown(x, depth + 1, seen)] for k, x in ks[:20]], 'more': max(0, len(ks) - 20)}
    if hasattr(v, '__dict__') and not callable(v):
        ks = [(k, x) for k, x in vars(v).items() if not k.startswith('_')]
        return {'kind': 'object', 'className': type(v).__name__, 'entries': [[k, _shown(x, depth + 1, seen)] for k, x in ks[:20]], 'more': max(0, len(ks) - 20)}
    return {'kind': 'primitive', 'text': type(v).__name__}

DEPTH = [0]

# Linked-list and tree nodes the learner's code holds, identified by object so a picture can follow
# them while their links change. Fields are read from __dict__, which runs none of the learner's code.
NODES = []
NODE_IDS = {}
NODE_LIMIT = 40
NODE_CUT = [False]
# The page keeps about a megabyte of output: node records stop (and pictures with them) well before.
HEAP_CHARS = [0]
HEAP_BUDGET = 300000
LAST_NODES = ['']

def _linkable(x):
    return x is None or isinstance(getattr(x, '__dict__', None), dict)

CHILD_KEYS = ('children', 'next', 'child', 'kids', 'links')
END_KEY = __import__('re').compile(r'^(?:is_?)?(?:end|word|leaf|terminal)(?:s|_?(?:of_?)?word)?$', 2)
MARKERS = ('#', '$', '*', 'end', 'isEnd', 'is_end', 'word', 'is_word')

def _fields(o):
    d = getattr(o, '__dict__', None)
    if isinstance(d, dict) and not callable(o):
        return d
    return o if isinstance(o, dict) else None

def _entries(v):
    if isinstance(v, dict):
        return [(str(k), x) for k, x in list(v.items())[:64] if x is not None]
    if isinstance(v, list):
        return [(str(i), x) for i, x in enumerate(v[:64]) if x is not None]
    return None

def _lettered(o):
    return all((isinstance(k, str) and len(k) == 1 and isinstance(x, dict)) or k in MARKERS for k, x in o.items())

def _trie_shape(o):
    d = _fields(o)
    if d is None:
        return None
    has_end = any(isinstance(k, str) and END_KEY.match(k) for k in d)
    for key in CHILD_KEYS:
        if key not in d:
            continue
        kids = _entries(d[key])
        if kids is None:
            continue
        if all(_fields(x) is not None and key in _fields(x) for _, x in kids) and (kids or has_end):
            return ('', ('kids', key))
    if isinstance(o, dict) and _lettered(o) and any(isinstance(x, dict) for x in o.values()) and all(_lettered(x) for x in o.values() if isinstance(x, dict)):
        return DICTIONARY
    return None

DICTIONARY = ('', ('kids', ''))

def _shape(o):
    trie = _trie_shape(o)
    if trie is not None:
        return trie
    d = getattr(o, '__dict__', None)
    if not isinstance(d, dict) or callable(o):
        return None
    key = next((k for k in ('val', 'value', 'data', 'key') if k in d), None)
    if key is None:
        return None
    if 'left' in d and 'right' in d and _linkable(d['left']) and _linkable(d['right']):
        return (key, ('left', 'right'))
    if 'next' in d and _linkable(d['next']):
        return (key, ('next',))
    return None

def _register(o, known=None):
    i = NODE_IDS.get(id(o))
    if i is not None:
        return i
    shape = known or _shape(o)
    if shape is None:
        return None
    if len(NODES) >= NODE_LIMIT:
        NODE_CUT[0] = True
        return None
    NODE_IDS[id(o)] = len(NODES)
    NODES.append((o, shape))  # keeps the object alive, so its id() is never given to another
    return len(NODES) - 1

def _inside(v, depth, out):
    i = _register(v)
    if i is not None:
        out.append(i)
        return
    if depth >= 2:
        return
    if isinstance(v, dict):
        v = [x for pair in list(v.items())[:100] for x in pair]
    elif isinstance(v, (list, tuple, set, frozenset)) or type(v).__name__ == 'deque':
        v = list(v)[:100]
    else:
        return
    for x in v:
        _inside(x, depth + 1, out)

def _node_value(v):
    if isinstance(v, bool) or v is None:
        return str(v)
    if isinstance(v, int) or (isinstance(v, float) and math.isfinite(v)):
        return v
    if isinstance(v, str):
        return v if len(v) <= 8 else v[:7] + '...'
    return str(v) if isinstance(v, float) else '...'

def _trie_node(i, o, key):
    d = _fields(o)
    kids = []
    for k, x in _entries(o if key == '' else d.get(key)) or []:
        if key == '' and (len(k) != 1 or not isinstance(x, dict)):
            continue
        child = _register(x, DICTIONARY if key == '' else None)
        if child is not None:
            kids.append([k, child])
    if key == '':
        end = any(k in o and not isinstance(o[k], dict) and o[k] is not False for k in MARKERS)
    else:
        end = any(isinstance(k, str) and END_KEY.match(k) and bool(v) for k, v in d.items())
    return {'id': i, 'val': '', 'kids': kids, 'end': end}

def _heap(fr):
    if HEAP_CHARS[0] > HEAP_BUDGET:
        return None
    refs, groups = [], []
    for k, v in list(fr.f_locals.items()):
        if k.startswith('__'):
            continue
        i = _register(v)
        if i is not None:
            refs.append([k, i])
        else:
            found = []
            _inside(v, 0, found)
            if found and isinstance(v, (list, tuple, set, frozenset, dict)) or found and type(v).__name__ == 'deque':
                groups.append([k, found])
    if not NODES:
        return None
    nodes = []
    i = 0
    while i < len(NODES):  # following a link may register the node it leads to
        o, (key, links) = NODES[i]
        d = _fields(o)
        if links[0] == 'kids':
            nodes.append(_trie_node(i, o, links[1]))
            i += 1
            continue
        node = {'id': i, 'val': _node_value(d.get(key))}
        for name in links:
            target = d.get(name)
            found = None if target is None else _register(target)
            node[name] = -1 if target is not None and found is None else found
        nodes.append(node)
        i += 1
    out = {'r': refs, 'g': groups, 'c': NODE_CUT[0]}
    text = json.dumps(nodes)
    if text != LAST_NODES[0]:
        out['n'] = nodes
        LAST_NODES[0] = text
    HEAP_CHARS[0] += len(json.dumps(out))
    return out if HEAP_CHARS[0] <= HEAP_BUDGET else None

def _with_heap(step, fr):
    h = _heap(fr)
    if h is not None:
        step['h'] = h
    elif HEAP_CHARS[0] > HEAP_BUDGET:
        step['x'] = 'full'
    return step

# A variable that still holds what it held is written by name alone, so a big input is not repeated at every step.
LAST_VARS = {}

def _told(k, shown):
    text = json.dumps(shown)
    if LAST_VARS.get(k) == text:
        return [k]
    LAST_VARS[k] = text
    return [k, shown]

def _vars(fr):
    return [_told(k, _shown(x)) for k, x in fr.f_locals.items() if not k.startswith('__') and not callable(x) or isinstance(x, (list, dict))]

# The page keeps about a megabyte of output: steps stop before that, so what is recorded can be read.
STEP_CHARS = [0]
STEPS_BUDGET = 700000

def _add(step):
    if len(STEPS) >= TRACE_CAP or CUT[0]:
        CUT[0] = True
        return
    STEP_CHARS[0] += len(json.dumps(step))
    if STEP_CHARS[0] > STEPS_BUDGET:
        CUT[0] = True
        return
    STEPS.append(step)

# Long after the record is full the run is ended: an endless loop would otherwise only time out, and show nothing.
RUN_ON = [0]
RUNAWAY = 200000

class _Stop(BaseException):
    pass

def _tracer(frame, event, arg):
    if not frame.f_code.co_filename.endswith('solution.py'):
        return None
    # A call into the learner's code: a real frame, so the depth is the real recursion depth.
    DEPTH[0] += 1
    if MODE == 'trace':
        # 'p': the parameter names, as opposed to the outer variables a closure can also see.
        code = frame.f_code
        _add(_with_heap({'l': frame.f_lineno, 'k': 'call', 'f': code.co_name, 'd': DEPTH[0], 'v': _vars(frame), 'p': list(code.co_varnames[:code.co_argcount + code.co_kwonlyargcount])}, frame))
    def local(fr, ev, a):
        if ev == 'line':
            COUNT[0] += 1
            if MODE == 'trace':
                if CUT[0]:
                    RUN_ON[0] += 1
                    if RUN_ON[0] > RUNAWAY:
                        raise _Stop()
                    return local
                _add(_with_heap({'l': fr.f_lineno, 'k': 'line', 'f': fr.f_code.co_name, 'd': DEPTH[0], 'v': _vars(fr)}, fr))
        elif ev == 'return':
            if MODE == 'trace':
                _add(_with_heap({'l': fr.f_lineno, 'k': 'return', 'f': fr.f_code.co_name, 'd': DEPTH[0], 'r': _shown(a), 'v': []}, fr))
            DEPTH[0] -= 1
        return local
    return local

def _trace_out():
    if MODE == 'judge':
        return
    sys.settrace(None)
    out = '\n' + TRACE_MARKER + '\n'
    if MODE == 'trace':
        out += json.dumps({'steps': STEPS, 'cut': CUT[0]}) + '\n'
    out += STEPS_MARKER + ' ' + str(COUNT[0]) + '\n'
    sys.stdout.write(out)
    sys.stdout.flush()

def main():
    r = _In(_text())
    rd_tables(r)
    args = [rd(r, p['type']) for p in SIG['params']]
    try:
        import os
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    except Exception:
        pass
    import solution
    b = []
    if MODE != 'judge':
        sys.settrace(_tracer)
    try:
        _run(r, args, solution, b)
    except _Stop:
        sys.settrace(None)
        sys.stdout.flush()
        _trace_out()
        return
    except BaseException:
        sys.settrace(None)
        sys.stdout.flush()
        _trace_out()
        raise
    sys.settrace(None)
    sys.stdout.flush()
    sys.stdout.write('\n' + MARKER + '\n' + ''.join(b) + '\n')
    _trace_out()

def _run(r, args, solution, b):
    d = SIG.get('design')
    if d is None:
        res = solution.solve(*args)
        w(b, SIG['returns'], res)
    else:
        sol = solution.Solution(*args)
        n = int(r.tok())
        b.append('[')
        parts = []
        for q in range(n):
            o = d['ops'][int(r.tok())]
            xs = [rd(r, a['type']) for a in o['args']]
            res = getattr(sol, o['method'])(*xs)
            if o['returns'] is None:
                if not d['compact']:
                    parts.append('null')
            else:
                one = []
                w(one, o['returns'], res)
                parts.append(''.join(one))
        b.append(','.join(parts))
        b.append(']')

main()
`;

/** judge: answer only. count: also the number of executed lines of the learner's code. trace: also each line with its variables (capped at 2,000). */
export type PythonMode = 'judge' | 'count' | 'trace';

/** The tracer of PY_MAIN without the DSA reader and writer around it, always recording (see recorder.ts). */
export const PY_RECORDER = `import sys, json, math, builtins
TRACE_MARKER = '@@ODYSSEY-TRACE@@'
STEPS_MARKER = '@@ODYSSEY-STEPS@@'
${PY_MAIN.slice(PY_MAIN.indexOf('MODE = __MODE__'), PY_MAIN.indexOf('def main():')).replace('__MODE__', "'trace'")}`;

export function pythonProgram(sig: Signature, learner: string, mode: PythonMode = 'judge'): ReadonlyArray<{ readonly name: string; readonly content: string }> {
  const shape = { params: sig.params, returns: sig.returns, design: sig.design, named: namedTypes(sig) };
  const types = pythonTypes(sig);
  const main = PY_MAIN.replace('__SIG__', JSON.stringify(JSON.stringify(shape)))
    .replace('__MARKER__', JSON.stringify(RESULT_MARKER))
    .replace('__MODE__', JSON.stringify(mode))
    .replace('__TYPES__', types === '' ? 'pass' : types);
  return [
    { name: 'main.py', content: main },
    { name: PYTHON_SOLUTION_FILE, content: learner },
  ];
}
