import { lessonOrder } from '@odyssey/contracts';
import { run, runTests, type TestCase } from '@odyssey/engine-prog';
import { describe, expect, it } from 'vitest';
import { PROG_CURRICULUM, type ProgExercise } from './prog-curriculum.js';

/**
 * Every claim the Programming curriculum makes, re-checked against the real interpreter.
 *
 * Two things are verified that no reviewer could reliably check by eye:
 *
 *  1. **Every output quoted in prose is what the program actually prints.** A lesson that says
 *     "it prints 20" is run, and 20 is read back out.
 *  2. **Every exercise is solvable, and its cases can actually fail.** For each
 *     `write-program` exercise a reference solution is written here, run against the exercise's
 *     own cases, and required to pass — *and* a deliberately wrong solution is required to
 *     fail. An exercise whose cases pass anything is worse than no exercise.
 */

const ALL = lessonOrder(PROG_CURRICULUM);
const LESSON = new Map(ALL.map(({ lesson }) => [lesson.id, lesson]));

function lesson(id: string) {
  const l = LESSON.get(id);
  if (l === undefined) throw new Error(`no lesson ${id}`);
  return l;
}

const prose = (id: string) =>
  lesson(id)
    .blocks.map((b) => b.body)
    .join('\n');

function exercise(lessonId: string, exerciseId: string): ProgExercise {
  const e = lesson(lessonId).exercises.find((x) => x.id === exerciseId);
  if (e === undefined) throw new Error(`no exercise ${exerciseId}`);
  return e;
}

function casesOf(lessonId: string, exerciseId: string): ReadonlyArray<TestCase> {
  const e = exercise(lessonId, exerciseId);
  if (e.kind !== 'write-program') throw new Error(`${exerciseId} is not a write-program exercise`);
  return e.cases as ReadonlyArray<TestCase>;
}

const predicted = (lessonId: string, exerciseId: string): number => {
  const e = exercise(lessonId, exerciseId);
  if (e.kind !== 'predict') throw new Error(`${exerciseId} is not a predict exercise`);
  return e.expected.value;
};

/** A reference solution must pass every case; a wrong one must fail at least one. */
function bothWays(
  lessonId: string,
  exerciseId: string,
  right: string,
  wrong: string,
): void {
  const list = casesOf(lessonId, exerciseId);
  expect(list.length, `${exerciseId} needs more than one case`).toBeGreaterThan(1);
  const good = runTests(right, list);
  expect(good.allPassed, `${exerciseId}: reference failed — ${JSON.stringify(good.cases)}`).toBe(
    true,
  );
  const bad = runTests(wrong, list);
  expect(bad.allPassed, `${exerciseId}: a wrong answer passed every case`).toBe(false);
}

describe('the curriculum is well formed', () => {
  it('has eight lessons in four units, in order', () => {
    expect(ALL.map(({ lesson: l }) => l.id)).toEqual([
      'prog-01-values',
      'prog-02-conditions',
      'prog-03-loops',
      'prog-04-functions',
      'prog-05-collections',
      'prog-06-objects',
      'prog-07-errors',
      'prog-08-testing',
    ]);
    expect(PROG_CURRICULUM.units).toHaveLength(4);
  });

  it('declares every lesson unreviewed', () => {
    for (const { lesson: l } of ALL) {
      expect(l.provenance.reviewedBy, l.id).toBeNull();
    }
  });

  it('runs every lesson starter without a syntax fault', () => {
    for (const { lesson: l } of ALL) {
      if (l.starter === undefined) continue;
      expect(run(l.starter).syntaxFault, `${l.id} starter`).toBeNull();
    }
  });

  it('gives every write-program exercise more than one case', () => {
    for (const { lesson: l } of ALL) {
      for (const e of l.exercises) {
        if (e.kind !== 'write-program') continue;
        expect((e.cases as ReadonlyArray<TestCase>).length, e.id).toBeGreaterThan(1);
      }
    }
  });
});

describe('prog-01: the outputs quoted in prose are the ones produced', () => {
  it('prints 21 for the starter', () => {
    expect(run(lesson('prog-01-values').starter ?? '').output).toEqual(['21']);
  });

  it('agrees with the predicted 14', () => {
    expect(run('print(2 + 3 * 4)').output).toEqual(['14']);
    expect(predicted('prog-01-values', 'prog-01-x1')).toBe(14);
  });

  it('really does refuse to add text to a number, as the prose claims', () => {
    expect(run('print("total: " + 5)').fault?.message).toContain('Cannot add');
    expect(prose('prog-01-values')).toContain('`"total: " + 5` is an error');
  });

  it('solves the total exercise, and rejects a program that prints a fixed answer', () => {
    bothWays(
      'prog-01-values',
      'prog-01-x3',
      [
        'price = 3',
        'delivery = 4',
        'quantity = int(input())',
        'print(price * quantity + delivery)',
      ].join('\n'),
      ['quantity = int(input())', 'print(25)'].join('\n'),
    );
  });
});

describe('prog-02: FizzBuzz, and the ordering trap the caution describes', () => {
  const RIGHT = [
    'for n in range(1, 16):',
    '    if n % 15 == 0:',
    '        print("FizzBuzz")',
    '    elif n % 3 == 0:',
    '        print("Fizz")',
    '    elif n % 5 == 0:',
    '        print("Buzz")',
    '    else:',
    '        print(n)',
  ].join('\n');

  const WRONG_ORDER = RIGHT.replace('if n % 15 == 0:', 'if n % 3 == 0:')
    .replace('        print("FizzBuzz")', '        print("Fizz")')
    .replace('    elif n % 3 == 0:', '    elif n % 15 == 0:')
    .replace('        print("Fizz")\n    elif n % 5 == 0:', '        print("FizzBuzz")\n    elif n % 5 == 0:');

  it('begins and ends the way the example says', () => {
    const o = run(RIGHT).output;
    expect(o.slice(0, 5)).toEqual(['1', '2', 'Fizz', '4', 'Buzz']);
    expect(o.slice(-3)).toEqual(['13', '14', 'FizzBuzz']);
    expect(prose('prog-02-conditions')).toContain('`1, 2, Fizz, 4, Buzz`');
  });

  it('prints FizzBuzz zero times when the 3 test comes first, as the exercise predicts', () => {
    const count = run(WRONG_ORDER).output.filter((l) => l === 'FizzBuzz').length;
    expect(count).toBe(0);
    expect(predicted('prog-02-conditions', 'prog-02-x1')).toBe(0);
  });

  it('solves the sign exercise, and rejects a program that always says positive', () => {
    bothWays(
      'prog-02-conditions',
      'prog-02-x2',
      [
        'n = int(input())',
        'if n > 0:',
        '    print("positive")',
        'elif n < 0:',
        '    print("negative")',
        'else:',
        '    print("zero")',
      ].join('\n'),
      'n = int(input())\nprint("positive")',
    );
  });
});

describe('prog-03: loops, and the measured step count', () => {
  it('prints 20 and takes 10 steps, as the example says', () => {
    const r = run(lesson('prog-03-loops').starter ?? '');
    expect(r.output).toEqual(['20']);
    expect(r.stepsTaken).toBe(10);
    expect(prose('prog-03-loops')).toContain('**20**');
    expect(prose('prog-03-loops')).toContain('**10 steps**');
  });

  it('takes 21 steps for an empty ten-iteration loop, as the exercise predicts', () => {
    expect(run('for i in range(10):\n    pass').stepsTaken).toBe(21);
    expect(predicted('prog-03-loops', 'prog-03-x1')).toBe(21);
  });

  it('solves the sum exercise, and catches the off-by-one the hint warns about', () => {
    bothWays(
      'prog-03-loops',
      'prog-03-x2',
      'n = int(input())\ntotal = 0\nfor i in range(1, n + 1):\n    total = total + i\nprint(total)',
      'n = int(input())\ntotal = 0\nfor i in range(1, n):\n    total = total + i\nprint(total)',
    );
  });
});

describe('prog-04: functions and recursion', () => {
  it('prints the first six factorials', () => {
    expect(run(lesson('prog-04-functions').starter ?? '').output).toEqual([
      '1',
      '2',
      '6',
      '24',
      '120',
      '720',
    ]);
  });

  it('shows more than one frame on the stack while recursing, as the example claims', () => {
    const r = run(lesson('prog-04-functions').starter ?? '');
    const deepest = Math.max(...r.steps.map((s) => s.stack.length));
    expect(deepest).toBeGreaterThan(2);
  });

  it('stops endless recursion with the message the caution describes', () => {
    const r = run('def f(n):\n    return f(n + 1)\nf(0)');
    expect(r.fault?.message).toContain('called itself too many times');
    expect(prose('prog-04-functions')).toContain('120 nested calls');
  });

  it('solves double, and rejects a hard-coded answer', () => {
    bothWays(
      'prog-04-functions',
      'prog-04-x1',
      'def double(n):\n    return n * 2',
      'def double(n):\n    return 4',
    );
  });

  it('solves count_vowels, and rejects one that returns None when nothing matches', () => {
    bothWays(
      'prog-04-functions',
      'prog-04-x2',
      [
        'def count_vowels(text):',
        '    total = 0',
        '    for c in text:',
        '        if c in "aeiou":',
        '            total = total + 1',
        '    return total',
      ].join('\n'),
      [
        'def count_vowels(text):',
        '    for c in text:',
        '        if c in "aeiou":',
        '            return 1',
      ].join('\n'),
    );
  });
});

describe('prog-05: collections', () => {
  it('counts words the way the example says', () => {
    expect(run(lesson('prog-05-collections').starter ?? '').output).toEqual(['{"a": 2, "b": 1}']);
    expect(prose('prog-05-collections')).toContain('{"a": 2, "b": 1}');
  });

  it('agrees that popping leaves two items', () => {
    expect(run('a = [1, 2, 3]\na.pop()\nprint(len(a))').output).toEqual(['2']);
    expect(predicted('prog-05-collections', 'prog-05-x1')).toBe(2);
  });

  it('names the length when a position is out of range, as the caution claims', () => {
    expect(run('a = [1, 2, 3]\nprint(a[3])').fault?.message).toContain('holds 3 item(s)');
  });

  it('solves largest, and rejects the start-at-zero bug on all-negative input', () => {
    bothWays(
      'prog-05-collections',
      'prog-05-x2',
      [
        'def largest(items):',
        '    best = items[0]',
        '    for x in items:',
        '        if x > best:',
        '            best = x',
        '    return best',
      ].join('\n'),
      [
        'def largest(items):',
        '    best = 0',
        '    for x in items:',
        '        if x > best:',
        '            best = x',
        '    return best',
      ].join('\n'),
    );
  });
});

describe('prog-06: objects', () => {
  it('prints 2 for the starter, and keeps two counters independent', () => {
    expect(run(lesson('prog-06-objects').starter ?? '').output).toEqual(['2']);
    const two = [
      lesson('prog-06-objects').starter ?? '',
      'd = Counter()',
      'd.bump()',
      'print(c.n)',
      'print(d.n)',
    ].join('\n');
    expect(run(two).output).toEqual(['2', '2', '1']);
  });

  it('solves the bank account, and rejects one with no guard', () => {
    bothWays(
      'prog-06-objects',
      'prog-06-x1',
      [
        'class BankAccount:',
        '    def __init__(self, start):',
        '        self.balance = start',
        '    def deposit(self, amount):',
        '        self.balance = self.balance + amount',
        '    def withdraw(self, amount):',
        '        if amount <= self.balance:',
        '            self.balance = self.balance - amount',
      ].join('\n'),
      [
        'class BankAccount:',
        '    def __init__(self, start):',
        '        self.balance = start',
        '    def deposit(self, amount):',
        '        self.balance = self.balance + amount',
        '    def withdraw(self, amount):',
        '        self.balance = self.balance - amount',
      ].join('\n'),
    );
  });
});

describe('prog-07: errors', () => {
  it('prints 2 and then fails at line 2 with the stack the example describes', () => {
    const r = run(lesson('prog-07-errors').starter ?? '');
    expect(r.output).toEqual(['2']);
    expect(r.fault?.message).toBe('Division by zero.');
    expect(r.fault?.line).toBe(2);
    expect(r.fault?.stack.map((s) => s.fn)).toEqual(['<program>', 'average']);
  });

  it('produces no output at all for a syntax fault, as the prose claims', () => {
    const r = run('print("a")\nif True\n    print("b")');
    expect(r.syntaxFault).not.toBeNull();
    expect(r.output).toEqual([]);
    expect(prose('prog-07-errors')).toContain('**nothing ran at all**');
  });

  it('solves the guard exercise, and rejects one that still divides by zero', () => {
    bothWays(
      'prog-07-errors',
      'prog-07-x2',
      [
        'def average(numbers):',
        '    if len(numbers) == 0:',
        '        return 0',
        '    return sum(numbers) / len(numbers)',
      ].join('\n'),
      'def average(numbers):\n    return sum(numbers) / len(numbers)',
    );
  });
});

describe('prog-08: testing', () => {
  it('prints True, False, True, False for the starter', () => {
    expect(run(lesson('prog-08-testing').starter ?? '').output).toEqual([
      'True',
      'False',
      'True',
      'False',
    ]);
  });

  it('solves clamp, and the boundary case is what rejects the < version', () => {
    const list = casesOf('prog-08-testing', 'prog-08-x1');
    const right = [
      'def clamp(value, low, high):',
      '    if value < low:',
      '        return low',
      '    if value > high:',
      '        return high',
      '    return value',
    ].join('\n');
    const offByOne = [
      'def clamp(value, low, high):',
      '    if value < low:',
      '        return low',
      '    if value >= high:',
      '        return high - 1',
      '    return value',
    ].join('\n');
    expect(runTests(right, list).allPassed).toBe(true);
    const bad = runTests(offByOne, list);
    expect(bad.allPassed).toBe(false);
    // And specifically the boundary case, which is the one the lesson says matters.
    expect(bad.cases.find((c) => c.name === 'exactly on the boundary')?.passed).toBe(false);
  });
});
