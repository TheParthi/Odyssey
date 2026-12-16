import { describe, expect, it } from 'vitest';
import type { CodeClass, CodeMethod } from './fromCode.js';
import { fromCode } from './fromCode.js';
import { readCpp, tokenize } from './cpp.js';
import { checkPattern } from './patterns.js';
import { DEFAULT_THRESHOLDS, structuralReview } from './smells.js';

/** One source string is one file; a record is several files. */
const read = (src: string | Record<string, string>) => {
  const files = typeof src === 'string' ? [{ name: 'simulation.cpp', content: src }] : Object.entries(src).map(([name, content]) => ({ name, content }));
  const r = readCpp(files);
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
  it('skips comments and preprocessor lines, and keeps braces and quotes inside literals out of the structure', () => {
    const src = `// class Fake {
/* class AlsoFake { "unclosed
*/
#include "odyssey.hpp"
#define WIDE(x) \\
  { x }
class A {
 public:
  std::string s = "} // not a comment { /* nor this */";
  char c = '{';
  char q = '\\'';
  std::string esc = "say \\"hi\\" {";
  std::string raw = R"x(a "quoted" } brace
  )" still inside )x";
  std::u8string u = u8"{";
  long long big = 1'000'000LL + 0x1F;
  int after() { return 1; }
};`;
    const a = classes(src);
    expect(a.map((c) => c.name)).toEqual(['A']);
    expect(a[0]?.line).toBe(7);
    expect(a[0]?.methods.map((m) => [m.name, m.line])).toEqual([['after', 17]]);
    expect(a[0]?.fields.map((f) => f.name)).toEqual(['s', 'c', 'q', 'esc', 'raw', 'u', 'big']);
  });

  it('keeps > as its own token so nested template arguments close, and still reads shifts', () => {
    expect(tokenize('std::vector<std::unique_ptr<X>>').map((t) => t.v)).toEqual(['std', '::', 'vector', '<', 'std', '::', 'unique_ptr', '<', 'X', '>', '>', '']);
    const src = `class A { public: int n; int m;
  int f(int x) { x >>= 1; return (x >> 1) + (n << 2) + (x >= 2 ? 1 : 0) + (n < m && m > 1 ? 1 : 0); }
};`;
    expect(method(src, 'A', 'f').fieldsUsed).toEqual(['m', 'n']);
  });

  it('reads templates, lambdas, casts, structured bindings and range-for', () => {
    const src = `#include <map>
template <typename T> class Box { public: T value; T get() const { return value; } };
class Shape { public: virtual ~Shape() = default; virtual int area() const { return 0; } };
class Sq : public Shape { public: int area() const override { return 4; } };
class Uses {
 public:
  std::map<std::string, std::vector<std::unique_ptr<Shape>>> deep;
  std::function<long long(const std::string&)> fn;
  int total() {
    int t = static_cast<int>(3.5) + (int)2 + int(1);
    auto add = [this, &t](const Shape& s) -> int { return s.area() + t; };
    for (const auto& [k, v] : deep) t += static_cast<int>(v.size());
    if (auto it = deep.find("a"); it != deep.end()) t++;
    return t + add(Sq{});
  }
};`;
    const all = classes(src);
    expect(all.map((c) => c.name)).toEqual(['Box', 'Shape', 'Sq', 'Uses']);
    const uses = cls(src, 'Uses');
    expect(uses.fields.map((f) => f.declaredType)).toEqual(['std::map<std::string, std::vector<std::unique_ptr<Shape>>>', 'std::function<long long(const std::string&)>']);
    expect(uses.creates).toEqual(['Sq']);
  });

  it('reports an unclosed string, comment or raw string with its file and line', () => {
    expect(readCpp([{ name: 'a.cpp', content: 'class A {\n  std::string s = "oops;\n};' }])).toMatchObject({ ok: false, file: 'a.cpp', line: 2 });
    expect(readCpp([{ name: 'b.cpp', content: 'class B {};\n\n/* never closed' }])).toMatchObject({ ok: false, file: 'b.cpp', line: 3 });
    expect(readCpp([{ name: 'c.cpp', content: 'class C {\n std::string t = R"(abc\n' }])).toMatchObject({ ok: false, file: 'c.cpp', line: 2 });
    const bad = readCpp([{ name: 'd.cpp', content: 'class D {\n  void f() {\n    int x = ;\n  }\n};' }]);
    expect(bad).toMatchObject({ ok: false, file: 'd.cpp', line: 3 });
  });
});

describe('class-level facts', () => {
  it('struct/class access, bases, interfaces, abstract classes, namespaces, nesting, enums and forward declarations', () => {
    const src = `namespace shop {
class Named;
class Shape { public: virtual ~Shape() = default; virtual double area() const = 0; virtual std::string label() const = 0; };
class Named { public: virtual std::string name() const = 0; };
class Base : public Shape, public virtual Named { public: virtual std::string kind() const = 0; std::string name() const override { return kind(); } protected: int id = 0; };
class Circle final : public Base { std::string kind() const override { return "c"; } public: double area() const override { return 3; } std::string label() const override { return "o"; } };
struct Point { int x; int y; };
class Outer { public: struct Inner { int v; }; Inner in; };
enum class Color { Red, Green };
}`;
    const all = classes(src);
    expect(all.map((c) => c.name)).toEqual(['Shape', 'Named', 'Base', 'Circle', 'Point', 'Outer', 'Inner']);
    expect(all.find((c) => c.name === 'Shape')).toMatchObject({ isInterface: true, parent: null });
    expect(all.find((c) => c.name === 'Shape')?.methods.map((m) => [m.name, m.isAbstract === true])).toEqual([
      ['area', true],
      ['label', true],
    ]);
    // A base with a data field or a method body is not an interface: the first such base is the parent.
    expect(all.find((c) => c.name === 'Base')).toMatchObject({ isInterface: false, isAbstract: true, parent: null, interfaces: ['Shape', 'Named'] });
    expect(all.find((c) => c.name === 'Circle')).toMatchObject({ parent: 'Base', isAbstract: false });
    // Default access: struct members are public, class members private.
    expect(all.find((c) => c.name === 'Point')?.fields.map((f) => f.isPrivate)).toEqual([false, false]);
    expect(all.find((c) => c.name === 'Circle')?.methods.map((m) => [m.name, m.isPrivate])).toEqual([
      ['kind', true],
      ['area', false],
      ['label', false],
    ]);
  });

  it('fields: declared type with pointers and smart pointers stripped, aliases expanded, newOf, static fields left out', () => {
    const src = `class Engine {};
using EngineRef = std::shared_ptr<Engine>;
class Car {
 public:
  Car() : backup(std::make_unique<Engine>()) {}
 private:
  Engine engine;
  std::vector<Engine> spares;
  std::unique_ptr<Engine> backup;
  EngineRef shared;
  const Engine* view = nullptr;
  static int count;
};`;
    const car = cls(src, 'Car');
    expect(car.fields).toEqual([
      { name: 'engine', line: 7, isPrivate: true, newOf: 'Engine', declaredType: 'Engine' },
      { name: 'spares', line: 8, isPrivate: true, newOf: null, declaredType: 'std::vector<Engine>' },
      { name: 'backup', line: 9, isPrivate: true, newOf: 'Engine', declaredType: 'Engine' },
      { name: 'shared', line: 10, isPrivate: true, newOf: null, declaredType: 'Engine' },
      { name: 'view', line: 11, isPrivate: true, newOf: null, declaredType: 'Engine' },
    ]);
    const { diagram } = fromCode(classes(src));
    expect(diagram.edges.filter((e) => e.kind === 'has').map((e) => `${e.field ?? ''}@${String(e.line)}`)).toEqual(['engine@7', 'backup@9', 'shared@10', 'view@11']);
  });

  it('class-level creates: new, make_unique, make_shared, X{…}, X(…), value members and locals', () => {
    const src = `class A {}; class B {}; class C {}; class D {}; class E {};
class Maker {
 public:
  A a;
  void f() { auto b = std::make_shared<B>(); C* c = new C(); D d; auto e = E{}; }
};`;
    expect(cls(src, 'Maker').creates).toEqual(['A', 'B', 'C', 'D', 'E']);
  });

  it('staticSelf: a static member or static local holding the class, with a static accessor', () => {
    const lazy = `class Config {
  static Config* instance;
 public:
  static Config& get() {
    if (instance == nullptr) instance = new Config();
    return *instance;
  }
};
Config* Config::instance = nullptr;`;
    expect(cls(lazy, 'Config').staticSelf).toEqual({ field: 'instance', line: 5 });
    const meyers = `class Config { Config() {}
 public:
  static Config& get() { static Config inst; return inst; }
};`;
    expect(cls(meyers, 'Config').staticSelf).toEqual({ field: 'inst', line: 3 });
    expect(cls(`class Config { public: static Config get() { return Config(); } };`, 'Config').staticSelf).toBeNull();
    // A static member with no accessor is not an instance guard.
    expect(cls(`class Config { public: static Config* instance; };`, 'Config').staticSelf).toBeNull();
  });

  it('skips the harness files by name and maps every class to its file', () => {
    const r = read({
      'odyssey.hpp': 'namespace odyssey { class Op { public: std::string op; }; }',
      'main.cpp': 'class Hidden {}; int main() { return 0; }',
      'simulation.cpp': 'class Shop {}; std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) { return {}; }',
      'extra.hpp': 'class Json {};',
    });
    expect(r.classes.map((c) => c.name)).toEqual(['Shop', 'Json']);
    expect(r.ok && r.fileOf).toEqual({ Shop: 'simulation.cpp', Json: 'extra.hpp' });
  });

  it('out-of-class definitions attach to their class: the member line is the declaration, body facts keep their lines', () => {
    const src = `class Pay { public: virtual int go() = 0; };
class H {
 public:
  explicit H(Pay* p);
  int f();
 private:
  Pay* p;
};
H::H(Pay* p) : p(p) {}
int H::f() {
  return p->go();
}`;
    expect(method(src, 'H', 'constructor')).toMatchObject({ line: 4, stores: [{ field: 'p', param: 'p', line: 9 }] });
    expect(method(src, 'H', 'f').line).toBe(5);
    expect(calls(method(src, 'H', 'f'))).toEqual(['field:p.go@11']);
  });
});

describe('method facts, each with a positive and a negative program', () => {
  it('params, isPrivate, isStatic, throwsOnly (odyssey::refuse), isAbstract; = delete and destructors are not methods', () => {
    const src = `class S {
  static int helper(int a, const std::string&) { return a; }
 public:
  virtual ~S() = default;
  S(const S&) = delete;
  void refuse() { odyssey::refuse("unsupported"); }
  void works(bool x) { if (x) odyssey::refuse("no"); }
  virtual void step(int n) = 0;
};`;
    expect(cls(src, 'S').methods.map((m) => m.name)).toEqual(['helper', 'refuse', 'works', 'step']);
    expect(method(src, 'S', 'helper')).toMatchObject({ params: ['a'], isPrivate: true, isStatic: true, throwsOnly: false });
    expect(method(src, 'S', 'refuse').throwsOnly).toBe(true);
    expect(method(src, 'S', 'works').throwsOnly).toBe(false);
    expect(method(src, 'S', 'step')).toMatchObject({ isAbstract: true, params: ['n'] });
    expect(method(src, 'S', 'works').isAbstract).toBeUndefined();
  });

  it('fieldsUsed: this->f and bare f count; a parameter or local of the same name does not', () => {
    const src = `class P {
  int a; int b; int c; static int s;
  int f(int b) { int c = 1; return a + this->b + b + c + s; }
  int g() { return c; }
};`;
    expect(method(src, 'P', 'f').fieldsUsed).toEqual(['a', 'b']);
    expect(method(src, 'P', 'g').fieldsUsed).toEqual(['c']);
  });

  it('calls via field (->, ., this->, *f, alias), self (bare method, this->), guarded inside if/ternary/&&/loop/after an early refuse', () => {
    const src = `class Pay { public: int go() { return 1; } int check() { return 0; } };
class H {
  std::unique_ptr<Pay> p;
  Pay q;
 public:
  int f(bool x) {
    p->go();
    this->q.check();
    Pay* alias = p.get();
    alias->go();
    helper();
    this->helper();
    if (x) p->go();
    int y = x ? q.go() : 0;
    bool z = x && (*p).check() > 0;
    for (int i = 0; i < 2; i++) p->go();
    if (!x) odyssey::refuse("no");
    free(y, z);
    return p->go();
  }
  void helper() {}
};`;
    expect(calls(method(src, 'H', 'f'))).toEqual(['field:p.go@7', 'field:q.check@8', 'field:p.go@10', 'self:.helper@11', 'self:.helper@12', 'field:p.go@13?', 'field:q.go@14?', 'field:p.check@15?', 'field:p.go@16?', 'field:p.go@19?']);
    // A local that is reassigned is not an alias of the field; it is still a call on a variable declared Pay.
    const re = `class Pay { public: int go() { return 1; } };
class H { Pay* p; public: void f(Pay* q) { Pay* a = p; a = q; a->go(); } };`;
    expect(method(re, 'H', 'f').calls).toEqual([expect.objectContaining({ via: 'typed', field: 'a', method: 'go', declaredType: 'Pay' })]);
  });

  it('calls via each: range-for over a field, its pairs, a structured binding, std algorithms; stops when the walk can end early', () => {
    const src = `class L { public: void on(const std::string& e) {} bool can(const std::string& e) { return true; } };
class Bus {
  std::vector<std::unique_ptr<L>> subs;
  std::map<std::string, L*> byName;
  std::vector<std::function<void(const std::string&)>> fns;
 public:
  void all(const std::string& e) { for (auto& s : subs) s->on(e); }
  void pairs(const std::string& e) { for (auto& p : byName) p.second->on(e); }
  void bound(const std::string& e) { for (const auto& [k, s] : byName) s->on(e); }
  void algo(const std::string& e) { std::for_each(subs.begin(), subs.end(), [&](const std::unique_ptr<L>& s) { s->on(e); }); }
  L* first(const std::string& e) { for (auto& s : subs) if (s->can(e)) return s.get(); return nullptr; }
  bool any(const std::string& e) { return std::any_of(subs.begin(), subs.end(), [&](const auto& s) { return s->can(e); }); }
  void call(const std::string& e) { for (auto& f : fns) f(e); }
  void local(const std::string& e) { std::vector<L*> mine; for (auto* s : mine) s->on(e); }
};`;
    const each = (m: string) => method(src, 'Bus', m).calls?.filter((c) => c.via === 'each').map((c) => `${c.field}.${c.method}${c.stops === true ? ' stops' : ''}`);
    expect(each('all')).toEqual(['subs.on']);
    expect(each('pairs')).toEqual(['byName.on']);
    expect(each('bound')).toEqual(['byName.on']);
    expect(each('algo')).toEqual(['subs.on']);
    expect(each('first')).toEqual(['subs.can stops']);
    expect(each('any')).toEqual(['subs.can stops']);
    expect(each('call')).toEqual(['fns.()']);
    expect(each('local')).toEqual([]);
  });

  it('calls via lookup (f[k], f.at(k), f.find(k)->second, an iterator local, a local picked by key) and via member (x.f.m())', () => {
    const src = `class C { public: void send() {} };
class Reg {
 public:
  std::map<std::string, std::unique_ptr<C>> channels;
  std::vector<std::pair<std::string, C*>> list;
  C board;
  void f(const std::string& k, Reg& other) {
    channels[k]->send();
    channels.at(k)->send();
    channels.find(k)->second->send();
    auto it = channels.find(k);
    if (it != channels.end()) it->second->send();
    C* picked = nullptr;
    for (auto& e : list) if (e.first == k) picked = e.second;
    picked->send();
    other.channels.clear();
  }
};`;
    expect(method(src, 'Reg', 'f').calls?.filter((c) => c.via === 'lookup' || c.via === 'member').map((c) => `${c.via}:${c.field}.${c.method}`)).toEqual([
      'lookup:channels.send',
      'lookup:channels.send',
      'lookup:channels.send',
      'lookup:channels.send',
      'lookup:list.send',
      'member:channels.clear',
    ]);
    // at() on a field holding one of the learner's classes is that class's own method, not a lookup.
    const own = `class Board { public: int at(int k) { return k; } }; class G { Board board; public: int f() { return board.at(1); } };`;
    expect(calls(method(own, 'G', 'f'))).toEqual(['field:board.at@1']);
  });

  it('creates, returned only when the new object is what the method gives back', () => {
    const src = `class A {}; class B {};
class F {
 public:
  std::unique_ptr<A> direct(bool k) { if (k) return std::make_unique<A>(); return nullptr; }
  A* both(bool k) { return k ? new A() : nullptr; }
  B value() { return B{}; }
  A local() { A a; return a; }
  std::function<std::unique_ptr<A>()> lambda() { return [] { return std::make_unique<A>(); }; }
};`;
    const made = (m: string) => method(src, 'F', m).creates?.map((c) => `${c.name}${c.returned ? '!' : ''}`);
    expect(made('direct')).toEqual(['A!']);
    expect(made('both')).toEqual(['A!']);
    expect(made('value')).toEqual(['B!']);
    expect(made('local')).toEqual(['A']);
    expect(made('lambda')).toEqual(['A!']);
  });

  it('stores (member initialisers and this->f = p, through std::move and a setter), writes and paramWrites', () => {
    const src = `class M { public: int state; };
class S {
  int fee; int other; int seen; std::unique_ptr<M> m;
 public:
  S(int fee, int x, std::unique_ptr<M> m) : fee(fee), m(std::move(m)) { other = x; seen = 0; }
  void move(M& m) { m.state = 2; seen += 1; }
  void ptr(M* m) { m->state = 3; }
  void local(int fee) { int other = fee; }
};
class T { int t; public: T(int v) { setT(v); } void setT(int x) { t = x; } };`;
    expect(method(src, 'S', 'constructor').stores).toEqual([
      { field: 'fee', param: 'fee', line: 5 },
      { field: 'm', param: 'm', line: 5 },
      { field: 'other', param: 'x', line: 5 },
    ]);
    expect(method(src, 'S', 'constructor').writes).toEqual(['fee', 'm', 'other', 'seen']);
    expect(method(src, 'S', 'move')).toMatchObject({ writes: ['seen'], paramWrites: [{ param: 'm', field: 'state', line: 6 }], stores: [] });
    expect(method(src, 'S', 'ptr').paramWrites).toEqual([{ param: 'm', field: 'state', line: 7 }]);
    expect(method(src, 'S', 'local')).toMatchObject({ writes: [], stores: [] });
    expect(method(src, 'T', 'constructor').stores).toEqual([{ field: 't', param: 'v', line: 10 }]);
  });

  it("collects: a parameter added to a held collection (push_back, emplace_back, insert, [k] =), or to another object's", () => {
    const src = `class L {};
class Topic { public: std::vector<L*> subs; };
class Bus {
  std::vector<std::shared_ptr<L>> subs;
  std::map<std::string, L*> named;
 public:
  void on(std::shared_ptr<L> l) { subs.push_back(std::move(l)); }
  void name(const std::string& k, L* l) { named[k] = l; }
  void into(Topic& t, L* l) { t.subs.push_back(l); }
  void notParam() { auto x = std::make_shared<L>(); subs.push_back(x); }
};`;
    expect(method(src, 'Bus', 'on').collects).toEqual([{ field: 'subs', param: 'l', line: 7, onThis: true }]);
    expect(method(src, 'Bus', 'name').collects).toEqual([{ field: 'named', param: 'l', line: 8, onThis: true }]);
    expect(method(src, 'Bus', 'into').collects).toEqual([{ field: 'subs', param: 'l', line: 9, onThis: false }]);
    expect(method(src, 'Bus', 'notParam').collects).toEqual([]);
  });

  it("builds: a held collection filled with new objects of the learner's classes", () => {
    const src = `class A {}; class B {};
class Reg {
  std::vector<std::unique_ptr<A>> list;
  std::map<std::string, std::unique_ptr<A>> map;
  std::unique_ptr<A> one = std::make_unique<A>();
 public:
  Reg() {
    list.push_back(std::make_unique<A>());
    map["a"] = std::make_unique<A>();
    map.emplace("b", std::make_unique<B>());
  }
};`;
    expect(method(src, 'Reg', 'constructor').builds).toEqual([
      { field: 'list', classes: ['A'], line: 8 },
      { field: 'map', classes: ['A', 'B'], line: 9 },
    ]);
  });

  it('follows: a loop that walks a chain x = x->next', () => {
    const src = `class Node { public: Node* next; int v;
  int sum() { int s = 0; for (Node* n = this; n != nullptr; n = n->next) s += n->v; return s; }
  int len() { Node* n = this; int k = 0; while (n) { n = n->next; k++; } return k; }
  Node* skip() { Node* n = this; n = n->next; return n; }
};`;
    expect(method(src, 'Node', 'sum').follows).toEqual([{ field: 'next', line: 2 }]);
    expect(method(src, 'Node', 'len').follows).toEqual([{ field: 'next', line: 3 }]);
    expect(method(src, 'Node', 'skip').follows).toEqual([]);
  });

  it('typeChecks: dynamic_cast, typeid comparison, a type/kind member compared with a literal or enumerator, switch on a type member', () => {
    const src = `enum class Kind { Circle, Square };
class Shape { public: virtual ~Shape() = default; std::string type; Kind kind; std::string getType() const { return type; } };
class Sq : public Shape {};
class Area {
  std::string type;
 public:
  int a(Shape* s) { return dynamic_cast<Sq*>(s) != nullptr ? 1 : 0; }
  int b(Shape* s, Shape* o) { return typeid(*s) == typeid(*o) ? 1 : 0; }
  int c(const Shape& s) { return s.type == "circle" ? 1 : 0; }
  int d(Shape* s) { return "sq" == s->getType() ? 1 : 0; }
  int e(const Shape& s) { return s.kind == Kind::Circle ? 1 : 0; }
  int f(const Shape& s) { switch (s.kind) { case Kind::Circle: return 1; default: return 0; } }
  int h() { return type == "x" ? 1 : 0; }
  int none(const Shape& s, const std::string& type) { return static_cast<int>(s.getType().size() + type.size()); }
};`;
    const tc = (m: string) => method(src, 'Area', m).typeChecks?.map((t) => t.text);
    expect(tc('a')).toEqual(['dynamic_cast to Sq']);
    expect(tc('b')).toEqual(['typeid comparison']);
    expect(tc('c')).toEqual(['type field compared with a literal']);
    expect(tc('d')).toEqual(['type field compared with a literal']);
    expect(tc('e')).toEqual(['type field compared with a literal']);
    expect(tc('f')).toEqual(['switch on a type field']);
    expect(tc('h')).toEqual(['type field compared with a literal']);
    expect(tc('none')).toEqual([]);
  });

  it('default member initialisers run in constructors that do not set the member; an implicit constructor is listed only when they do work', () => {
    const src = `class A {};
class WithCtor { std::unique_ptr<A> a = std::make_unique<A>(); int n; public: WithCtor(int n) : n(n) {} WithCtor() : WithCtor(0) {} };
class NoCtor { std::unique_ptr<A> a = std::make_unique<A>(); };
class Plain { std::vector<int> list; };`;
    const ctors = cls(src, 'WithCtor').methods.filter((m) => m.kind === 'constructor');
    expect(ctors.map((m) => m.creates?.map((c) => c.name))).toEqual([['A'], []]);
    expect(cls(src, 'NoCtor').methods).toMatchObject([{ name: 'constructor', kind: 'constructor', line: 3 }]);
    expect(cls(src, 'Plain').methods).toEqual([]);
  });

  it('creator tables: a map of maker lambdas (initialised or filled), and a free function that returns one of several classes', () => {
    const src = `class Piece { public: virtual ~Piece() = default; }; class King : public Piece {}; class Pawn : public Piece {};
using Make = std::function<std::unique_ptr<Piece>()>;
const std::map<std::string, Make> MAKERS = {{"k", [] { return std::make_unique<King>(); }}, {"p", [] { return std::make_unique<Pawn>(); }}};
class Board {
  std::map<std::string, Make> byPut;
 public:
  Board() { byPut["k"] = [] { return std::make_unique<King>(); }; byPut.emplace("p", [] { return std::make_unique<Pawn>(); }); }
};
std::unique_ptr<Piece> make(const std::string& k) {
  if (k == "k") return std::make_unique<King>();
  return std::make_unique<Pawn>();
}
std::unique_ptr<Piece> one() { return std::make_unique<King>(); }`;
    expect(read(src).creatorMaps).toEqual([
      { name: 'Board.byPut', line: 7, makes: ['King', 'Pawn'] },
      { name: 'MAKERS', line: 3, makes: ['King', 'Pawn'] },
      { name: 'make()', line: 9, makes: ['King', 'Pawn'] },
    ]);
  });
});

describe('pattern checks on small C++ programs (positive and negative)', () => {
  const cases: ReadonlyArray<[Parameters<typeof checkPattern>[0], string, string]> = [
    [
      'strategy',
      `class PayMethod { public: virtual ~PayMethod() = default; virtual int pay(int a) = 0; };
       class Card : public PayMethod { public: int pay(int a) override { return a; } };
       class Cash : public PayMethod { public: int pay(int a) override { return a + 1; } };
       class Shop { std::unique_ptr<PayMethod> method; public: explicit Shop(std::unique_ptr<PayMethod> p) : method(std::move(p)) {} int checkout(int a) { return method->pay(a); } };`,
      `class Shop { public: int checkout(const std::string& kind, int a) { if (kind == "card") return a; return a + 1; } };`,
    ],
    [
      'state',
      `class Machine;
       class MState { public: virtual ~MState() = default; virtual std::string press(Machine& m) = 0; };
       class Idle : public MState { public: std::string press(Machine& m) override; };
       class Busy : public MState { public: std::string press(Machine& m) override; };
       Idle IDLE; Busy BUSY;
       class Machine { public: MState* state = &IDLE; std::string press() { return state->press(*this); } };
       std::string Idle::press(Machine& m) { m.state = &BUSY; return "start"; }
       std::string Busy::press(Machine& m) { m.state = &IDLE; return "stop"; }`,
      `class PayMethod { public: virtual int pay(int a) = 0; };
       class Card : public PayMethod { public: int pay(int a) override { return a; } };
       class Cash : public PayMethod { public: int pay(int a) override { return a + 1; } };
       class Shop { PayMethod* method; public: explicit Shop(PayMethod* p) : method(p) {} int checkout(int a) { return method->pay(a); } };`,
    ],
    [
      'observer',
      `class Bus { std::vector<std::function<void(const std::string&)>> subs; public: void on(std::function<void(const std::string&)> fn) { subs.push_back(std::move(fn)); } void emit(const std::string& e) { for (auto& s : subs) s(e); } };`,
      `class Bus { std::function<void(const std::string&)> last; public: void on(std::function<void(const std::string&)> fn) { last = fn; } void emit(const std::string& e) { last(e); } };`,
    ],
    [
      'chain',
      `class Handler { public: virtual std::string handle(int r) = 0; };
       class A : public Handler { Handler* next; public: explicit A(Handler* n) : next(n) {} std::string handle(int r) override { if (r < 10) return "A"; return next->handle(r); } };
       class B : public Handler { public: std::string handle(int r) override { return "B"; } };`,
      `class Handler { public: virtual std::string handle(int r) = 0; };
       class A : public Handler { Handler* next; public: explicit A(Handler* n) : next(n) {} std::string handle(int r) override { return next->handle(r); } };
       class B : public Handler { public: std::string handle(int r) override { return "B"; } };`,
    ],
    [
      'decorator',
      `class Drink { public: virtual int cost() const = 0; };
       class Plain : public Drink { public: int cost() const override { return 2; } };
       class Milk : public Drink { std::unique_ptr<Drink> inner; public: explicit Milk(std::unique_ptr<Drink> inner) : inner(std::move(inner)) {} int cost() const override { return inner->cost() + 1; } };`,
      `class Plain { public: int cost() const { return 2; } };
       class Milk { Plain inner; public: int price() const { return inner.cost() + 1; } };`,
    ],
    [
      'factory',
      `class Vehicle { public: virtual ~Vehicle() = default; }; class Car : public Vehicle {}; class Bike : public Vehicle {};
       class Maker { public: std::unique_ptr<Vehicle> make(const std::string& k) { if (k == "car") return std::make_unique<Car>(); return std::make_unique<Bike>(); } };`,
      `class Vehicle {}; class Car : public Vehicle {}; class Bike : public Vehicle {};
       class Maker { public: int make() { Car c; Bike b; return 2; } };`,
    ],
    [
      'singleton',
      `class Config { static Config* instance; Config() {} public: static Config& get() { if (!instance) instance = new Config(); return *instance; } };`,
      `class Config { public: static Config get() { return Config(); } };`,
    ],
    [
      'template',
      `class Game { public: virtual ~Game() = default; std::string play() { setup(); return turn(); } virtual void setup() {} virtual std::string turn() = 0; };
       class Chess : public Game { public: std::string turn() override { return "c"; } };
       class Go : public Game { public: std::string turn() override { return "g"; } };`,
      `class Game { public: int play() { return 1; } };
       class Chess : public Game { public: std::string turn() { return "c"; } };
       class Go : public Game { public: std::string turn() { return "g"; } };`,
    ],
    [
      'polymorphism',
      `class Shape { public: virtual ~Shape() = default; virtual int area() const = 0; };
       class Sq : public Shape { public: int area() const override { return 4; } };
       class Ci : public Shape { public: int area() const override { return 3; } };
       class Report { public: int total(const std::vector<std::unique_ptr<Shape>>& shapes) { int t = 0; for (const auto& s : shapes) t += s->area(); return t; } int one(const Shape& s) { return s.area(); } };`,
      `class Shape { public: virtual int area() const = 0; };
       class Sq : public Shape { public: int area() const override { return 4; } };
       class Ci : public Shape { public: int area() const override { return 3; } };
       class Report { public: int of(Shape* s) { if (dynamic_cast<Sq*>(s) != nullptr) return 4; return s->area(); } int sq(const Sq& s) { return s.area(); } };`,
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
    const table = `class Piece { public: virtual ~Piece() = default; }; class King : public Piece {}; class Pawn : public Piece {};
const std::map<std::string, std::function<std::unique_ptr<Piece>()>> MAKERS = {{"k", [] { return std::make_unique<King>(); }}, {"p", [] { return std::make_unique<Pawn>(); }}};`;
    const r = read(table);
    expect(checkPattern('factory', r.classes, { creatorMaps: r.creatorMaps }).status).toBe('present');
    const registry = `class Channel { public: virtual std::string send(const std::string& t) = 0; };
class Email : public Channel { public: std::string send(const std::string& t) override { return "e"; } };
class Sms : public Channel { public: std::string send(const std::string& t) override { return "s"; } };
class Registry { std::map<std::string, std::unique_ptr<Channel>> channels; public: Registry() { channels.emplace("e", std::make_unique<Email>()); channels.emplace("s", std::make_unique<Sms>()); } Channel* get(const std::string& k) { return channels.get(k); } };`;
    expect(checkPattern('factory', classes(registry)).status).toBe('present');
    expect(checkPattern('factory', classes(registry.replace('std::make_unique<Sms>()', 'std::make_unique<Email>()'))).status).toBe('absent');
  });
});

describe('structuralReview on C++: each finding appears for the code that shows it, and not otherwise', () => {
  const principles = (src: string, thresholds = {}) => structuralReview(classes(src), { thresholds }).findings.map((f) => `${f.principle}:${f.className}`);

  it('type checks → open/closed, with the lines', () => {
    const bad = `struct Shape { std::string type; int r; int a; };
class Area {
 public:
  int of(const Shape& s) {
    if (s.type == "circle") return 3 * s.r * s.r;
    if (s.type == "square") return s.a * s.a;
    return 0;
  }
};`;
    const good = `class Shape { public: virtual int area() = 0; }; class Circle : public Shape { public: int area() override { return 3; } }; class Square : public Shape { public: int area() override { return 4; } }; class Area { public: int of(Shape& s) { return s.area(); } };`;
    expect(structuralReview(classes(bad)).findings.find((f) => f.principle === 'open-closed')?.observed).toMatch(/2 times.*line 5.*line 6/);
    expect(principles(good)).not.toContain('open-closed:Area');
  });

  // Fee is abstract: holding a concrete class is a finding of its own (review()), not the one tested here.
  it('creating a collaborator that has alternatives → dependency inversion; handing it in does not', () => {
    const made = `class Fee { public: virtual ~Fee() = default; virtual int cost() { return 1; } virtual std::string name() const = 0; }; class Hourly : public Fee { public: std::string name() const override { return "h"; } }; class Flat : public Fee { public: std::string name() const override { return "f"; } };
class Office { std::unique_ptr<Fee> fee; public: Office() : fee(std::make_unique<Hourly>()) {} int bill() { return fee->cost(); } };`;
    const handed = `class Fee { public: virtual ~Fee() = default; virtual int cost() { return 1; } virtual std::string name() const = 0; }; class Hourly : public Fee { public: std::string name() const override { return "h"; } }; class Flat : public Fee { public: std::string name() const override { return "f"; } };
class Office { std::unique_ptr<Fee> fee; public: explicit Office(std::unique_ptr<Fee> fee) : fee(std::move(fee)) {} int bill() { return fee->cost(); } };`;
    expect(principles(made)).toContain('dependency-inversion:Office');
    expect(principles(handed)).not.toContain('dependency-inversion:Office');
  });

  it('size and coupling use the stated thresholds', () => {
    const methods = Array.from({ length: 4 }, (_, i) => `int m${String(i)}() { return ${String(i)}; }`).join(' ');
    const src = `class Big { public: ${methods} private: int hidden() { return 0; } };`;
    expect(principles(src)).not.toContain('size:Big');
    expect(principles(src, { methods: 3 })).toContain('size:Big');
    expect(DEFAULT_THRESHOLDS.methods).toBe(12);
    const hub = `class A {}; class B {}; class C {}; class Hub { A a; B b; C c; };`;
    expect(principles(hub)).not.toContain('coupling:Hub');
    expect(principles(hub, { fanOut: 2 })).toContain('coupling:Hub');
  });

  it('a refuse-only override is reported as unsupported (Liskov)', () => {
    expect(principles(`class Bird { public: virtual std::string fly() { return "up"; } }; class Penguin : public Bird { public: std::string fly() override { odyssey::refuse("cannot fly"); } };`)).toContain('liskov:Penguin');
    expect(principles(`class Bird { public: virtual std::string fly() { return "up"; } }; class Eagle : public Bird { public: std::string fly() override { return "high"; } };`)).not.toContain('liskov:Eagle');
  });

  it('methods are grouped by the fields they use', () => {
    const src = `class Two { int a; int b; public: int getA() { return a; } void setA(int v) { a = v; } int getB() { return b; } };`;
    const node = fromCode(classes(src)).diagram.nodes[0];
    expect(new Set(node?.methods.map((m) => m.concern))).toEqual(new Set(['fields a', 'fields b']));
  });
});
