import { describe, expect, it } from 'vitest';
import { runTests } from './harness.js';
import { run } from './interpreter.js';

/**
 * The Ody interpreter's own tests. Node only, no browser, no DOM — `Q-G9`'s "engines
 * independently testable without the UI", and the reason every figure the Programming
 * curriculum prints can be re-measured rather than trusted.
 */

const out = (src: string, stdin: ReadonlyArray<string> = []) => run(src, { stdin }).output;
const one = (src: string) => out(src).join('\n');

describe('values, expressions and printing', () => {
  it('prints numbers, text, booleans and None the way Ody writes them', () => {
    expect(out('print(1)\nprint(1.5)\nprint("hi")\nprint(True)\nprint(None)')).toEqual([
      '1',
      '1.5',
      'hi',
      'True',
      'None',
    ]);
  });

  it('evaluates arithmetic with the usual precedence', () => {
    expect(one('print(2 + 3 * 4)')).toBe('14');
    expect(one('print((2 + 3) * 4)')).toBe('20');
    expect(one('print(7 // 2)')).toBe('3');
    expect(one('print(7 % 3)')).toBe('1');
    expect(one('print(-5 % 3)')).toBe('1');
  });

  it('compares and combines booleans, short-circuiting', () => {
    expect(one('print(1 < 2 and 2 < 3)')).toBe('True');
    expect(one('print(False and missing)')).toBe('False');
    expect(one('print(True or missing)')).toBe('True');
    expect(one('print(not 0)')).toBe('True');
  });

  it('joins text and repeats it, but refuses to add text to a number', () => {
    expect(one('print("ab" + "cd")')).toBe('abcd');
    expect(one('print("ab" * 3)')).toBe('ababab');
    const r = run('print("n: " + 5)');
    expect(r.fault?.message).toContain('Cannot add');
    expect(r.fault?.remedy).toContain('str(');
  });
});

describe('control flow', () => {
  it('runs if / elif / else', () => {
    const src = 'x = 5\nif x > 10:\n    print("big")\nelif x > 3:\n    print("medium")\nelse:\n    print("small")';
    expect(one(src)).toBe('medium');
  });

  it('runs while loops with break and continue', () => {
    expect(out('i = 0\nwhile i < 5:\n    i = i + 1\n    if i == 3:\n        continue\n    print(i)')).toEqual(
      ['1', '2', '4', '5'],
    );
  });

  it('loops over a range, a list, text and a dictionary', () => {
    expect(out('for i in range(3):\n    print(i)')).toEqual(['0', '1', '2']);
    expect(out('for x in [10, 20]:\n    print(x)')).toEqual(['10', '20']);
    expect(out('for c in "ab":\n    print(c)')).toEqual(['a', 'b']);
    expect(out('for k in {"a": 1}:\n    print(k)')).toEqual(['a']);
  });

  it('supports range with a start, a stop and a negative step', () => {
    expect(one('print(range(2, 5))')).toBe('[2, 3, 4]');
    expect(one('print(range(3, 0, -1))')).toBe('[3, 2, 1]');
  });
});

describe('functions', () => {
  it('defines, calls and returns', () => {
    expect(one('def double(n):\n    return n * 2\nprint(double(21))')).toBe('42');
  });

  it('returns None when a function falls off the end', () => {
    expect(one('def f():\n    pass\nprint(f())')).toBe('None');
  });

  it('recurses, and stops recursion that never ends', () => {
    expect(one('def fact(n):\n    if n <= 1:\n        return 1\n    return n * fact(n - 1)\nprint(fact(5))')).toBe(
      '120',
    );
    const r = run('def f(n):\n    return f(n + 1)\nf(0)');
    expect(r.fault?.message).toContain('called itself too many times');
    expect(r.fault?.remedy).toContain('base case');
  });

  it('closes over the scope it was defined in', () => {
    expect(one('factor = 3\ndef scale(n):\n    return n * factor\nprint(scale(5))')).toBe('15');
  });

  it('names the function and the argument count when a call is wrong', () => {
    const r = run('def add(a, b):\n    return a + b\nprint(add(1))');
    expect(r.fault?.message).toContain('add takes 2 argument(s) but was given 1');
    expect(r.fault?.remedy).toContain('add(a, b)');
  });
});

describe('collections', () => {
  it('indexes, slices from the end, and reports a position that does not exist', () => {
    expect(one('items = [1, 2, 3]\nprint(items[0])')).toBe('1');
    expect(one('items = [1, 2, 3]\nprint(items[-1])')).toBe('3');
    const r = run('items = [1]\nprint(items[5])');
    expect(r.fault?.message).toContain('Position 5 is outside this list, which holds 1 item(s)');
  });

  it('appends, pops, inserts and removes', () => {
    expect(one('a = []\na.append(1)\na.append(2)\na.pop()\nprint(a)')).toBe('[1]');
    expect(one('a = [1, 3]\na.insert(1, 2)\nprint(a)')).toBe('[1, 2, 3]');
    expect(one('a = [1, 2]\na.remove(1)\nprint(a)')).toBe('[2]');
  });

  it('works with dictionaries', () => {
    expect(one('d = {"a": 1}\nprint(d["a"])')).toBe('1');
    expect(one('d = {"a": 1}\nd["b"] = 2\nprint(len(d))')).toBe('2');
    expect(one('d = {}\nprint(d.get("x", 0))')).toBe('0');
    const r = run('d = {}\nprint(d["x"])');
    expect(r.fault?.message).toContain('no key');
  });

  it('provides the built-ins the curriculum uses', () => {
    expect(one('print(len("abc"))')).toBe('3');
    expect(one('print(sum([1, 2, 3]))')).toBe('6');
    expect(one('print(min([3, 1]))')).toBe('1');
    expect(one('print(max(3, 1))')).toBe('3');
    expect(one('print(sorted([3, 1, 2]))')).toBe('[1, 2, 3]');
    expect(one('print(abs(-4))')).toBe('4');
    expect(one('print(int("42") + 1)')).toBe('43');
    expect(one('print(type(1))')).toBe('number');
  });

  it('works with text methods', () => {
    expect(one('print("Hi".upper())')).toBe('HI');
    expect(one('print("  x ".strip())')).toBe('x');
    expect(one('print("a,b".split(","))')).toBe('["a", "b"]');
    expect(one('print("-".join(["a", "b"]))')).toBe('a-b');
    expect(one('print("abc".replace("b", "X"))')).toBe('aXc');
  });
});

describe('objects and classes', () => {
  it('constructs, stores fields and calls methods', () => {
    const src = [
      'class Counter:',
      '    def __init__(self, start):',
      '        self.n = start',
      '    def bump(self):',
      '        self.n = self.n + 1',
      '    def value(self):',
      '        return self.n',
      'c = Counter(5)',
      'c.bump()',
      'print(c.value())',
    ].join('\n');
    expect(one(src)).toBe('6');
  });

  it('inherits methods from a parent class', () => {
    const src = [
      'class Animal:',
      '    def speak(self):',
      '        return "..."',
      'class Dog(Animal):',
      '    def name(self):',
      '        return "dog"',
      'd = Dog()',
      'print(d.speak())',
      'print(d.name())',
    ].join('\n');
    expect(out(src)).toEqual(['...', 'dog']);
  });

  it('names the class when an attribute does not exist', () => {
    const r = run('class A:\n    def f(self):\n        return 1\na = A()\nprint(a.missing)');
    expect(r.fault?.message).toContain('A objects have no missing');
    expect(r.fault?.remedy).toContain('__init__');
  });
});

describe('errors, and the debugging they are meant to support', () => {
  it('reports a syntax fault with a position and a remedy, and runs nothing', () => {
    const r = run('print("unclosed)');
    expect(r.syntaxFault).not.toBeNull();
    expect(r.syntaxFault?.message).toContain('missing its closing quote');
    expect(r.output).toEqual([]);
  });

  it('rejects a tab indent by name rather than behaving oddly', () => {
    const r = run('if True:\n\tprint(1)');
    expect(r.syntaxFault?.message).toContain('indented with a tab');
    expect(r.syntaxFault?.remedy).toContain('four spaces');
  });

  it('reports division by zero at the line it happened, with the stack', () => {
    const r = run('def f(a):\n    return a / 0\nprint(f(1))');
    expect(r.fault?.message).toBe('Division by zero.');
    expect(r.fault?.line).toBe(2);
    expect(r.fault?.stack.map((s) => s.fn)).toEqual(['<program>', 'f']);
  });

  it('keeps the output produced before a fault, because that is the evidence', () => {
    const r = run('print("before")\nx = 1 / 0');
    expect(r.output).toEqual(['before']);
    expect(r.fault).not.toBeNull();
  });

  it('catches a raised value with try / except', () => {
    expect(one('try:\n    raise "boom"\nexcept e:\n    print("caught " + e)')).toBe('caught boom');
  });

  it('catches a runtime fault with try / except too', () => {
    expect(one('try:\n    x = 1 / 0\nexcept e:\n    print("caught")')).toBe('caught');
  });

  it('reports an uncaught raise rather than failing silently', () => {
    const r = run('raise "bad"');
    expect(r.fault?.message).toContain('raised bad and nothing caught it');
  });
});

describe('termination and safety', () => {
  it('stops an endless loop with a legible message instead of hanging', () => {
    const r = run('while True:\n    pass', { budget: 5_000 });
    expect(r.exhausted).toBe(true);
    expect(r.stepsTaken).toBeGreaterThan(5_000);
    expect(r.fault).toBeNull();
  });

  it('counts the steps it actually took', () => {
    const r = run('for i in range(10):\n    pass');
    // One for the `for` setup, one per iteration binding, one per `pass`.
    expect(r.stepsTaken).toBe(21);
  });

  it('records inspectable steps with the call stack at each one', () => {
    const r = run('def f(n):\n    return n + 1\nx = f(2)');
    const inFn = r.steps.find((s) => s.stack.length === 2);
    expect(inFn).toBeDefined();
    expect(inFn?.stack[1]?.fn).toBe('f');
    expect(inFn?.stack[1]?.vars.map(([k]) => k)).toContain('n');
  });

  it('caps recorded steps so a long program cannot exhaust memory', () => {
    const r = run('for i in range(5000):\n    pass', { maxSteps: 50 });
    expect(r.steps.length).toBe(50);
    expect(r.stepsTaken).toBeGreaterThan(5000);
  });

  it('refuses a range large enough to be a denial of service', () => {
    const r = run('print(len(range(200000)))');
    expect(r.fault?.message).toContain('too large for a lesson');
  });

  it('reads input lines, and says so when there are none left', () => {
    expect(out('name = input()\nprint("hi " + name)', ['Ada'])).toEqual(['hi Ada']);
    // With no input supplied at all, asking for it is a fault rather than an empty string:
    // silently substituting "" is how a lesson appears to work while teaching the wrong thing.
    expect(run('input()').fault?.message).toContain('there is none left');
    const r = run('input()\ninput()', { stdin: ['one'] });
    expect(r.fault?.message).toContain('there is none left');
  });
});

describe('the test harness marks by running, never by matching text', () => {
  const CASES = [
    { name: 'doubles 2', check: { kind: 'call', fn: 'double', args: [2], expect: '4' } },
    { name: 'doubles 7', check: { kind: 'call', fn: 'double', args: [7], expect: '14' } },
  ] as const;

  it('passes two different correct implementations', () => {
    const a = runTests('def double(n):\n    return n * 2', [...CASES]);
    const b = runTests('def double(n):\n    return n + n', [...CASES]);
    expect(a.allPassed).toBe(true);
    expect(b.allPassed).toBe(true);
  });

  it('fails a hard-coded answer on the case it did not anticipate', () => {
    const r = runTests('def double(n):\n    return 4', [...CASES]);
    expect(r.allPassed).toBe(false);
    expect(r.passed).toBe(1);
    expect(r.cases[1]?.actual).toBe('4');
    expect(r.cases[1]?.expected).toBe('14');
  });

  it('reports a fault as a fault, not as a wrong answer', () => {
    const r = runTests('def double(n):\n    return n / 0', [...CASES]);
    expect(r.cases[0]?.fault).toContain('Division by zero');
    expect(r.cases[0]?.passed).toBe(false);
  });

  it('reports an endless loop rather than waiting for it', () => {
    const r = runTests('def double(n):\n    while True:\n        pass', [...CASES]);
    expect(r.cases[0]?.fault).toContain('looping forever');
  });

  it('checks printed output exactly', () => {
    const cases = [{ name: 'prints', check: { kind: 'output', expect: ['1', '2'] } }] as const;
    expect(runTests('print(1)\nprint(2)', [...cases]).allPassed).toBe(true);
    expect(runTests('print(1)', [...cases]).allPassed).toBe(false);
  });

  it('checks a variable, and says plainly when it was never set', () => {
    const cases = [
      { name: 'total', check: { kind: 'variable', name: 'total', expect: '6' } },
    ] as const;
    expect(runTests('total = 1 + 2 + 3', [...cases]).allPassed).toBe(true);
    const missing = runTests('other = 6', [...cases]);
    expect(missing.cases[0]?.fault).toContain('never set a variable called total');
  });

  it('supplies stdin per case', () => {
    const cases = [
      { name: 'ada', stdin: ['Ada'], check: { kind: 'output', expect: ['hi Ada'] } },
      { name: 'bob', stdin: ['Bob'], check: { kind: 'output', expect: ['hi Bob'] } },
    ] as const;
    expect(runTests('print("hi " + input())', [...cases]).allPassed).toBe(true);
  });
});
