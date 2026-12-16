import { describe, expect, it } from 'vitest';
import type { CodeClass, CodeMethod } from './fromCode.js';
import { fromCode } from './fromCode.js';
import { readPy, tokenize } from './python.js';
import { checkPattern } from './patterns.js';
import { DEFAULT_THRESHOLDS, structuralReview } from './smells.js';

/** One source string is one file; a record is several files. */
const read = (src: string | Record<string, string>) => {
  const files = typeof src === 'string' ? [{ name: 'simulation.py', content: src }] : Object.entries(src).map(([name, content]) => ({ name, content }));
  const r = readPy(files);
  if (!r.ok) throw new Error(`${r.file ?? ''}:${String(r.line ?? 0)} ${r.message}`);
  return r;
};
const classes = (src: string | Record<string, string>): CodeClass[] => read(src).classes;
const cls = (src: string, name: string): CodeClass => {
  const c = classes(src).find((x) => x.name === name);
  if (c === undefined) throw new Error(`no class ${name}`);
  return c;
};
const method = (src: string, className: string, name: string): CodeMethod => {
  const m = cls(src, className).methods.find((x) => x.name === name);
  if (m === undefined) throw new Error(`no method ${className}.${name}`);
  return m;
};
const calls = (m: CodeMethod): string[] => (m.calls ?? []).map((c) => `${c.via}:${c.field}.${c.method}@${String(c.line)}${c.guarded ? '?' : ''}`);

describe('tokenizer edge cases', () => {
  it('skips comments, keeps braces and quotes inside strings out of the structure, and reads f-string fields as code', () => {
    const src = `# class Fake:
class A:
    s = "} # not a comment { "
    t = '{'
    q = 'it\\'s'
    doc = """class AlsoFake:
    def hidden(self): pass
"""
    raw = r"a \\" still inside"
    big = 1_000_000 + 0x1F + 1.5e-3 + 2j

    def after(self):
        return f"{self.b.go()} {{literal}} {self.s!r:>{self.w}} {'}'}"
`;
    const a = classes(src);
    expect(a.map((c) => c.name)).toEqual(['A']);
    expect(a[0]?.methods.map((m) => [m.name, m.line])).toEqual([['after', 12]]);
    expect(calls(method(src, 'A', 'after'))).toEqual(['field:b.go@13']);
    expect(method(src, 'A', 'after').fieldsUsed).toEqual(['b', 's', 'w']);
  });

  it('produces indent, dedent and newline tokens, ignoring newlines inside brackets and after a backslash', () => {
    const kinds = tokenize('if x:\n    y = [1,\n  2]\n    z = 1 + \\\n  2\nw\n').map((t) => (t.k === 'name' || t.k === 'op' || t.k === 'num' ? t.v : t.k));
    expect(kinds).toEqual(['if', 'x', ':', 'nl', 'indent', 'y', '=', '[', '1', ',', '2', ']', 'nl', 'z', '=', '1', '+', '2', 'nl', 'dedent', 'w', 'nl', 'eof']);
  });

  it('reads decorators, lambdas, comprehensions, walrus, star arguments, slices, match and with', () => {
    const src = `class A:
    @staticmethod
    def f(*args, key=lambda x: x, **kw):
        ys = [y for y in args if (n := y) > 0]
        d = {k: v for k, v in kw.items()}
        s = {*args}
        t = args[1:-1:2]
        with open("x") as fh, open("y") as gh:
            pass
        match t:
            case [1, *rest] if rest:
                return 1
            case {"k": v}:
                return v
            case _:
                return 0
`;
    expect(method(src, 'A', 'f')).toMatchObject({ params: ['args', 'key', 'kw'], isStatic: true });
  });

  it('reports an unclosed string, a bad indent or a syntax error with its file and line', () => {
    expect(readPy([{ name: 'a.py', content: 'x = 1\ny = "open\n' }])).toEqual({ ok: false, message: 'unclosed string', file: 'a.py', line: 2 });
    expect(readPy([{ name: 'a.py', content: 'x = """never\nclosed\n' }])).toMatchObject({ ok: false, line: 1 });
    expect(readPy([{ name: 'b.py', content: 'if x:\n        y = 1\n    z = 2\n' }])).toMatchObject({ ok: false, file: 'b.py', line: 3 });
    expect(readPy([{ name: 'c.py', content: 'class A:\n    def f(self:\n        pass\n' }])).toMatchObject({ ok: false, file: 'c.py' });
  });
});

describe('class-level facts', () => {
  it('bases, interfaces, abstract classes, nesting, enums and markers', () => {
    const src = `from abc import ABC, abstractmethod
from enum import Enum
class Shape(ABC):
    @abstractmethod
    def area(self): ...
    @abstractmethod
    def label(self): ...
class Named(ABC):
    @abstractmethod
    def name(self): ...
class Base(Shape, Named):
    def __init__(self):
        self.id = 0
    @abstractmethod
    def kind(self): ...
    def name(self):
        return self.kind()
class Circle(Base):
    def _kind(self):
        return "c"
    def kind(self):
        return "c"
    def area(self):
        return 3
    def label(self):
        return "o"
class Outer:
    class Inner:
        pass
class Color(Enum):
    RED = 1
class Speaks(Protocol):
    def speak(self) -> str: ...
`;
    const all = classes(src);
    expect(all.map((c) => c.name)).toEqual(['Shape', 'Named', 'Base', 'Circle', 'Outer', 'Inner', 'Speaks']);
    expect(all.find((c) => c.name === 'Shape')).toMatchObject({ isInterface: true, parent: null, interfaces: [] });
    expect(all.find((c) => c.name === 'Shape')?.methods.map((m) => [m.name, m.isAbstract === true, m.throwsOnly])).toEqual([
      ['area', true, true],
      ['label', true, true],
    ]);
    // A base with an instance field or a method body is not an interface.
    expect(all.find((c) => c.name === 'Base')).toMatchObject({ isInterface: false, isAbstract: true, parent: null, interfaces: ['Shape', 'Named'] });
    expect(all.find((c) => c.name === 'Circle')).toMatchObject({ parent: 'Base', isAbstract: false, isInterface: false });
    expect(all.find((c) => c.name === 'Circle')?.methods.map((m) => [m.name, m.isPrivate])).toEqual([
      ['_kind', true],
      ['kind', false],
      ['area', false],
      ['label', false],
    ]);
    expect(all.find((c) => c.name === 'Speaks')).toMatchObject({ isInterface: true });
  });

  it('fields: self.x from any method in write order, class-level annotations, dataclass fields; class attributes left out; declared types from annotations', () => {
    const src = `from dataclasses import dataclass, field
from typing import Optional, ClassVar
class Engine:
    pass
class Car:
    wheels = 4
    spare: "Engine"
    def __init__(self, backup: Engine, count):
        self.engine = Engine()
        self.parts: list[Engine] = []
        self.backup = backup
        self._count = count
    def fit(self, other: Optional[Engine]):
        self.view = other
        self.engine = other
@dataclass
class Slot:
    name: str
    motor: Engine | None = None
    total: ClassVar[int] = 0
    extra: Engine = field(default_factory=Engine)
`;
    expect(cls(src, 'Car').fields).toEqual([
      { name: 'spare', line: 7, isPrivate: false, newOf: null, declaredType: 'Engine' },
      { name: 'engine', line: 9, isPrivate: false, newOf: 'Engine', declaredType: 'Engine' },
      { name: 'parts', line: 10, isPrivate: false, newOf: null, declaredType: 'list[Engine]' },
      { name: 'backup', line: 11, isPrivate: false, newOf: null, declaredType: 'Engine' },
      { name: '_count', line: 12, isPrivate: true, newOf: null, declaredType: null },
      { name: 'view', line: 14, isPrivate: false, newOf: null, declaredType: 'Engine' },
    ]);
    expect(cls(src, 'Slot').fields.map((f) => [f.name, f.declaredType, f.newOf])).toEqual([
      ['name', 'str', null],
      ['motor', 'Engine', null],
      ['extra', 'Engine', 'Engine'],
    ]);
    const { diagram } = fromCode(classes(src));
    expect(diagram.edges.filter((e) => e.kind === 'has' && e.from === 'Car').map((e) => `${e.field ?? ''}@${String(e.line)}`)).toEqual(['spare@7', 'engine@9', 'backup@11', 'view@14']);
  });

  it('a dataclass without __init__ has an implicit constructor that stores every init field', () => {
    const src = `from dataclasses import dataclass, field
@dataclass
class Point:
    x: int
    y: int = 0
    tag: str = field(default="", init=False)
@dataclass
class Plain:
    def go(self):
        return 1
`;
    expect(method(src, 'Point', 'constructor')).toMatchObject({
      line: 3,
      kind: 'constructor',
      params: ['x', 'y'],
      stores: [
        { field: 'x', param: 'x', line: 4 },
        { field: 'y', param: 'y', line: 5 },
      ],
    });
    expect(cls(src, 'Plain').methods.map((m) => m.name)).toEqual(['go']);
  });

  it('class-level creates: every learner class constructed in the body, and cls() in a class method', () => {
    const src = `class A: pass
class B: pass
class C: pass
class D: pass
class Maker:
    default = D()
    def __init__(self):
        self.a = A()
    def f(self):
        b = B()
        return [C() for _ in range(2)]
    @classmethod
    def make(cls):
        return cls()
`;
    expect(cls(src, 'Maker').creates).toEqual(['A', 'B', 'C', 'Maker', 'D']);
  });

  it('staticSelf: a class attribute holding the class, set by a class/static method or __new__ (the accessor)', () => {
    const lazy = `class Config:
    _instance = None
    @classmethod
    def get(cls):
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance
`;
    expect(cls(lazy, 'Config').staticSelf).toEqual({ field: '_instance', line: 6 });
    const viaNew = `class Config:
    _inst = None
    def __new__(cls):
        if cls._inst is None:
            cls._inst = super().__new__(cls)
        return cls._inst
`;
    expect(cls(viaNew, 'Config').staticSelf).toEqual({ field: '_inst', line: 5 });
    const named = `class Config:
    instance = None
    @staticmethod
    def get():
        return Config.instance
Config.instance = Config()
`;
    expect(cls(named, 'Config').staticSelf).toEqual({ field: 'instance', line: 6 });
    expect(cls(`class Config:\n    @staticmethod\n    def get():\n        return Config()\n`, 'Config').staticSelf).toBeNull();
    // An instance method that stores itself is not an instance guard; nor is a module-level instance.
    expect(cls(`class Config:\n    def keep(self):\n        Config.last = Config()\nCONFIG = Config()\n`, 'Config').staticSelf).toBeNull();
  });

  it('skips the harness files by name and maps every class to its file', () => {
    const r = read({
      'odyssey.py': 'class Op:\n    pass\n',
      'lld_main.py': 'class Hidden:\n    pass\n',
      'simulation.py': 'class Shop:\n    pass\ndef simulate(script):\n    return []\n',
      'extra.py': 'class Json:\n    pass\n',
    });
    expect(r.classes.map((c) => c.name)).toEqual(['Shop', 'Json']);
    expect(r.fileOf).toEqual({ Shop: 'simulation.py', Json: 'extra.py' });
  });
});

describe('method facts, each with a positive and a negative program', () => {
  it('params, kind, isPrivate, isStatic, throwsOnly (raise, refuse, abstract ...), isAbstract', () => {
    const src = `from abc import ABC, abstractmethod
class S(ABC):
    @staticmethod
    def _helper(a, b=1):
        return a
    def refuse_it(self):
        """Not supported."""
        raise ValueError("unsupported")
    def via_refuse(self):
        refuse("no")
    def works(self, x):
        if x:
            raise ValueError("no")
    @abstractmethod
    def step(self, n):
        pass
    @abstractmethod
    def with_default(self):
        return 1
    @property
    def size(self):
        return 1
    @size.setter
    def size(self, v):
        pass
    @classmethod
    def build(cls, k):
        return k
    def empty(self):
        pass
`;
    expect(cls(src, 'S').methods.map((m) => `${m.name}:${m.kind}`)).toEqual(['_helper:method', 'refuse_it:method', 'via_refuse:method', 'works:method', 'step:method', 'with_default:method', 'size:get', 'size:set', 'build:method', 'empty:method']);
    expect(method(src, 'S', '_helper')).toMatchObject({ params: ['a', 'b'], isPrivate: true, isStatic: true, throwsOnly: false });
    expect(method(src, 'S', 'refuse_it').throwsOnly).toBe(true);
    expect(method(src, 'S', 'via_refuse').throwsOnly).toBe(true);
    expect(method(src, 'S', 'works').throwsOnly).toBe(false);
    expect(method(src, 'S', 'step')).toMatchObject({ isAbstract: true, throwsOnly: true, params: ['n'] });
    expect(method(src, 'S', 'with_default')).toMatchObject({ isAbstract: true, throwsOnly: false });
    expect(method(src, 'S', 'build')).toMatchObject({ isStatic: true, params: ['k'] });
    expect(method(src, 'S', 'empty')).toMatchObject({ throwsOnly: false });
    expect(method(src, 'S', 'works').isAbstract).toBeUndefined();
  });

  it('fieldsUsed: self.f counts; a parameter or local of the same name and a method name do not', () => {
    const src = `class P:
    def __init__(self):
        self.a = 1
        self.b = 2
        self.c = 3
    def f(self, b):
        c = 1
        return self.a + self.b + b + c + self.g()
    def g(self):
        return self.c
`;
    expect(method(src, 'P', 'f').fieldsUsed).toEqual(['a', 'b']);
    expect(method(src, 'P', 'g').fieldsUsed).toEqual(['c']);
  });

  it('calls via field (self.f.m(), an alias, a held callable), self, guarded inside if/ternary/and/loop/except/after an early raise', () => {
    const src = `class Pay:
    def go(self):
        return 1
    def check(self):
        return 0
class H:
    def __init__(self, p, fn):
        self.p = p
        self.q = Pay()
        self.fn = fn
    def f(self, x):
        self.p.go()
        self.q.check()
        alias = self.p
        alias.go()
        self.helper()
        if x:
            self.p.go()
        y = self.q.go() if x else 0
        z = x and self.p.check() > 0
        for i in range(2):
            self.p.go()
        try:
            pass
        except ValueError:
            self.p.check()
        if not x:
            raise ValueError("no")
        self.fn(y, z)
        super().f(x)
        return self.p.go()
    def helper(self):
        pass
`;
    expect(calls(method(src, 'H', 'f'))).toEqual([
      'field:p.go@12',
      'field:q.check@13',
      'field:p.go@15',
      'self:.helper@16',
      'field:p.go@18?',
      'field:q.go@19?',
      'field:p.check@20?',
      'field:p.go@22?',
      'field:p.check@26?',
      'field:fn.()@29?',
      'field:p.go@31?',
    ]);
    // A local that is reassigned is not an alias of the field; with an annotation it is a typed call.
    const re = `class Pay:
    def go(self):
        return 1
class H:
    def f(self, q: Pay):
        a: Pay = self.p
        a = q
        a.go()
        b = self.p
        b = q
        b.go()
        q.go()
`;
    expect(method(re, 'H', 'f').calls).toEqual([
      expect.objectContaining({ via: 'typed', field: 'a', method: 'go', declaredType: 'Pay' }),
      expect.objectContaining({ via: 'typed', field: 'q', method: 'go', declaredType: 'Pay' }),
    ]);
  });

  it('calls via each: for over a field, its values/items, a copy, the list under a key, comprehensions, map; stops when the walk can end early', () => {
    const src = `class L:
    def on(self, e):
        pass
    def can(self, e):
        return True
class Bus:
    def __init__(self):
        self.subs = []
        self.by_name = {}
        self.fns = []
        self.topics = {}
    def all(self, e):
        for s in self.subs:
            s.on(e)
    def values(self, e):
        for s in self.by_name.values():
            s.on(e)
    def pairs(self, e):
        for k, s in self.by_name.items():
            s.on(e)
    def copy(self, e):
        for s in list(self.subs):
            s.on(e)
    def keyed(self, t, e):
        for s in self.topics.get(t, []):
            s.on(e)
    def comp(self, e):
        return [s.on(e) for s in self.subs]
    def mapped(self, e):
        return list(map(lambda s: s.on(e), self.subs))
    def first(self, e):
        for s in self.subs:
            if s.can(e):
                return s
        return None
    def any(self, e):
        return any(s.can(e) for s in self.subs)
    def nxt(self, e):
        return next((s for s in self.subs if s.can(e)), None)
    def call(self, e):
        for f in self.fns:
            f(e)
    def local(self, e):
        mine = []
        for s in mine:
            s.on(e)
`;
    const each = (m: string) => method(src, 'Bus', m).calls?.filter((c) => c.via === 'each').map((c) => `${c.field}.${c.method}${c.stops === true ? ' stops' : ''}`);
    expect(each('all')).toEqual(['subs.on']);
    expect(each('values')).toEqual(['by_name.on']);
    expect(each('pairs')).toEqual(['by_name.on']);
    expect(each('copy')).toEqual(['subs.on']);
    expect(each('keyed')).toEqual(['topics.on']);
    expect(each('comp')).toEqual(['subs.on']);
    expect(each('mapped')).toEqual(['subs.on']);
    expect(each('first')).toEqual(['subs.can stops']);
    expect(each('any')).toEqual(['subs.can stops']);
    expect(each('nxt')).toEqual(['subs.can stops']);
    expect(each('call')).toEqual(['fns.()']);
    expect(each('local')).toEqual([]);
  });

  it('calls via lookup (self.f[k], self.f.get(k), a local picked by key, a looked-up callable) and via member (x.f.m())', () => {
    const src = `class C:
    def send(self):
        pass
class Board:
    def get(self, k):
        return k
class Reg:
    def __init__(self):
        self.channels = {}
        self.board = Board()
    def f(self, k, other):
        self.channels[k].send()
        self.channels.get(k).send()
        c = self.channels.get(k)
        if c is not None:
            c.send()
        self.channels[k]()
        other.channels.clear()
        self.board.get(1)
`;
    expect(method(src, 'Reg', 'f').calls?.filter((c) => c.via === 'lookup' || c.via === 'member').map((c) => `${c.via}:${c.field}.${c.method}`)).toEqual([
      'lookup:channels.send',
      'lookup:channels.send',
      'lookup:channels.send',
      'lookup:channels.()',
      'member:channels.clear',
    ]);
    // get() on a field holding one of the learner's classes is that class's own method, not a lookup.
    expect(calls(method(src, 'Reg', 'f')).filter((c) => c.includes('board'))).toEqual(['field:board.get@19']);
  });

  it('creates, returned only when the new object is what the method gives back', () => {
    const src = `class A: pass
class B: pass
class F:
    def direct(self, k):
        if k:
            return A()
        return None
    def both(self, k):
        return A() if k else None
    def local(self):
        a = A()
        return a
    def maker(self):
        return lambda: B()
`;
    const made = (m: string) => method(src, 'F', m).creates?.map((c) => `${c.name}${c.returned ? '!' : ''}`);
    expect(made('direct')).toEqual(['A!']);
    expect(made('both')).toEqual(['A!']);
    expect(made('local')).toEqual(['A']);
    expect(made('maker')).toEqual(['B!']);
  });

  it('stores (self.f = p, p or default, through a setter and super().__init__), writes and paramWrites', () => {
    const src = `class M:
    def __init__(self):
        self.state = 0
class S:
    def __init__(self, fee, x, m, policy=None):
        self.fee = fee
        self.m = m
        self.other = x
        self.seen = 0
        self.policy = policy or M()
    def move(self, m):
        m.state = 2
        m.count += 1
        self.seen += 1
    def local(self, fee):
        other = fee
class T:
    def __init__(self, v):
        self.set_t(v)
    def set_t(self, x):
        self.t = x
class U(S):
    def __init__(self, fee, m):
        super().__init__(fee, 0, m)
`;
    expect(method(src, 'S', 'constructor').stores).toEqual([
      { field: 'fee', param: 'fee', line: 6 },
      { field: 'm', param: 'm', line: 7 },
      { field: 'other', param: 'x', line: 8 },
      { field: 'policy', param: 'policy', line: 10 },
    ]);
    expect(method(src, 'S', 'constructor').writes).toEqual(['fee', 'm', 'other', 'policy', 'seen']);
    expect(method(src, 'S', 'move')).toMatchObject({
      writes: ['seen'],
      paramWrites: [
        { param: 'm', field: 'state', line: 12 },
        { param: 'm', field: 'count', line: 13 },
      ],
      stores: [],
    });
    expect(method(src, 'S', 'local')).toMatchObject({ writes: [], stores: [] });
    expect(method(src, 'T', 'constructor').stores).toEqual([{ field: 't', param: 'v', line: 19 }]);
    expect(method(src, 'U', 'constructor').stores).toEqual([
      { field: 'fee', param: 'fee', line: 24 },
      { field: 'm', param: 'm', line: 24 },
    ]);
  });

  it("collects: a parameter added to a held collection (append, add, [k] =, a list under a key), or to another object's", () => {
    const src = `class L: pass
class Topic:
    def __init__(self):
        self.subs = []
class Bus:
    def __init__(self):
        self.subs = []
        self.named = {}
        self.topics = {}
    def on(self, l):
        self.subs.append(l)
    def name(self, k, l):
        self.named[k] = l
    def sub(self, t, l):
        self.topics.setdefault(t, []).append(l)
    def into(self, t, l):
        t.subs.append(l)
    def not_param(self):
        x = L()
        self.subs.append(x)
`;
    expect(method(src, 'Bus', 'on').collects).toEqual([{ field: 'subs', param: 'l', line: 11, onThis: true }]);
    expect(method(src, 'Bus', 'name').collects).toEqual([{ field: 'named', param: 'l', line: 13, onThis: true }]);
    expect(method(src, 'Bus', 'sub').collects).toEqual([{ field: 'topics', param: 'l', line: 15, onThis: true }]);
    expect(method(src, 'Bus', 'into').collects).toEqual([{ field: 'subs', param: 'l', line: 17, onThis: false }]);
    expect(method(src, 'Bus', 'not_param').collects).toEqual([]);
  });

  it("builds: a held collection filled with new objects of the learner's classes", () => {
    const src = `class A: pass
class B: pass
class Reg:
    def __init__(self):
        self.list = [A()]
        self.map = {"a": A(), "b": B()}
        self.one = A()
        self.list.append(B())
        self.floors = [A() for _ in range(3)]
        self.names = ["x"]
`;
    expect(method(src, 'Reg', 'constructor').builds).toEqual([
      { field: 'list', classes: ['A', 'B'], line: 5 },
      { field: 'map', classes: ['A', 'B'], line: 6 },
      { field: 'floors', classes: ['A'], line: 9 },
    ]);
  });

  it('follows: a loop that walks a chain x = x.next', () => {
    const src = `class Node:
    def __init__(self):
        self.next = None
        self.v = 0
    def total(self):
        s, n = 0, self
        while n is not None:
            s += n.v
            n = n.next
        return s
    def skip(self):
        n = self
        n = n.next
        return n
`;
    expect(method(src, 'Node', 'total').follows).toEqual([{ field: 'next', line: 9 }]);
    expect(method(src, 'Node', 'skip').follows).toEqual([]);
  });

  it('typeChecks: isinstance, type() comparison, a type/kind field compared with a literal or enum member, match on a type field or class pattern', () => {
    const src = `from enum import Enum
class Kind(Enum):
    CIRCLE = 1
    SQUARE = 2
class Shape:
    def __init__(self):
        self.type = "c"
        self.kind = Kind.CIRCLE
    def get_type(self):
        return self.type
class Sq(Shape): pass
class Area:
    def a(self, s):
        return 1 if isinstance(s, (Sq, Shape)) else 0
    def b(self, s, o):
        return 1 if type(s) == type(o) else 0
    def c(self, s):
        return 1 if s.type == "circle" else 0
    def d(self, s):
        return 1 if "sq" == s.get_type() else 0
    def e(self, s):
        return 1 if s.kind is Kind.CIRCLE else 0
    def f(self, s):
        match s.kind:
            case Kind.CIRCLE:
                return 1
            case _:
                return 0
    def g(self, s):
        match s:
            case Sq():
                return 1
        return 0
    def h(self, s):
        return 1 if s.type in ("a", "b") else 0
    def none(self, s, type):
        return len(s.get_type()) + len(type) + len(f"{s.type}")
`;
    const tc = (m: string) => method(src, 'Area', m).typeChecks?.map((t) => t.text);
    expect(tc('a')).toEqual(['isinstance Sq, Shape']);
    expect(tc('b')).toEqual(['type() comparison']);
    expect(tc('c')).toEqual(['type field compared with a literal']);
    expect(tc('d')).toEqual(['type field compared with a literal']);
    expect(tc('e')).toEqual(['type field compared with a literal']);
    expect(tc('f')).toEqual(['switch on a type field']);
    expect(tc('g')).toEqual(['case Sq() class pattern']);
    expect(tc('h')).toEqual(['type field compared with a literal']);
    expect(tc('none')).toEqual([]);
  });

  it('creator tables: a module dict of classes or maker lambdas (declared or filled), one kept in a class, and a free function that returns one of several classes', () => {
    const src = `class Piece: pass
class King(Piece): pass
class Pawn(Piece): pass
MAKERS = {"k": King, "p": lambda: Pawn()}
LATER = {}
LATER["k"] = King
LATER["p"] = Pawn
ONE = {"k": King}
class Board:
    KINDS = {"k": King}
    def __init__(self):
        self.by_put = {}
        self.by_put["k"] = King
        self.by_put["p"] = Pawn
    def add(self):
        Board.KINDS["p"] = Pawn
def make(k):
    if k == "k":
        return King()
    return Pawn()
def one():
    return King()
`;
    expect(read(src).creatorMaps).toEqual([
      { name: 'Board.KINDS', line: 10, makes: ['King', 'Pawn'] },
      { name: 'Board.by_put', line: 13, makes: ['King', 'Pawn'] },
      { name: 'MAKERS', line: 4, makes: ['King', 'Pawn'] },
      { name: 'LATER', line: 6, makes: ['King', 'Pawn'] },
      { name: 'make()', line: 17, makes: ['King', 'Pawn'] },
    ]);
  });
});

describe('pattern checks on small Python programs (positive and negative)', () => {
  const cases: ReadonlyArray<[Parameters<typeof checkPattern>[0], string, string]> = [
    [
      'strategy',
      `from abc import ABC, abstractmethod
class PayMethod(ABC):
    @abstractmethod
    def pay(self, a): ...
class Card(PayMethod):
    def pay(self, a):
        return a
class Cash(PayMethod):
    def pay(self, a):
        return a + 1
class Shop:
    def __init__(self, method):
        self.method = method
    def checkout(self, a):
        return self.method.pay(a)
`,
      `class Shop:
    def checkout(self, kind, a):
        if kind == "card":
            return a
        return a + 1
`,
    ],
    [
      'state',
      `class Idle:
    def press(self, m):
        m.state = BUSY
        return "start"
class Busy:
    def press(self, m):
        m.state = IDLE
        return "stop"
IDLE = Idle()
BUSY = Busy()
class Machine:
    def __init__(self):
        self.state = IDLE
    def press(self):
        return self.state.press(self)
`,
      `class Card:
    def pay(self, a):
        return a
class Cash:
    def pay(self, a):
        return a + 1
class Shop:
    def __init__(self, method):
        self.method = method
    def checkout(self, a):
        return self.method.pay(a)
`,
    ],
    [
      'observer',
      `class Bus:
    def __init__(self):
        self.subs = []
    def on(self, fn):
        self.subs.append(fn)
    def emit(self, e):
        for s in self.subs:
            s(e)
`,
      `class Bus:
    def __init__(self):
        self.last = None
    def on(self, fn):
        self.last = fn
    def emit(self, e):
        self.last(e)
`,
    ],
    [
      'chain',
      `class Handler:
    def handle(self, r):
        raise NotImplementedError
class A(Handler):
    def __init__(self, nxt):
        self.next = nxt
    def handle(self, r):
        if r < 10:
            return "A"
        return self.next.handle(r)
class B(Handler):
    def handle(self, r):
        return "B"
`,
      `class Handler:
    def handle(self, r):
        raise NotImplementedError
class A(Handler):
    def __init__(self, nxt):
        self.next = nxt
    def handle(self, r):
        return self.next.handle(r)
class B(Handler):
    def handle(self, r):
        return "B"
`,
    ],
    [
      'decorator',
      `class Drink:
    def cost(self):
        raise NotImplementedError
class Plain(Drink):
    def cost(self):
        return 2
class Milk(Drink):
    def __init__(self, inner):
        self.inner = inner
    def cost(self):
        return self.inner.cost() + 1
`,
      `class Plain:
    def cost(self):
        return 2
class Milk:
    def __init__(self):
        self.inner = Plain()
    def price(self):
        return self.inner.cost() + 1
`,
    ],
    [
      'factory',
      `class Vehicle: pass
class Car(Vehicle): pass
class Bike(Vehicle): pass
class Maker:
    def make(self, k):
        if k == "car":
            return Car()
        return Bike()
`,
      `class Vehicle: pass
class Car(Vehicle): pass
class Bike(Vehicle): pass
class Maker:
    def make(self):
        c = Car()
        b = Bike()
        return 2
`,
    ],
    [
      'singleton',
      `class Config:
    _instance = None
    @classmethod
    def get(cls):
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance
`,
      `class Config:
    @staticmethod
    def get():
        return Config()
`,
    ],
    [
      'template',
      `from abc import ABC, abstractmethod
class Game(ABC):
    def play(self):
        self.setup()
        return self.turn()
    def setup(self):
        pass
    @abstractmethod
    def turn(self): ...
class Chess(Game):
    def turn(self):
        return "c"
class Go(Game):
    def turn(self):
        return "g"
`,
      `class Game:
    def play(self):
        return 1
class Chess(Game):
    def turn(self):
        return "c"
class Go(Game):
    def turn(self):
        return "g"
`,
    ],
    [
      'polymorphism',
      `from abc import ABC, abstractmethod
class Shape(ABC):
    @abstractmethod
    def area(self): ...
class Sq(Shape):
    def area(self):
        return 4
class Ci(Shape):
    def area(self):
        return 3
class Report:
    def total(self, shapes: list[Shape]):
        return sum(s.area() for s in shapes)
    def one(self, s: Shape):
        return s.area()
`,
      `from abc import ABC, abstractmethod
class Shape(ABC):
    @abstractmethod
    def area(self): ...
class Sq(Shape):
    def area(self):
        return 4
class Ci(Shape):
    def area(self):
        return 3
class Report:
    def of(self, s: Shape):
        if isinstance(s, Sq):
            return 4
        return s.area()
    def sq(self, s: Sq):
        return s.area()
    def untyped(self, s):
        return s.area()
`,
    ],
  ];
  for (const [id, yes, no] of cases) {
    it(`${id}: present in the positive program, absent in the negative one`, () => {
      const y = read(yes);
      const n = read(no);
      expect(checkPattern(id, y.classes, { creatorMaps: y.creatorMaps }).status).toBe('present');
      expect(checkPattern(id, n.classes, { creatorMaps: n.creatorMaps }).status).toBe('absent');
    });
  }

  it('factory: a creator table, a free factory function and a keyed registry are factories too', () => {
    const table = `class Piece: pass
class King(Piece): pass
class Pawn(Piece): pass
MAKERS = {"k": King, "p": Pawn}
`;
    const r = read(table);
    expect(checkPattern('factory', r.classes, { creatorMaps: r.creatorMaps }).status).toBe('present');
    const fn = read(`class King: pass\nclass Pawn: pass\ndef make(k):\n    return King() if k == "k" else Pawn()\n`);
    expect(checkPattern('factory', fn.classes, { creatorMaps: fn.creatorMaps }).status).toBe('present');
    const registry = `class Channel:
    def send(self, t):
        raise NotImplementedError
class Email(Channel):
    def send(self, t):
        return "e"
class Sms(Channel):
    def send(self, t):
        return "s"
class Registry:
    def __init__(self):
        self.channels = {"e": Email(), "s": Sms()}
    def get(self, k):
        return self.channels[k]
`;
    expect(checkPattern('factory', classes(registry)).status).toBe('present');
    expect(checkPattern('factory', classes(registry.replace('"s": Sms()', '"s": Email()'))).status).toBe('absent');
  });
});

describe('structuralReview on Python: each finding appears for the code that shows it, and not otherwise', () => {
  const principles = (src: string, thresholds = {}) => structuralReview(classes(src), { thresholds }).findings.map((f) => `${f.principle}:${f.className}`);

  it('type checks → open/closed, with the lines', () => {
    const bad = `class Shape:
    def __init__(self, type, r):
        self.type = type
        self.r = r
class Area:
    def of(self, s):
        if s.type == "circle":
            return 3 * s.r * s.r
        if s.type == "square":
            return s.r * s.r
        return 0
`;
    const good = `class Shape:
    def area(self):
        raise NotImplementedError
class Circle(Shape):
    def area(self):
        return 3
class Square(Shape):
    def area(self):
        return 4
class Area:
    def of(self, s):
        return s.area()
`;
    expect(structuralReview(classes(bad)).findings.find((f) => f.principle === 'open-closed')?.observed).toMatch(/2 times.*line 7.*line 9/);
    expect(principles(good)).not.toContain('open-closed:Area');
  });

  // Fee is abstract: holding a concrete class is a finding of its own (review()), not the one tested here.
  it('creating a collaborator that has alternatives → dependency inversion; handing it in does not', () => {
    const fees = `from abc import ABC, abstractmethod
class Fee(ABC):
    def cost(self):
        return 1
    @abstractmethod
    def name(self): ...
class Hourly(Fee):
    def name(self):
        return "h"
class Flat(Fee):
    def name(self):
        return "f"
`;
    const made = `${fees}class Office:
    def __init__(self):
        self.fee = Hourly()
    def bill(self):
        return self.fee.cost()
`;
    const handed = `${fees}class Office:
    def __init__(self, fee):
        self.fee = fee
    def bill(self):
        return self.fee.cost()
`;
    expect(principles(made)).toContain('dependency-inversion:Office');
    expect(principles(handed)).not.toContain('dependency-inversion:Office');
  });

  it('size and coupling use the stated thresholds', () => {
    const methods = Array.from({ length: 4 }, (_, i) => `    def m${String(i)}(self):\n        return ${String(i)}\n`).join('');
    const src = `class Big:\n${methods}    def _hidden(self):\n        return 0\n`;
    expect(principles(src)).not.toContain('size:Big');
    expect(principles(src, { methods: 3 })).toContain('size:Big');
    expect(DEFAULT_THRESHOLDS.methods).toBe(12);
    const hub = `class A: pass\nclass B: pass\nclass C: pass\nclass Hub:\n    def __init__(self):\n        self.a = A()\n        self.b = B()\n        self.c = C()\n`;
    expect(principles(hub)).not.toContain('coupling:Hub');
    expect(principles(hub, { fanOut: 2 })).toContain('coupling:Hub');
  });

  it('a raise-only override is reported as unsupported (Liskov)', () => {
    expect(principles(`class Bird:\n    def fly(self):\n        return "up"\nclass Penguin(Bird):\n    def fly(self):\n        raise ValueError("cannot fly")\n`)).toContain('liskov:Penguin');
    expect(principles(`class Bird:\n    def fly(self):\n        return "up"\nclass Eagle(Bird):\n    def fly(self):\n        return "high"\n`)).not.toContain('liskov:Eagle');
  });

  it('methods are grouped by the fields they use', () => {
    const src = `class Two:\n    def __init__(self):\n        self.a = 0\n        self.b = 0\n    def get_a(self):\n        return self.a\n    def set_a(self, v):\n        self.a = v\n    def get_b(self):\n        return self.b\n`;
    const node = fromCode(classes(src)).diagram.nodes[0];
    expect(new Set(node?.methods.filter((m) => m.kind !== 'constructor').map((m) => m.concern))).toEqual(new Set(['fields a', 'fields b']));
  });
});
