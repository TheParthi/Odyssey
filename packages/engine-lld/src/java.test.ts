import { describe, expect, it } from 'vitest';
import type { CodeClass, CodeMethod } from './fromCode.js';
import { fromCode } from './fromCode.js';
import { readJava, tokenize } from './java.js';
import { checkPattern } from './patterns.js';
import { DEFAULT_THRESHOLDS, structuralReview } from './smells.js';

/** One source string is one file, Main.java-free; a record is several files. */
const read = (src: string | Record<string, string>) => {
  const files = typeof src === 'string' ? [{ name: 'Code.java', content: src }] : Object.entries(src).map(([name, content]) => ({ name, content }));
  const r = readJava(files);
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

describe('tokenizer edge cases', () => {
  it('skips comments and keeps braces and quotes inside literals out of the structure', () => {
    const src = `// class Fake {
/* class AlsoFake { "unclosed
*/
class A {
  String s = "} // not a comment { /* nor this */";
  char c = '{';
  char q = '\\'';
  String esc = "say \\"hi\\" {";
  String block = """
      a "quoted" } brace
      and \\""" escaped
      """;
  int after() { return 1; }
}`;
    const a = classes(src);
    expect(a.map((c) => c.name)).toEqual(['A']);
    expect(a[0]?.line).toBe(4);
    expect(a[0]?.methods.map((m) => [m.name, m.line])).toEqual([['after', 13]]);
    expect(a[0]?.fields.map((f) => f.name)).toEqual(['s', 'c', 'q', 'esc', 'block']);
  });

  it('reads generics, shifts, numbers, unicode names and annotations', () => {
    const src = `import java.util.*;
@SuppressWarnings({"unchecked", "rawtypes"})
public final class Größe<T extends Comparable<? super T>> {
  private final Map<String, List<Map<Integer, Set<T>>>> deep = new HashMap<>();
  @Deprecated(since = "1") long big = 1_000_000L + 0x1F + 0b101 + 07;
  double d = 1e-3 + .5f + 3.0d;
  int shifts(int x) { x >>= 1; x >>>= 2; x <<= 3; return (x >> 1) + (x >>> 2) + (x << 3) + (x >= 2 ? 1 : 0); }
  <R> R apply(java.util.function.Function<? super T, ? extends R> f, T t) { return f.apply(t); }
}`;
    const c = classes(src)[0];
    expect(c?.name).toBe('Größe');
    expect(c?.fields.find((f) => f.name === 'deep')?.declaredType).toBe('Map<String, List<Map<Integer, Set<T>>>>');
    expect(c?.fields.find((f) => f.name === 'big')?.declaredType).toBe('long');
    expect(c?.methods.map((m) => m.name)).toEqual(['shifts', 'apply']);
    expect(c?.methods.find((m) => m.name === 'apply')?.params).toEqual(['f', 't']);
  });

  it('reads lambdas, method references, casts, anonymous classes and switch expressions', () => {
    const src = `import java.util.*;
import java.util.function.*;
class Shape { int area() { return 0; } }
class Sq extends Shape { int area() { return 4; } }
class Uses {
  List<Shape> shapes = new ArrayList<>();
  Supplier<Shape> make = Sq::new;
  Comparator<Shape> cmp = (Shape a, Shape b) -> a.area() - b.area();
  BiFunction<Integer, Integer, Integer> add = (a, b) -> { return a + b; };
  Runnable r = new Runnable() { public void run() { shapes.clear(); } };
  int total() { return shapes.stream().mapToInt(Shape::area).sum() + (int) (long) (Integer) 3; }
  String name(int k) {
    return switch (k) {
      case 1, 2 -> "small";
      case 3 -> { yield "three"; }
      default -> throw new IllegalArgumentException("no");
    };
  }
  int[] arr = new int[] {1, 2, 3};
  String[][] grid = new String[2][3];
  Class<?> k = String[].class;
}`;
    const c = cls(src, 'Uses');
    // Nothing in the initializers constructs one of the learner's classes or calls anything, so no implicit constructor is listed.
    expect(c.methods.map((m) => m.name)).toEqual(['total', 'name']);
    expect(c.creates).toEqual(['ArrayList', 'Sq', 'Runnable', 'IllegalArgumentException']);
    expect(classes(src).map((x) => x.name)).toEqual(['Shape', 'Sq', 'Uses']);
  });

  it('tells a cast from a parenthesised expression and a generic call from a comparison', () => {
    const src = `class A {
  int n; int m;
  boolean f(Object o) { return (n) < m && (n) > 1 && n < m && ((String) o).isEmpty() && Collections.<String>emptyList().isEmpty(); }
}`;
    expect(method(src, 'A', 'f').fieldsUsed).toEqual(['m', 'n']);
  });

  it('reports an unclosed string, comment or text block with its file and line', () => {
    expect(readJava([{ name: 'A.java', content: 'class A {\n  String s = "oops;\n}' }])).toMatchObject({ ok: false, file: 'A.java', line: 2 });
    expect(readJava([{ name: 'B.java', content: 'class B {}\n\n/* never closed' }])).toMatchObject({ ok: false, file: 'B.java', line: 3 });
    expect(readJava([{ name: 'C.java', content: 'class C {\n String t = """\n abc\n' }])).toMatchObject({ ok: false, file: 'C.java', line: 2 });
    const bad = readJava([{ name: 'D.java', content: 'class D {\n  void f() {\n    int x = ;\n  }\n}' }]);
    expect(bad).toMatchObject({ ok: false, file: 'D.java', line: 3 });
    expect(bad.ok ? '' : bad.message).toMatch(/Expected an expression/);
  });

  it('keeps > as its own token so nested type arguments close', () => {
    expect(tokenize('List<List<X>>').map((t) => t.v)).toEqual(['List', '<', 'List', '<', 'X', '>', '>', '']);
  });
});

describe('class-level facts', () => {
  it('extends, implements, interface extends, abstract, enums, records and nesting', () => {
    const src = `interface Shape extends Comparable<Shape>, Named { double area(); default String label() { return "shape"; } static Shape unit() { return null; } }
interface Named { String name(); }
abstract class Base implements Shape { abstract String kind(); public String name() { return kind(); } }
class Circle extends Base { String kind() { return "c"; } public double area() { return 3; } public int compareTo(Shape o) { return 0; } }
enum Op implements Named {
  ADD { int apply(int a, int b) { return a + b; } },
  NEG;
  int apply(int a, int b) { return 0; }
}
record Point(int x, Shape s) implements Named { public String name() { return "p"; } }
class Outer { class Inner {} static class Nested {} void f() { class Local {} Object o = new Object() { }; } }`;
    const all = classes(src);
    expect(all.map((c) => c.name)).toEqual(['Shape', 'Named', 'Base', 'Circle', 'Op', 'Op.ADD', 'Point', 'Outer', 'Inner', 'Nested', 'Local']);
    const shape = all.find((c) => c.name === 'Shape');
    expect(shape).toMatchObject({ isInterface: true, parent: null, interfaces: ['Comparable', 'Named'] });
    expect(shape?.methods.map((m) => [m.name, m.isAbstract === true, m.isStatic])).toEqual([
      ['area', true, false],
      ['label', false, false],
      ['unit', false, true],
    ]);
    expect(all.find((c) => c.name === 'Base')).toMatchObject({ isAbstract: true, interfaces: ['Shape'] });
    expect(all.find((c) => c.name === 'Base')?.methods.find((m) => m.name === 'kind')?.isAbstract).toBe(true);
    expect(all.find((c) => c.name === 'Circle')).toMatchObject({ parent: 'Base', isAbstract: false });
    // An enum constant with a body is a subclass of the enum; one without is not a class.
    expect(all.find((c) => c.name === 'Op.ADD')).toMatchObject({ parent: 'Op' });
    expect(all.find((c) => c.name === 'Op')?.fields).toEqual([]);
    // A record's components are its fields, and its implicit constructor stores each one.
    const point = all.find((c) => c.name === 'Point');
    expect(point?.fields.map((f) => [f.name, f.declaredType])).toEqual([
      ['x', 'int'],
      ['s', 'Shape'],
    ]);
    expect(point?.methods.find((m) => m.kind === 'constructor')?.stores?.map((s) => s.field)).toEqual(['x', 's']);
  });

  it('fields: declared type, newOf, private, static fields left out', () => {
    const src = `class Engine {}
class Car {
  private final Engine engine = new Engine();
  protected java.util.List<Engine> spares;
  Engine backup;
  static int count = 0;
  Car() { backup = new Engine(); }
}`;
    const car = cls(src, 'Car');
    expect(car.fields).toEqual([
      { name: 'engine', line: 3, isPrivate: true, newOf: 'Engine', declaredType: 'Engine' },
      { name: 'spares', line: 4, isPrivate: false, newOf: null, declaredType: 'java.util.List<Engine>' },
      { name: 'backup', line: 5, isPrivate: false, newOf: 'Engine', declaredType: 'Engine' },
    ]);
    const { diagram } = fromCode(classes(src));
    expect(diagram.edges.filter((e) => e.kind === 'has').map((e) => `${e.from}.${e.field ?? ''}→${e.to}@${String(e.line)}`)).toEqual(['Car.engine→Engine@3', 'Car.backup→Engine@5']);
  });

  it('class-level creates include initializers, lambdas, anonymous bodies and X::new, not nested classes', () => {
    const src = `class A {} class B {} class C {} class D {}
class Maker {
  A a = new A();
  java.util.function.Supplier<B> b = B::new;
  Runnable r = new Runnable() { public void run() { new C(); } };
  static class Inner { D d = new D(); }
}`;
    expect(cls(src, 'Maker').creates).toEqual(['A', 'B', 'Runnable', 'C']);
    expect(cls(src, 'Inner').creates).toEqual(['D']);
  });

  it('staticSelf: an instance of the class in its own static field, eager or lazy; enum constants are not', () => {
    expect(cls(`class Config { private static final Config INSTANCE = new Config(); }`, 'Config').staticSelf).toEqual({ field: 'INSTANCE', line: 1 });
    const lazy = `class Config {
  private static Config instance;
  static synchronized Config get() {
    if (instance == null) instance = new Config();
    return instance;
  }
}`;
    expect(cls(lazy, 'Config').staticSelf).toEqual({ field: 'instance', line: 4 });
    expect(cls(`class Config { static Config get() { return new Config(); } }`, 'Config').staticSelf).toBeNull();
    expect(cls(`class Money { final long v; Money(long v) { this.v = v; } Money zero() { Money m = new Money(0); return m; } }`, 'Money').staticSelf).toBeNull();
    expect(cls(`enum Level { LOW, HIGH }`, 'Level').staticSelf).toBeNull();
  });

  it('skips the hidden harness files by file name only, and maps every class to its file', () => {
    const r = read({
      'Main.java': 'public class Main { public static void main(String[] a) {} }',
      'Op.java': 'public class Op { String op; }',
      'Simulation.java': 'class Simulation { static void run(Op o) {} }',
      'Shop.java': 'class Shop {} class Json {}',
    });
    expect(r.classes.map((c) => c.name)).toEqual(['Simulation', 'Shop', 'Json']);
    expect(r.ok && r.fileOf).toEqual({ Simulation: 'Simulation.java', Shop: 'Shop.java', Json: 'Shop.java' });
  });
});

describe('method facts, each with a positive and a negative program', () => {
  it('params, isPrivate, isStatic, throwsOnly, isAbstract', () => {
    const src = `abstract class S {
  private static int helper(int a, String... rest) { return a; }
  void refuse() { throw new UnsupportedOperationException(); }
  void works() { if (true) throw new IllegalStateException(); }
  abstract void step(final int n);
}`;
    expect(method(src, 'S', 'helper')).toMatchObject({ params: ['a', 'rest'], isPrivate: true, isStatic: true, throwsOnly: false });
    expect(method(src, 'S', 'refuse').throwsOnly).toBe(true);
    expect(method(src, 'S', 'works').throwsOnly).toBe(false);
    expect(method(src, 'S', 'step')).toMatchObject({ isAbstract: true, params: ['n'] });
    expect(method(src, 'S', 'works').isAbstract).toBeUndefined();
  });

  it('fieldsUsed: this.f and bare f count; a parameter or local of the same name does not', () => {
    const src = `class P {
  int a; int b; int c; static int s;
  int f(int b) { int c = 1; return a + this.b + b + c + s; }
  int g() { return c; }
}`;
    expect(method(src, 'P', 'f').fieldsUsed).toEqual(['a', 'b']);
    expect(method(src, 'P', 'g').fieldsUsed).toEqual(['c']);
  });

  it('calls via field (bare, this., alias), self (bare, this.), guarded when inside if/ternary/&&/loop/after an early return', () => {
    const src = `class Pay { int go() { return 1; } int check() { return 0; } }
class H {
  Pay p;
  int f(boolean x) {
    p.go();
    this.p.check();
    Pay alias = p;
    alias.go();
    helper();
    this.helper();
    if (x) p.go();
    int y = x ? p.go() : 0;
    boolean z = x && p.check() > 0;
    for (int i = 0; i < 2; i++) p.go();
    if (!x) return 0;
    return p.go();
  }
  void helper() {}
}`;
    const calls = method(src, 'H', 'f').calls?.map((c) => `${c.via}:${c.field}.${c.method}@${String(c.line)}${c.guarded ? '?' : ''}`);
    expect(calls).toEqual(['field:p.go@5', 'field:p.check@6', 'field:p.go@8', 'self:.helper@9', 'self:.helper@10', 'field:p.go@11?', 'field:p.go@12?', 'field:p.check@13?', 'field:p.go@14?', 'field:p.go@16?']);
    // A local that is reassigned is not an alias of the field.
    const re = `class Pay { int go() { return 1; } } class H { Pay p; void f(Pay q) { Pay a = p; a = q; a.go(); } }`;
    // It is still a call on a variable declared Pay: reported as 'typed', never as the field.
    expect(method(re, 'H', 'f').calls?.filter((c) => c.via !== 'typed')).toEqual([]);
    expect(method(re, 'H', 'f').calls).toEqual([expect.objectContaining({ via: 'typed', field: 'a', method: 'go', declaredType: 'Pay' })]);
  });

  it("calls via each: for-each over a field, its values(), a copy, forEach and streams; stops when the walk can end early", () => {
    const src = `import java.util.*;
class L { void on(String e) {} boolean can(String e) { return true; } }
class Bus {
  List<L> subs = new ArrayList<>();
  Map<String, L> byName = new HashMap<>();
  void all(String e) { for (L s : subs) s.on(e); }
  void vals(String e) { for (L s : byName.values()) s.on(e); }
  void copy(String e) { for (L s : new ArrayList<>(subs)) s.on(e); }
  void each(String e) { subs.forEach(s -> s.on(e)); }
  void mapEach(String e) { byName.forEach((k, s) -> s.on(e)); }
  L first(String e) { for (L s : subs) if (s.can(e)) return s; return null; }
  Optional<L> found(String e) { return subs.stream().filter(s -> s.can(e)).findFirst(); }
  boolean any(String e) { return subs.stream().anyMatch(s -> s.can(e)); }
  void local(String e) { List<L> mine = new ArrayList<>(); for (L s : mine) s.on(e); }
}`;
    const each = (m: string) => method(src, 'Bus', m).calls?.filter((c) => c.via === 'each').map((c) => `${c.field}.${c.method}${c.stops === true ? ' stops' : ''}`);
    expect(each('all')).toEqual(['subs.on']);
    expect(each('vals')).toEqual(['byName.on']);
    expect(each('copy')).toEqual(['subs.on']);
    expect(each('each')).toEqual(['subs.on']);
    expect(each('mapEach')).toEqual(['byName.on']);
    expect(each('first')).toEqual(['subs.can stops']);
    expect(each('found')).toEqual(['subs.can stops']);
    expect(each('any')).toEqual(['subs.can stops']);
    expect(each('local')).toEqual([]);
  });

  it("calling a functional-interface item is calling the item itself: method '()'", () => {
    const src = `import java.util.*; import java.util.function.*;
class Bus { List<Consumer<String>> subs = new ArrayList<>(); List<Runnable> jobs; void emit(String e) { for (Consumer<String> s : subs) s.accept(e); jobs.forEach(j -> j.run()); } }`;
    expect(method(src, 'Bus', 'emit').calls?.filter((c) => c.via === 'each').map((c) => `${c.field}${c.method}`)).toEqual(['subs()', 'jobs()']);
  });

  it('calls via lookup (map.get(k).m(), array[k].m(), a local holding a lookup) and via member (x.f.m())', () => {
    const src = `import java.util.*;
class C { void send() {} }
class Reg {
  Map<String, C> channels = new HashMap<>();
  C[] slots;
  void f(String k, Reg other) {
    channels.get(k).send();
    slots[0].send();
    C c = channels.get(k);
    if (c != null) c.send();
    other.channels.clear();
    System.out.println(k);
  }
}`;
    expect(method(src, 'Reg', 'f').calls?.map((c) => `${c.via}:${c.field}.${c.method}${c.guarded ? '?' : ''}`)).toEqual(['lookup:channels.send', 'field:channels.get', 'lookup:slots.send', 'field:channels.get', 'lookup:channels.send?', 'member:channels.clear']);
  });

  it('creates, returned only when the new object is what the method gives back', () => {
    const src = `class A {} class B {}
class F {
  Object direct(boolean k) { return k ? new A() : new B(); }
  Object viaSwitch(String k) { return switch (k) { case "a" -> new A(); default -> new B(); }; }
  Object oldSwitch(String k) { switch (k) { case "a": return new A(); default: return new B(); } }
  Object local() { A a = new A(); return a; }
  java.util.function.Supplier<A> lambda() { return () -> new A(); }
}`;
    const made = (m: string) => method(src, 'F', m).creates?.map((c) => `${c.name}${c.returned ? '!' : ''}`);
    expect(made('direct')).toEqual(['A!', 'B!']);
    expect(made('viaSwitch')).toEqual(['A!', 'B!']);
    expect(made('oldSwitch')).toEqual(['A!', 'B!']);
    expect(made('local')).toEqual(['A']);
    expect(made('lambda')).toEqual(['A!']);
  });

  it('stores (this.f = p and f = p, also through a setter the constructor calls), writes and paramWrites', () => {
    const src = `class M { int state; }
class S {
  int fee; int other; int seen;
  S(int fee, int x) { this.fee = fee; other = x; seen = 0; }
  void move(M m) { m.state = 2; seen += 1; }
  void local(int fee) { int other = fee; }
}
class T { int t; T(int v) { setT(v); } void setT(int x) { t = x; } }`;
    expect(method(src, 'S', 'constructor').stores).toEqual([
      { field: 'fee', param: 'fee', line: 4 },
      { field: 'other', param: 'x', line: 4 },
    ]);
    expect(method(src, 'S', 'constructor').writes).toEqual(['fee', 'other', 'seen']);
    expect(method(src, 'S', 'move')).toMatchObject({ writes: ['seen'], paramWrites: [{ param: 'm', field: 'state', line: 5 }], stores: [] });
    expect(method(src, 'S', 'local')).toMatchObject({ writes: [], stores: [] });
    expect(method(src, 'T', 'constructor').stores).toEqual([{ field: 't', param: 'v', line: 8 }]);
  });

  it('collects: a parameter added to a held collection (onThis), or to another object\'s collection', () => {
    const src = `import java.util.*;
class L {}
class Topic { List<L> subs = new ArrayList<>(); }
class Bus {
  List<L> subs = new ArrayList<>();
  Map<String, L> named = new HashMap<>();
  void on(L l) { subs.add(l); }
  void name(String k, L l) { named.put(k, l); }
  void into(Topic t, L l) { t.subs.add(l); }
  void notParam() { L x = new L(); subs.add(x); }
}`;
    expect(method(src, 'Bus', 'on').collects).toEqual([{ field: 'subs', param: 'l', line: 7, onThis: true }]);
    expect(method(src, 'Bus', 'name').collects?.map((c) => c.param)).toEqual(['k', 'l']);
    expect(method(src, 'Bus', 'into').collects).toEqual([{ field: 'subs', param: 'l', line: 9, onThis: false }]);
    expect(method(src, 'Bus', 'notParam').collects).toEqual([]);
  });

  it('builds: a held collection filled with new objects of the learner\'s classes', () => {
    const src = `import java.util.*;
class A {} class B {}
class Reg {
  List<Object> list = List.of(new A(), new B());
  Map<String, Object> map = new HashMap<>();
  Object[] arr = { new A() };
  Object one = new A();
  Reg() { map.put("a", new A()); map.put("b", new B()); }
}`;
    expect(method(src, 'Reg', 'constructor').builds).toEqual([
      { field: 'list', classes: ['A', 'B'], line: 4 },
      { field: 'arr', classes: ['A'], line: 6 },
      { field: 'map', classes: ['A', 'B'], line: 8 },
    ]);
  });

  it('follows: a loop that walks a chain x = x.next, in a for update or a while body', () => {
    const src = `class Node { Node next; int v;
  int sum() { int s = 0; for (Node n = this; n != null; n = n.next) s += n.v; return s; }
  int len() { Node n = this; int k = 0; while (n != null) { n = n.next; k++; } return k; }
  Node skip() { Node n = this; n = n.next; return n; }
}`;
    expect(method(src, 'Node', 'sum').follows).toEqual([{ field: 'next', line: 2 }]);
    expect(method(src, 'Node', 'len').follows).toEqual([{ field: 'next', line: 3 }]);
    expect(method(src, 'Node', 'skip').follows).toEqual([]);
  });

  it('typeChecks: instanceof, getClass(), a type field compared with a literal, switch on a type field or on a class', () => {
    const src = `class Shape { String type; Kind kind; String getType() { return type; } }
enum Kind { CIRCLE, SQUARE }
class Area {
  String type;
  int a(Object s) { return s instanceof Shape ? 1 : 0; }
  int b(Shape s, Object o) { return s.getClass() == o.getClass() ? 1 : 0; }
  int c(Shape s) { return s.type.equals("circle") ? 1 : 0; }
  int d(Shape s) { return "sq".equals(s.getType()) ? 1 : 0; }
  int e(Shape s) { return s.kind == Kind.CIRCLE ? 1 : 0; }
  int f(Shape s) { switch (s.type) { case "c": return 1; default: return 0; } }
  int g(Object o) { return switch (o) { case Shape s -> 1; default -> 0; }; }
  int h() { return type == "x" ? 1 : 0; }
  int none(Shape s, String type) { return s.getType().length() + type.length(); }
}`;
    const tc = (m: string) => method(src, 'Area', m).typeChecks?.map((t) => t.text);
    expect(tc('a')).toEqual(['instanceof Shape']);
    expect(tc('b')).toEqual(['getClass() comparison']);
    expect(tc('c')).toEqual(['type field compared with a literal']);
    expect(tc('d')).toEqual(['type field compared with a literal']);
    expect(tc('e')).toEqual(['type field compared with a literal']);
    expect(tc('f')).toEqual(['switch on a type field']);
    expect(tc('g')).toEqual(['switch on the class of an object']);
    expect(tc('h')).toEqual(['type field compared with a literal']);
    expect(tc('none')).toEqual([]);
  });

  it('field initializers run in the constructor; an implicit one is listed only when they do work', () => {
    const src = `import java.util.*;
class A {}
class WithCtor { A a = new A(); int n; WithCtor(int n) { this.n = n; } WithCtor() { this(0); } }
class NoCtor { A a = new A(); }
class Plain { List<A> list = new ArrayList<>(); }`;
    const ctors = cls(src, 'WithCtor').methods.filter((m) => m.kind === 'constructor');
    expect(ctors.map((m) => m.creates?.map((c) => c.name))).toEqual([['A'], []]);
    expect(cls(src, 'NoCtor').methods).toMatchObject([{ name: 'constructor', kind: 'constructor', line: 4 }]);
    expect(cls(src, 'Plain').methods).toEqual([]);
  });

  it('creator tables: a map of X::new or () -> new X(), or an enum of them', () => {
    const src = `import java.util.*; import java.util.function.*;
class Piece {} class King extends Piece {} class Pawn extends Piece {}
class Makers {
  static final Map<String, Supplier<Piece>> MAKERS = Map.of("k", King::new, "p", () -> new Pawn());
  final Map<String, Supplier<Piece>> byPut = new HashMap<>();
  Makers() { byPut.put("k", King::new); byPut.put("p", Pawn::new); }
  final Map<String, Supplier<Piece>> one = Map.of("k", King::new);
}
enum Kind { KING(King::new), PAWN(Pawn::new); final Supplier<Piece> make; Kind(Supplier<Piece> m) { make = m; } }`;
    expect(read(src).creatorMaps).toEqual([
      { name: 'Makers.MAKERS', line: 4, makes: ['King', 'Pawn'] },
      { name: 'Makers.byPut', line: 6, makes: ['King', 'Pawn'] },
      { name: 'Kind', line: 9, makes: ['King', 'Pawn'] },
    ]);
  });
});

describe('pattern checks on small Java programs (positive and negative)', () => {
  const cases: ReadonlyArray<[Parameters<typeof checkPattern>[0], string, string]> = [
    [
      'strategy',
      `interface PayMethod { int pay(int a); }
       class Card implements PayMethod { public int pay(int a) { return a; } }
       class Cash implements PayMethod { public int pay(int a) { return a + 1; } }
       class Shop { private final PayMethod method; Shop(PayMethod p) { this.method = p; } int checkout(int a) { return method.pay(a); } }`,
      `class Shop { int checkout(String kind, int a) { if (kind.equals("card")) return a; return a + 1; } }`,
    ],
    [
      'state',
      `interface MState { String press(Machine m); }
       class Idle implements MState { public String press(Machine m) { m.state = new Busy(); return "start"; } }
       class Busy implements MState { public String press(Machine m) { m.state = new Idle(); return "stop"; } }
       class Machine { MState state = new Idle(); String press() { return state.press(this); } }`,
      `interface PayMethod { int pay(int a); }
       class Card implements PayMethod { public int pay(int a) { return a; } }
       class Cash implements PayMethod { public int pay(int a) { return a + 1; } }
       class Shop { private final PayMethod method; Shop(PayMethod p) { this.method = p; } int checkout(int a) { return method.pay(a); } }`,
    ],
    [
      'observer',
      `import java.util.*; import java.util.function.*;
       class Bus { private final List<Consumer<String>> subs = new ArrayList<>(); void on(Consumer<String> fn) { subs.add(fn); } void emit(String e) { for (Consumer<String> s : subs) s.accept(e); } }`,
      `import java.util.function.*;
       class Bus { private Consumer<String> last = null; void on(Consumer<String> fn) { last = fn; } void emit(String e) { last.accept(e); } }`,
    ],
    [
      'chain',
      `interface Handler { String handle(int r); }
       class A implements Handler { private final Handler next; A(Handler n) { this.next = n; } public String handle(int r) { if (r < 10) return "A"; return next.handle(r); } }
       class B implements Handler { public String handle(int r) { return "B"; } }`,
      `interface Handler { String handle(int r); }
       class A implements Handler { private final Handler next; A(Handler n) { this.next = n; } public String handle(int r) { return next.handle(r); } }
       class B implements Handler { public String handle(int r) { return "B"; } }`,
    ],
    [
      'decorator',
      `interface Drink { int cost(); }
       class Plain implements Drink { public int cost() { return 2; } }
       class Milk implements Drink { private final Drink inner; Milk(Drink inner) { this.inner = inner; } public int cost() { return inner.cost() + 1; } }`,
      `class Plain { int cost() { return 2; } }
       class Milk { private final Plain inner = new Plain(); int price() { return inner.cost() + 1; } }`,
    ],
    [
      'factory',
      `class Vehicle {} class Car extends Vehicle {} class Bike extends Vehicle {}
       class Maker { Vehicle make(String k) { if (k.equals("car")) return new Car(); return new Bike(); } }`,
      `class Vehicle {} class Car extends Vehicle {} class Bike extends Vehicle {}
       class Maker { int make() { Car c = new Car(); Bike b = new Bike(); return 2; } }`,
    ],
    [
      'singleton',
      `class Config { private static Config instance; private Config() {} static Config get() { if (instance == null) instance = new Config(); return instance; } }`,
      `class Config { static Config get() { return new Config(); } }`,
    ],
    [
      'template',
      `abstract class Game { String play() { setup(); return turn(); } void setup() {} abstract String turn(); }
       class Chess extends Game { String turn() { return "c"; } }
       class Go extends Game { String turn() { return "g"; } }`,
      `class Game { int play() { return 1; } }
       class Chess extends Game { String turn() { return "c"; } }
       class Go extends Game { String turn() { return "g"; } }`,
    ],
  ];
  for (const [id, yes, no] of cases) {
    it(`${id}: present in the positive program, absent in the negative one`, () => {
      expect(checkPattern(id, classes(yes)).status).toBe('present');
      expect(checkPattern(id, classes(no)).status).toBe('absent');
    });
  }

  it('factory: a creator table and a keyed registry are factories too', () => {
    const table = `import java.util.*; import java.util.function.*;
class Piece {} class King extends Piece {} class Pawn extends Piece {}
class Board { static final Map<String, Supplier<Piece>> MAKERS = Map.of("k", King::new, "p", Pawn::new); }`;
    const r = read(table);
    expect(checkPattern('factory', r.classes, { creatorMaps: r.creatorMaps }).status).toBe('present');
    const registry = `import java.util.*;
interface Channel { String send(String t); }
class Email implements Channel { public String send(String t) { return "e"; } }
class Sms implements Channel { public String send(String t) { return "s"; } }
class Registry { private final Map<String, Channel> channels = new HashMap<>(); Registry() { channels.put("e", new Email()); channels.put("s", new Sms()); } Channel get(String k) { return channels.get(k); } }`;
    expect(checkPattern('factory', classes(registry)).status).toBe('present');
    const oneKind = registry.replace('new Sms()', 'new Email()');
    expect(checkPattern('factory', classes(oneKind)).status).toBe('absent');
  });

  it('polymorphism: the static facts are read, but the check needs calls seen in a run, which Java does not capture', () => {
    const yes = `abstract class Shape { abstract double area(); }
class Circle extends Shape { double area() { return 3; } }
class Square extends Shape { double area() { return 4; } }
class Report { double total(java.util.List<Shape> shapes) { double t = 0; for (Shape s : shapes) t += s.area(); return t; } }`;
    const no = `class Circle { double area() { return 3; } } class Square { double side() { return 4; } }`;
    const c = classes(yes);
    expect(c.filter((k) => k.parent === 'Shape').map((k) => k.name)).toEqual(['Circle', 'Square']);
    // Without run calls the check has nothing to go on, for either program.
    expect(checkPattern('polymorphism', c).status).toBe('absent');
    expect(checkPattern('polymorphism', classes(no)).status).toBe('absent');
    // With the calls a run would have seen, the same classes show it.
    const calls = [
      { from: 'Report', to: 'Circle', method: 'area', count: 1 },
      { from: 'Report', to: 'Square', method: 'area', count: 1 },
    ];
    expect(checkPattern('polymorphism', c, { calls }).status).toBe('present');
    expect(checkPattern('polymorphism', classes(no), { calls }).status).toBe('absent');
  });
});

describe('structuralReview on Java: each finding appears for the code that shows it, and not otherwise', () => {
  const principles = (src: string, thresholds = {}) => structuralReview(classes(src), { thresholds }).findings.map((f) => `${f.principle}:${f.className}`);

  it('type checks → open/closed, with the lines', () => {
    const bad = `class Shape { String type; int r; int a; }
class Area {
  int of(Shape s) {
    if (s.type.equals("circle")) return 3 * s.r * s.r;
    if (s.type == "square") return s.a * s.a;
    return 0;
  }
}`;
    const good = `abstract class Shape { abstract int area(); } class Circle extends Shape { int area() { return 3; } } class Square extends Shape { int area() { return 4; } } class Area { int of(Shape s) { return s.area(); } }`;
    expect(structuralReview(classes(bad)).findings.find((f) => f.principle === 'open-closed')?.observed).toMatch(/2 times.*line 4.*line 5/);
    expect(principles(good)).not.toContain('open-closed:Area');
  });

  it('creating a collaborator that has alternatives → dependency inversion; handing it in does not', () => {
    // Fee is abstract: holding a concrete class is a finding of its own (review()), not the one tested here.
    const made = `abstract class Fee { int cost() { return 1; } } class Hourly extends Fee {} class Flat extends Fee {}
class Office { private final Fee fee; Office() { this.fee = new Hourly(); } int bill() { return fee.cost(); } }`;
    const handed = `abstract class Fee { int cost() { return 1; } } class Hourly extends Fee {} class Flat extends Fee {}
class Office { private final Fee fee; Office(Fee fee) { this.fee = fee; } int bill() { return fee.cost(); } }`;
    expect(principles(made)).toContain('dependency-inversion:Office');
    expect(principles(handed)).not.toContain('dependency-inversion:Office');
  });

  it('size and coupling use the stated thresholds, which can be changed', () => {
    const methods = Array.from({ length: 4 }, (_, i) => `public int m${String(i)}() { return ${String(i)}; }`).join(' ');
    const src = `class Big { ${methods} private int hidden() { return 0; } }`;
    expect(principles(src)).not.toContain('size:Big');
    expect(principles(src, { methods: 3 })).toContain('size:Big');
    expect(DEFAULT_THRESHOLDS.methods).toBe(12);
    const hub = `class A {} class B {} class C {} class Hub { A a = new A(); B b = new B(); C c = new C(); }`;
    expect(principles(hub)).not.toContain('coupling:Hub');
    expect(principles(hub, { fanOut: 2 })).toContain('coupling:Hub');
  });

  it('a throw-only override is reported as unsupported (Liskov), from review()', () => {
    const src = `class Bird { String fly() { return "up"; } } class Penguin extends Bird { String fly() { throw new UnsupportedOperationException("cannot fly"); } }`;
    expect(principles(src)).toContain('liskov:Penguin');
    expect(principles(`class Bird { String fly() { return "up"; } } class Eagle extends Bird { String fly() { return "high"; } }`)).not.toContain('liskov:Eagle');
  });

  it('every finding states what was counted and ends with a question', () => {
    const src = `class Shape { String type; String kind; } class Area { int of(Shape s) { if (s.type.equals("a")) return 1; if (s.kind == "b") return 2; return 0; } }`;
    const r = structuralReview(classes(src));
    expect(r.findings.length).toBeGreaterThan(0);
    for (const f of r.findings) {
      expect(f.observed.length).toBeGreaterThan(20);
      expect(f.consider.trim().endsWith('?')).toBe(true);
    }
  });

  it('methods are grouped by the fields they use (Java reports fieldsUsed)', () => {
    const src = `class Two { int a; int b; int getA() { return a; } void setA(int v) { a = v; } int getB() { return b; } }`;
    const node = fromCode(classes(src)).diagram.nodes[0];
    expect(new Set(node?.methods.map((m) => m.concern))).toEqual(new Set(['fields a', 'fields b']));
  });
});

describe('polymorphism from declared types (no run needed)', () => {
  const read = (src: string) => {
    const r = readJava([{ name: 'A.java', content: src }]);
    if (!r.ok) throw new Error(r.message);
    return r.classes;
  };
  const base = `abstract class Shape { abstract int area(); } class Sq extends Shape { int area() { return 4; } } class Ci extends Shape { int area() { return 3; } }`;
  it('a call on a parameter declared as the base, with no type check, is polymorphism', () => {
    const r = checkPattern('polymorphism', read(`${base} class Calc { int of(Shape s) { return s.area(); } }`));
    expect(r.status).toBe('present');
    expect(r.evidence[0]?.text).toMatch(/Calc calls area\(\) on s .*declared as Shape/);
  });
  it('the same call after an instanceof check is not', () => {
    expect(checkPattern('polymorphism', read(`${base} class Calc { int of(Shape s) { if (s instanceof Sq) return 4; return s.area(); } }`)).status).toBe('absent');
  });
  it('a call on a variable declared as one subclass is not', () => {
    expect(checkPattern('polymorphism', read(`${base} class Calc { int of(Sq s) { return s.area(); } }`)).status).toBe('absent');
  });
});
