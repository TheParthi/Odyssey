import { intList } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote, Parsed } from '../../types.js';
import {
  BUILD,
  N,
  READ,
  World,
  arrayRoundTrip,
  buildNotes,
  credit,
  err,
  fmtList,
  fnNote,
  genValues,
  parseNumber,
  parseValues,
  randInt,
  readNotes,
  solveFn,
  traceBuild,
  traceRead,
  VALUES_HINT,
} from './kit.js';

/**
 * Odyssey Sheet linked-list medium problems, part 1 (positions 217–220 and 222): adding two
 * numbers stored digit by digit, grouping odd and even positions, sorting a list of 0s, 1s and 2s,
 * removing the n-th node from the end, and adding one to a number. Every listing builds real nodes
 * from the input array(s), works on them, and returns the final values as an array (see ./kit.ts
 * for the shared convention). Position 221 (reversing a list) lives in ../reverse-list.ts.
 */

const S = String;

interface Vals {
  readonly values: number[];
}
interface ValsN {
  readonly values: number[];
  readonly n: number;
}
interface Two {
  readonly a: number[];
  readonly b: number[];
}
type Out = number[];

// ───────────────────────────── shared helpers for two named lists ─────────────────────────────

/** Builds the list `list` from the array `arr` (4 lines, the last a brace). */
const buildAs = (arr: string, list: string): string => `  let ${list} = null;
  for (let i = ${arr}.length - 1; i >= 0; i--) {
    ${list} = { val: ${arr}[i], next: ${list} };
  }`;

function buildAsNotes(at: number, arr: string, list: string, role: string): LineNote[] {
  return [
    N(at, `Starts ${list}, the list for ${role}, as empty.`, `Nodes are added in front of ${list} one by one, so it must start as null.`, 'null is the usual marker for "no node" at the end of a list.', 'Starting from null avoids a special case for the first node created.', 'Building any linked structure from scratch.'),
    N(at + 1, `Walks the digits of ${arr} from the last one back to the first.`, `Each new node goes in front, so building from the back leaves ${arr}[0] at the head.`, `i counts down from ${arr}.length − 1 to 0, one digit per pass.`, 'Building forwards also works but needs a tail pointer to append at the end.', 'Turning an array into a linked list.'),
    N(at + 2, `Creates a node for ${arr}[i] in front of the nodes built so far.`, `The new node points at the rest of ${list} and becomes its first node.`, 'An object literal { val, next } is the node; the variable then refers to it.', 'A class ListNode would work the same; a plain object is enough here.', 'Pushing onto the front of a list or a stack.'),
  ];
}

/** The steps of `buildAs`; node ids run from `base`, and the new list's first id is returned. */
function traceBuildAs(t: Tracer, w: World, arr: ReadonlyArray<number>, at: number, base: number, list: string): number | null {
  let head: number | null = null;
  t.emit('start', at, `${list} starts as null; ${S(arr.length)} digit(s) will become its nodes.`, w.viz({ [list]: null }), [[list, 'null']]);
  for (let i = arr.length - 1; ; i--) {
    t.emit('check', at + 1, i >= 0 ? `i = ${S(i)}: the next digit to turn into a node is ${S(arr[i])}.` : `i = -1: every digit of ${list} now has its node.`, w.viz({ [list]: head }), [['i', i]]);
    if (i < 0) break;
    w.add(base + i, arr[i] ?? 0, head);
    head = base + i;
    t.emit('create', at + 2, `New ${w.label(head)} points at ${w.label(w.nextOf(head))} and becomes the front of ${list}.`, w.viz({ [list]: head }), [['i', i], [list, w.label(head)]]);
  }
  return head;
}

/** A number written least significant digit first, as the 217 input is: 1–10 digits, no trailing 0. */
function parseReversedDigits(raw: Readonly<Record<string, string>>, field: string): Parsed<number[]> {
  const d = intList(raw[field], field, { min: 1, max: 10, lo: 0, hi: 9 });
  if (!d.ok) return d;
  if (d.input.length > 1 && d.input[d.input.length - 1] === 0)
    return err(field, 'The last digit is the most significant one, so it cannot be 0 unless the whole number is 0.');
  return d;
}

function genReversedDigits(rand: () => number): number[] {
  const n = randInt(rand, 1, rand() < 0.3 ? 3 : 10);
  const d = Array.from({ length: n }, () => (rand() < 0.4 ? 9 : randInt(rand, 0, 9)));
  if (n > 1 && d[n - 1] === 0) d[n - 1] = randInt(rand, 1, 9);
  return d;
}

// ───────────────────────────── 217 Add two numbers ─────────────────────────────

const digitsHint = 'Digits from the head, least significant first (so 0, 4, 7 is the number 740). 1 to 10 digits, each 0 to 9.';

const addTwoBrute: Approach<Two, Out> = {
  key: 'brute',
  name: 'Turn both lists into numbers, add, split the sum back into digits',
  idea: 'Read each list into an ordinary number (digit × 1, × 10, × 100…), add the two numbers, and peel the sum apart with % 10 to build the answer list. Short and correct while the numbers fit in a machine integer, but a 100-digit list overflows every built-in number type, so it is not a real answer to the problem.',
  listing: solveFn(
    'a, b',
    buildAs('a', 'l1'),
    buildAs('b', 'l2'),
    `  let x = 0;
  let place = 1;
  for (let cur = l1; cur !== null; cur = cur.next) {
    x += cur.val * place;
    place *= 10;
  }
  let y = 0;
  place = 1;
  for (let cur = l2; cur !== null; cur = cur.next) {
    y += cur.val * place;
    place *= 10;
  }
  let total = x + y;
  const dummy = { val: 0, next: null };
  let tail = dummy;
  do {
    tail.next = { val: total % 10, next: null };
    tail = tail.next;
    total = Math.floor(total / 10);
  } while (total > 0);
  const head = dummy.next;`,
    READ,
  ),
  syntaxLines: [5, 9, 15, 21, 34, 36],
  notes: [
    fnNote('returns the digits of the sum of two numbers stored as lists', 'a and b, the two digit arrays'),
    ...buildAsNotes(2, 'a', 'l1', 'the first number'),
    ...buildAsNotes(6, 'b', 'l2', 'the second number'),
    N(10, 'Starts x, the value of the first number, at zero.', 'The digits of l1 are folded into one ordinary number before adding.', 'x grows by digit × place for each node visited.', 'Converting to a number is the shortcut; it breaks once the number is too long to fit.', 'Reading a digit sequence into an integer.'),
    N(11, 'Starts the place value at 1 for the units digit.', 'The head holds the units digit, the next node the tens, and so on.', 'place is multiplied by 10 after every digit.', 'Walking from the units upwards matches the order the list is stored in.', 'Positional notation in any base.'),
    N(12, 'Walks l1 from its head (the units digit) to its end.', 'Every digit contributes to the value of the first number.', 'cur follows next pointers until it becomes null.', 'A while loop is the same walk written differently.', 'Any full traversal of a linked list.'),
    N(13, 'Adds this digit times its place value to x.', 'A digit d in the tens place is worth d × 10, and so on up the list.', 'cur.val * place is the digit’s worth; += accumulates it.', 'Reading from the most significant end would use x = x * 10 + d instead.', 'Building a number from its digits.'),
    N(14, 'Moves the place value up to the next power of ten.', 'The next node is one place more significant than this one.', 'place *= 10 turns 1 into 10, 10 into 100, and so on.', 'Computing 10 ** k each time would also work but repeats work.', 'Stepping through positional places.'),
    N(16, 'Starts y, the value of the second number, at zero.', 'The second list is read into a number in exactly the same way.', 'y grows by digit × place for each node of l2.', 'A shared helper function would avoid writing the loop twice.', 'Reading a digit sequence into an integer.'),
    N(17, 'Resets the place value to 1 for the second number.', 'l2 also starts with its units digit at the head.', 'The same place variable is reused, so it must be reset here.', 'A fresh variable would work equally well and avoid the reset.', 'Reusing a counter for a second pass.'),
    N(18, 'Walks l2 from its head to its end.', 'Every digit of the second number must be counted.', 'cur follows next pointers until it becomes null.', 'Same walk as for l1; the lists may have different lengths.', 'Any full traversal of a linked list.'),
    N(19, 'Adds this digit of l2 times its place value to y.', 'Each digit is worth its value times its power of ten.', 'cur.val * place is added to the running total y.', 'This line is where a long list would overflow a fixed-size integer.', 'Building a number from its digits.'),
    N(20, 'Moves the place value up for the next digit of l2.', 'Each later node is ten times as significant.', 'place *= 10 after every node.', 'Same step as in the first loop.', 'Stepping through positional places.'),
    N(22, 'Adds the two numbers with ordinary arithmetic.', 'Once both lists are plain numbers, the machine can add them directly.', 'total holds x + y; it is consumed digit by digit below.', 'Fine for short lists; real 100-digit inputs need digit-by-digit addition instead.', 'Big-number problems in languages without big integers.'),
    N(23, 'Creates a placeholder node in front of the answer list.', 'Appending is then the same for the first digit as for every other one.', 'dummy.val is never read; dummy.next will be the real head.', 'Without it the first digit would need its own special case.', 'Building a list by appending at the tail.'),
    N(24, 'Points tail at the last node of the answer so far.', 'New digits are appended after tail, keeping the answer in order.', 'tail starts at the placeholder and moves to each new node.', 'Walking to the end for every append would cost O(n) each time.', 'Appending in O(1) with a tail pointer.'),
    N(25, 'Starts a loop that runs at least once.', 'A sum of 0 still needs one node holding 0.', 'do … while checks its condition after the body.', 'A plain while (total > 0) would give an empty list for 0 + 0.', 'Loops that must produce at least one result.'),
    N(26, 'Appends a node holding the lowest digit of total.', 'The answer is stored units first, so the lowest digit comes out first.', 'total % 10 is the last decimal digit of total.', 'Converting total to a string and reversing it also works but is less direct.', 'Splitting a number into its digits.'),
    N(27, 'Moves tail onto the node just appended.', 'The next digit must go after this one.', 'tail.next is the new node created on the line above.', 'Keeping tail avoids walking the answer list again.', 'Appending in O(1) with a tail pointer.'),
    N(28, 'Drops the digit just used from total.', 'The next pass should see the next digit as the lowest one.', 'Math.floor(total / 10) removes the last decimal digit.', 'Integer division by 10 is the standard way to shift digits right.', 'Peeling digits off a number.'),
    N(29, 'Repeats while total still has digits left.', 'When total reaches 0 every digit has been written out.', 'The condition is checked after each body, so the body ran at least once.', 'Checking total > 0 rather than a digit count keeps the loop simple.', 'Digit loops on a number.'),
    N(30, 'Takes the first real node of the answer, after the placeholder.', 'The placeholder was only there to make appending uniform.', 'dummy.next is the units digit of the sum.', 'Returning dummy itself would add a fake leading node.', 'Finishing any dummy-node construction.'),
    ...readNotes(31),
  ],
  complexity: { time: 'O(n + m)', space: 'O(n + m)', reason: 'Each list is walked once and the sum has at most max(n, m) + 1 digits; the new answer nodes take that much memory, and the method only works while the numbers fit in a machine integer.' },
  run({ a, b }, t) {
    const w = new World();
    const l1 = traceBuildAs(t, w, a, 2, 0, 'l1');
    w.head = l1;
    const l2 = traceBuildAs(t, w, b, 6, 20, 'l2');
    const sumOf = (start: number | null, at: number, name: string, list: string): number => {
      let v = 0;
      let place = 1;
      t.emit('start', at, `${name} starts at 0; the digits of ${list} will be folded into it.`, w.viz({ l1, l2 }), [[name, 0]]);
      t.emit('start', at + 1, 'place starts at 1, the worth of the units digit at the head.', w.viz({ l1, l2 }), [['place', 1]]);
      for (let cur = start; ; cur = w.nextOf(cur)) {
        t.emit('check', at + 2, cur !== null ? `cur is ${w.label(cur)}, another digit of ${list}.` : `cur is null: ${name} = ${S(v)} is complete.`, w.viz({ cur }), [['cur', w.label(cur)], [name, v]]);
        if (cur === null) break;
        v += w.val(cur) * place;
        t.emit('add', at + 3, `${S(w.val(cur))} × ${S(place)} is added: ${name} is now ${S(v)}.`, w.viz({ cur }), [[name, v]]);
        place *= 10;
        t.emit('place', at + 4, `place becomes ${S(place)} for the next, more significant digit.`, w.viz({ cur }), [['place', place]]);
      }
      return v;
    };
    const x = sumOf(l1, 10, 'x', 'l1');
    let total = 0;
    {
      let y = 0;
      let place = 1;
      t.emit('start', 16, 'y starts at 0; the digits of l2 will be folded into it.', w.viz({ l1, l2 }), [['y', 0]]);
      t.emit('reset', 17, 'place goes back to 1, because l2 also starts with its units digit.', w.viz({ l1, l2 }), [['place', 1]]);
      for (let cur = l2; ; cur = w.nextOf(cur)) {
        t.emit('check', 18, cur !== null ? `cur is ${w.label(cur)}, another digit of l2.` : `cur is null: y = ${S(y)} is complete.`, w.viz({ cur }), [['cur', w.label(cur)], ['y', y]]);
        if (cur === null) break;
        y += w.val(cur) * place;
        t.emit('add', 19, `${S(w.val(cur))} × ${S(place)} is added: y is now ${S(y)}.`, w.viz({ cur }), [['y', y]]);
        place *= 10;
        t.emit('place', 20, `place becomes ${S(place)} for the next, more significant digit.`, w.viz({ cur }), [['place', place]]);
      }
      total = x + y;
      t.emit('sum', 22, `total = ${S(x)} + ${S(y)} = ${S(total)}.`, w.viz({ l1, l2 }), [['total', total]]);
    }
    const dummy = 40;
    w.add(dummy, 0, null);
    t.emit('dummy', 23, 'A placeholder node is made; the answer will hang off its next pointer.', w.viz({ dummy }), [['dummy', w.label(dummy)]]);
    let tail = dummy;
    t.emit('tail', 24, 'tail starts at the placeholder, the end of the (still empty) answer.', w.viz({ dummy, tail }), [['tail', w.label(tail)]]);
    let id = 41;
    t.emit('loop', 25, 'Enter the digit loop; it runs at least once, even for a total of 0.', w.viz({ dummy, tail }), [['total', total]]);
    for (;;) {
      const node = w.add(id, total % 10, null);
      const prevTail = w.get(tail);
      if (prevTail !== undefined) prevTail.next = id;
      t.emit('append', 26, `Append ${S(node.value)}, the lowest digit of ${S(total)}.`, w.viz({ dummy, tail, new: id }), [['digit', node.value]]);
      tail = id;
      id++;
      t.emit('tail', 27, `tail moves to ${w.label(tail)}.`, w.viz({ dummy, tail }), [['tail', w.label(tail)]]);
      total = Math.floor(total / 10);
      t.emit('shift', 28, `Drop that digit: total is now ${S(total)}.`, w.viz({ dummy, tail }), [['total', total]]);
      t.emit('check', 29, total > 0 ? `total is ${S(total)} > 0, so digits remain.` : 'total is 0: every digit of the sum is in the list.', w.viz({ dummy, tail }), [['total', total]]);
      if (total <= 0) break;
    }
    w.head = w.nextOf(dummy);
    t.emit('head', 30, `head is dummy.next, ${w.label(w.head)}, the units digit of the sum.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
    return traceRead(t, w, 31);
  },
};

export const llAddTwoNumbers: AlgorithmDef<Two, Out> = {
  id: 'll-add-two-numbers',
  title: 'Add two numbers stored as linked lists',
  source: credit(93, 'Add two numbers in Linked List', 217, 'add-two-numbers-in-ll'),
  family: 'linked-list',
  catalogueIds: ['t0093'],
  optimalName: 'Add digit by digit with a carry',
  approaches: [addTwoBrute],
  fields: [
    { name: 'a', label: 'First number (digits)', hint: digitsHint },
    { name: 'b', label: 'Second number (digits)', hint: digitsHint },
  ],
  limits: '1–10 digits per list, each 0 to 9, and no 0 in the last (most significant) place unless the number is just 0. (The original allows up to 100 digits; ten keeps every step visible.)',
  parse(raw) {
    const a = parseReversedDigits(raw, 'a');
    if (!a.ok) return a;
    const b = parseReversedDigits(raw, 'b');
    if (!b.ok) return b;
    return { ok: true, input: { a: a.input, b: b.input } };
  },
  run({ a, b }, t) {
    const w = new World();
    let l1 = traceBuildAs(t, w, a, 2, 0, 'l1');
    w.head = l1;
    let l2 = traceBuildAs(t, w, b, 6, 20, 'l2');
    const dummy = 40;
    w.add(dummy, 0, null);
    t.emit('dummy', 10, 'A placeholder node is made; the answer will hang off its next pointer.', w.viz({ l1, l2, dummy }), [['dummy', w.label(dummy)]]);
    let tail = dummy;
    t.emit('tail', 11, 'tail starts at the placeholder, the end of the (still empty) answer.', w.viz({ l1, l2, tail }), [['tail', w.label(tail)]]);
    let carry = 0;
    t.emit('carry', 12, 'carry starts at 0: nothing has been carried yet.', w.viz({ l1, l2, tail }), [['carry', 0]]);
    let id = 41;
    for (;;) {
      const more = l1 !== null || l2 !== null || carry !== 0;
      t.emit(
        'check',
        13,
        more ? `l1 is ${w.label(l1)}, l2 is ${w.label(l2)}, carry is ${S(carry)}: there is still something to add.` : 'Both lists are used up and the carry is 0: the sum is complete.',
        w.viz({ l1, l2, tail }),
        [['l1', w.label(l1)], ['l2', w.label(l2)], ['carry', carry]],
      );
      if (!more) break;
      let sum = carry;
      t.emit('sum', 14, `sum starts with the carry, ${S(carry)}.`, w.viz({ l1, l2, tail }), [['sum', sum]]);
      t.emit('check', 15, l1 !== null ? `l1 still has a digit, ${S(w.val(l1))}.` : 'l1 is used up, so it adds nothing (a missing digit counts as 0).', w.viz({ l1, l2, tail }), [['l1', w.label(l1)]]);
      if (l1 !== null) {
        sum += w.val(l1);
        t.emit('add', 16, `Add ${S(w.val(l1))} from l1: sum is ${S(sum)}.`, w.viz({ l1, l2, tail }), [['sum', sum]]);
        l1 = w.nextOf(l1);
        t.emit('advance', 17, `l1 moves on to ${w.label(l1)}.`, w.viz({ l1, l2, tail }), [['l1', w.label(l1)]]);
      }
      t.emit('check', 19, l2 !== null ? `l2 still has a digit, ${S(w.val(l2))}.` : 'l2 is used up, so it adds nothing (a missing digit counts as 0).', w.viz({ l1, l2, tail }), [['l2', w.label(l2)]]);
      if (l2 !== null) {
        sum += w.val(l2);
        t.emit('add', 20, `Add ${S(w.val(l2))} from l2: sum is ${S(sum)}.`, w.viz({ l1, l2, tail }), [['sum', sum]]);
        l2 = w.nextOf(l2);
        t.emit('advance', 21, `l2 moves on to ${w.label(l2)}.`, w.viz({ l1, l2, tail }), [['l2', w.label(l2)]]);
      }
      carry = Math.floor(sum / 10);
      t.emit('carry', 23, `carry = floor(${S(sum)} / 10) = ${S(carry)} goes to the next place.`, w.viz({ l1, l2, tail }), [['carry', carry]]);
      w.add(id, sum % 10, null);
      const prevTail = w.get(tail);
      if (prevTail !== undefined) prevTail.next = id;
      t.emit('append', 24, `Append ${S(sum % 10)}, the digit that stays in this place.`, w.viz({ l1, l2, tail, new: id }), [['digit', sum % 10]]);
      tail = id;
      id++;
      t.emit('tail', 25, `tail moves to ${w.label(tail)}.`, w.viz({ l1, l2, tail }), [['tail', w.label(tail)]]);
    }
    w.head = w.nextOf(dummy);
    t.emit('head', 27, `head is dummy.next, ${w.label(w.head)}, the units digit of the sum.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
    return traceRead(t, w, 28);
  },
  oracle({ a, b }) {
    const out: number[] = [];
    let carry = 0;
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const s = (a[i] ?? 0) + (b[i] ?? 0) + carry;
      out.push(s % 10);
      carry = s >= 10 ? 1 : 0;
    }
    if (carry > 0) out.push(carry);
    return out;
  },
  format: fmtList,
  listing: solveFn(
    'a, b',
    buildAs('a', 'l1'),
    buildAs('b', 'l2'),
    `  const dummy = { val: 0, next: null };
  let tail = dummy;
  let carry = 0;
  while (l1 !== null || l2 !== null || carry !== 0) {
    let sum = carry;
    if (l1 !== null) {
      sum += l1.val;
      l1 = l1.next;
    }
    if (l2 !== null) {
      sum += l2.val;
      l2 = l2.next;
    }
    carry = Math.floor(sum / 10);
    tail.next = { val: sum % 10, next: null };
    tail = tail.next;
  }
  const head = dummy.next;`,
    READ,
  ),
  syntaxLines: [5, 9, 18, 22, 26, 31, 33],
  notes: [
    fnNote('returns the digits of the sum of two numbers stored as lists', 'a and b, the two digit arrays'),
    ...buildAsNotes(2, 'a', 'l1', 'the first number'),
    ...buildAsNotes(6, 'b', 'l2', 'the second number'),
    N(10, 'Creates a placeholder node in front of the answer list.', 'Appending is then the same for the first digit as for every other one.', 'dummy.val is never read; dummy.next will be the real head.', 'Without it the first digit would need its own special case.', 'Building a list by appending at the tail.'),
    N(11, 'Points tail at the last node of the answer so far.', 'New digits are appended after tail, keeping the answer in order.', 'tail starts at the placeholder and moves to each new node.', 'Walking to the end for every append would cost O(n) each time.', 'Appending in O(1) with a tail pointer.'),
    N(12, 'Starts the carry at zero.', 'Nothing has been carried before the units digits are added.', 'carry is always 0 or 1, because two digits plus a carry is at most 19.', 'Keeping it in a variable is exactly what column addition on paper does.', 'Any digit-by-digit arithmetic.'),
    N(13, 'Keeps adding while either list has digits or a carry is waiting.', 'The longer list continues alone, and a final carry adds one more digit.', 'The loop ends only when l1 and l2 are null and carry is 0.', 'Folding the carry into the condition avoids a separate step after the loop.', 'Merging two sequences of different lengths.'),
    N(14, 'Starts this place’s sum with the carry from the previous place.', 'A carry from the lower place belongs to this one.', 'sum is a fresh variable for each place.', 'Adding the carry first keeps the two list checks symmetric.', 'Column addition.'),
    N(15, 'Checks whether the first number still has a digit here.', 'The shorter number simply has no digit in the higher places.', 'A missing digit is treated as 0 by skipping the addition.', 'Padding the shorter list with zero nodes would also work but changes the input.', 'Walking two lists of unequal length together.'),
    N(16, 'Adds the first number’s digit for this place.', 'Digits at the same position share the same place value.', 'l1.val is between 0 and 9.', 'Adding digit by digit never overflows, whatever the length.', 'Column addition.'),
    N(17, 'Moves l1 on to its next, more significant digit.', 'The next pass handles the next place.', 'l1 becomes null after its last digit.', 'Moving the input pointer itself is fine because the input lists are not reused.', 'Advancing a pointer through a list.'),
    N(19, 'Checks whether the second number still has a digit here.', 'Either list may run out first.', 'The same test as for l1, on l2.', 'Writing both checks the same way keeps the code symmetric.', 'Walking two lists of unequal length together.'),
    N(20, 'Adds the second number’s digit for this place.', 'Both digits of this place must be in the sum.', 'l2.val is between 0 and 9.', 'Same reasoning as for l1.', 'Column addition.'),
    N(21, 'Moves l2 on to its next, more significant digit.', 'The next pass handles the next place.', 'l2 becomes null after its last digit.', 'Same step as for l1.', 'Advancing a pointer through a list.'),
    N(23, 'Works out the carry for the next place.', 'A place can hold only one digit; tens move up one place.', 'Math.floor(sum / 10) is 1 when sum is 10 or more, else 0.', 'A comparison sum >= 10 gives the same result here.', 'Column addition.'),
    N(24, 'Appends the digit that stays in this place.', 'The answer is stored units first, the same order as the input.', 'sum % 10 is the last digit of sum.', 'Building the answer in place inside l1 is possible but harder to follow.', 'Building a result list while walking inputs.'),
    N(25, 'Moves tail onto the node just appended.', 'The next digit must go after this one.', 'tail.next is the new node created on the line above.', 'Keeping tail avoids walking the answer list again.', 'Appending in O(1) with a tail pointer.'),
    N(27, 'Takes the first real node of the answer, after the placeholder.', 'The placeholder was only there to make appending uniform.', 'dummy.next is the units digit of the sum.', 'Returning dummy itself would add a fake leading node.', 'Finishing any dummy-node construction.'),
    ...readNotes(28),
  ],
  complexity: { time: 'O(max(n, m))', space: 'O(1) extra (the answer itself has max(n, m) + 1 nodes at most)', reason: 'One pass handles one place per step and stops after the longer list plus a possible final carry; besides the answer only the pointers, sum and carry are kept.' },
  teaching: {
    statement: 'Two non-negative whole numbers are stored as linked lists, one digit per node, with the units digit at the head and each later node one place more significant. Return their sum stored the same way.',
    inputFormat: 'Two digit lists, least significant digit first: 1 to 10 digits each, every digit 0 to 9, and no 0 in the last place unless the number is just 0.',
    outputFormat: 'The digits of the sum, units digit first.',
    intuition: 'The lists are already in the order you add on paper: units first. Walk both together, add the two digits and the carry, keep the last digit of that sum, and carry the rest to the next place.',
    bruteForce: 'Read each list into an ordinary number, add them, and split the sum back into digits. It works for short lists but overflows as soon as the numbers have more digits than a machine integer can hold.',
    optimal: 'Column addition: one pass over both lists with a carry, appending sum % 10 to a new list behind a placeholder node, and continuing while either list or the carry remains. O(max(n, m)) time, O(1) extra memory.',
    edgeCases: ['Lists of different lengths: the shorter one counts as 0 in the higher places.', 'A final carry, as in 5 + 5 = 10, adds one extra node holding 1.', 'Both numbers 0: the answer is the single digit 0.'],
    mistakes: ['Stopping when one list ends and dropping the rest of the longer list.', 'Forgetting the last carry, so 5 + 5 comes out as 0 instead of 10.', 'Converting to a number first, which overflows for long lists.'],
    hints: ['In which order would you add two numbers on paper? Which order are the lists in?', 'What should happen when one list runs out before the other?', 'After both lists end, can anything still be left over?'],
    interview: 'Mention the dummy node, the loop condition that includes the carry, and why converting to integers is not acceptable for 100-digit inputs. Ask what to do if the digits were stored most significant first (reverse, or use stacks).',
  },
  examples: [
    { name: 'Carry through the middle', raw: { a: '6, 4, 3', b: '8, 1, 2' }, why: '346 + 218 = 564: the units give 14, so a carry moves into the tens.' },
    { name: 'Different lengths', raw: { a: '9, 9, 9, 9', b: '2' }, why: '9999 + 2 = 10001: the carry runs through the longer list and adds one extra digit.' },
    { name: 'Both zero', raw: { a: '0', b: '0' }, why: 'The smallest case: one node each, and the answer is the single digit 0.' },
    { name: 'Final carry only', raw: { a: '5', b: '5' }, why: '5 + 5 = 10: the lists end together, but the carry still adds a node.' },
  ],
  generate(rand) {
    return { a: genReversedDigits(rand).join(', '), b: genReversedDigits(rand).join(', ') };
  },
};

// ───────────────────────────── 218 Odd positions, then even positions ─────────────────────────────

const valuesField0 = { name: 'values', label: 'List values', hint: `${VALUES_HINT} Leave empty for an empty list.` };
const LIMITS0 = '0–10 nodes, each value 0 to 100. (The original allows up to 100,000 nodes with values up to 10,000; ten keeps every step visible.)';

const oddEvenBrute = arrayRoundTrip<Vals>({
  name: 'Copy to an array, split by position, rebuild',
  idea: 'Copy the values into an array, put the values at positions 1, 3, 5… into one array and those at 2, 4, 6… into another, join them and build a new list. Correct and O(n) time, but it uses O(n) extra memory and new nodes for what is only a relinking job.',
  params: 'values',
  does: 'returns the list with its odd-position nodes first, then its even-position nodes',
  edit: `  const odd = [];
  const even = [];
  for (let i = 0; i < arr.length; i++) {
    if (i % 2 === 0) {
      odd.push(arr[i]);
    } else {
      even.push(arr[i]);
    }
  }
  arr.splice(0, arr.length, ...odd, ...even);`,
  editSyntax: [5, 7, 8],
  editNotes: [
    N(10, 'Starts the array for the values at odd positions (1st, 3rd, 5th…).', 'Those values must come first in the answer, in their original order.', 'An empty array that grows with push.', 'Two separate arrays keep each group in order without any sorting.', 'Splitting a sequence into two groups that keep their order.'),
    N(11, 'Starts the array for the values at even positions (2nd, 4th…).', 'Those values follow the odd group in the answer.', 'An empty array that grows with push.', 'A second pass over arr for the even ones would work too.', 'Splitting a sequence into two groups that keep their order.'),
    N(12, 'Visits every array index from 0 upwards.', 'Each value must land in exactly one of the two groups.', 'i runs from 0 to arr.length − 1.', 'Stepping by 2 twice (once from 0, once from 1) is an equivalent choice.', 'Walking an array by index.'),
    N(13, 'Checks whether index i is a 1st, 3rd, 5th… position.', 'Positions count from 1 but array indices from 0, so position 1 is index 0.', 'i % 2 === 0 holds for indices 0, 2, 4…, the odd positions.', 'Mixing up the two countings is the classic bug here.', 'Converting between 0-based indices and 1-based positions.'),
    N(14, 'Puts this value into the odd-position group.', 'It belongs to the first half of the answer.', 'push keeps the group in its original order.', 'Nothing simpler appends one value.', 'Collecting a group in order.'),
    N(16, 'Puts this value into the even-position group.', 'It belongs to the second half of the answer.', 'push keeps the group in its original order.', 'Nothing simpler appends one value.', 'Collecting a group in order.'),
    N(19, 'Replaces the contents of arr with the odd group followed by the even group.', 'The rebuild below reads arr, so arr must hold the final order.', 'splice(0, arr.length, …) removes everything and inserts the two groups.', 'arr is a const, so its contents are replaced instead of the variable.', 'Overwriting an array in place.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying, splitting and rebuilding each take one pass over n values, and the arrays plus the new nodes take O(n) memory.' },
  traceEdit(_input, t, w, arr) {
    const odd: number[] = [];
    const even: number[] = [];
    t.emit('array', 10, 'odd starts empty; it will hold positions 1, 3, 5…', w.viz({ head: w.head }), [['odd', []]]);
    t.emit('array', 11, 'even starts empty; it will hold positions 2, 4, 6…', w.viz({ head: w.head }), [['even', []]]);
    for (let i = 0; ; i++) {
      t.emit('check', 12, i < arr.length ? `i = ${S(i)}: value ${S(arr[i])} is at position ${S(i + 1)}.` : `i = ${S(i)}: every value has been placed in a group.`, w.viz({ head: w.head }), [['i', i]]);
      if (i >= arr.length) break;
      const isOdd = i % 2 === 0;
      t.emit('check', 13, isOdd ? `Index ${S(i)} is even, so position ${S(i + 1)} is odd.` : `Index ${S(i)} is odd, so position ${S(i + 1)} is even.`, w.viz({ head: w.head }), [['i', i]]);
      if (isOdd) {
        odd.push(arr[i] ?? 0);
        t.emit('push', 14, `odd is now [${odd.join(', ')}].`, w.viz({ head: w.head }), [['odd', [...odd]]]);
      } else {
        even.push(arr[i] ?? 0);
        t.emit('push', 16, `even is now [${even.join(', ')}].`, w.viz({ head: w.head }), [['even', [...even]]]);
      }
    }
    arr.splice(0, arr.length, ...odd, ...even);
    t.emit('join', 19, `arr becomes the odd group then the even group: [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
    return arr;
  },
});

export const llOddEven: AlgorithmDef<Vals, Out> = {
  id: 'll-odd-even',
  title: 'Group odd-position nodes before even-position nodes',
  source: credit(110, 'Segregate odd and even nodes in Linked List', 218, 'segregate-odd-and-even-nodes-in-ll'),
  family: 'linked-list',
  catalogueIds: ['t0110'],
  optimalName: 'Two chains relinked in one pass',
  approaches: [oddEvenBrute],
  fields: [valuesField0],
  limits: LIMITS0,
  parse(raw) {
    const values = parseValues(raw, 0);
    return values.ok ? { ok: true, input: { values: values.input } } : values;
  },
  run({ values }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    const head = w.head;
    const enough = head !== null && w.nextOf(head) !== null;
    t.emit('check', 6, enough ? 'The list has at least two nodes, so there is something to regroup.' : 'Fewer than two nodes: the list is already grouped, nothing to relink.', w.viz({ head }), [['head', w.label(head)]]);
    if (enough) {
      let odd: number | null = head;
      t.emit('start', 7, `odd starts at the head, ${w.label(odd)} (position 1).`, w.viz({ odd }), [['odd', w.label(odd)]]);
      const evenHead = w.nextOf(head);
      t.emit('start', 8, `evenHead remembers ${w.label(evenHead)} (position 2), where the even chain will start.`, w.viz({ odd, evenHead }), [['evenHead', w.label(evenHead)]]);
      let even: number | null = evenHead;
      t.emit('start', 9, `even starts at ${w.label(even)}.`, w.viz({ odd, even, evenHead }), [['even', w.label(even)]]);
      for (;;) {
        const go = even !== null && w.nextOf(even) !== null;
        t.emit('check', 10, go ? `even.next is ${w.label(w.nextOf(even))}, another odd-position node to link.` : even === null ? 'even is null: no nodes are left.' : `even.next is null: ${w.label(even)} is the last node.`, w.viz({ odd, even, evenHead }), [['odd', w.label(odd)], ['even', w.label(even)]]);
        if (!go) break;
        const o = w.get(odd);
        if (o !== undefined) o.next = w.nextOf(even);
        t.emit('link', 11, `${w.label(odd)}.next skips the even node and points to ${w.label(w.nextOf(odd))}.`, w.viz({ odd, even, evenHead }), [['odd.next', w.label(w.nextOf(odd))]]);
        odd = w.nextOf(odd);
        t.emit('advance', 12, `odd moves to ${w.label(odd)}.`, w.viz({ odd, even, evenHead }), [['odd', w.label(odd)]]);
        const e = w.get(even);
        if (e !== undefined) e.next = w.nextOf(odd);
        t.emit('link', 13, `${w.label(even)}.next skips the odd node and points to ${w.label(w.nextOf(even))}.`, w.viz({ odd, even, evenHead }), [['even.next', w.label(w.nextOf(even))]]);
        even = w.nextOf(even);
        t.emit('advance', 14, `even moves to ${w.label(even)}.`, w.viz({ odd, even, evenHead }), [['even', w.label(even)]]);
      }
      const o = w.get(odd);
      if (o !== undefined) o.next = evenHead;
      t.emit('join', 16, `The odd chain ends at ${w.label(odd)}; it now points to evenHead, ${w.label(evenHead)}.`, w.viz({ odd, evenHead }), [['odd.next', w.label(evenHead)]]);
    }
    return traceRead(t, w, 18);
  },
  oracle: ({ values }) => [...values.filter((_, i) => i % 2 === 0), ...values.filter((_, i) => i % 2 === 1)],
  format: fmtList,
  listing: solveFn(
    'values',
    BUILD,
    `  if (head !== null && head.next !== null) {
    let odd = head;
    const evenHead = head.next;
    let even = evenHead;
    while (even !== null && even.next !== null) {
      odd.next = even.next;
      odd = odd.next;
      even.next = odd.next;
      even = even.next;
    }
    odd.next = evenHead;
  }`,
    READ,
  ),
  syntaxLines: [5, 15, 17, 21, 23],
  notes: [
    fnNote('returns the list with its odd-position nodes first, then its even-position nodes'),
    ...buildNotes(2),
    N(6, 'Only regroups when the list has at least two nodes.', 'An empty or one-node list is already in the required order.', 'head.next is read only after head is known not to be null.', 'Checking up front keeps the pointer code below free of null cases.', 'Guarding linked-list code against tiny inputs.'),
    N(7, 'Starts odd at the head, the node at position 1.', 'odd always stands on the last node of the odd chain built so far.', 'The head is position 1, which is odd, so it stays first.', 'Positions count from 1 here, so the head belongs to the odd group.', 'Splitting one list into two chains.'),
    N(8, 'Remembers the first even-position node.', 'At the end the odd chain must be joined to the start of the even chain.', 'evenHead never moves; it is the second node of the original list.', 'Without saving it, the start of the even chain would be lost after relinking.', 'Keeping a handle on a chain you will reattach later.'),
    N(9, 'Starts even at the first even-position node.', 'even always stands on the last node of the even chain built so far.', 'even and evenHead are the same node at the start.', 'A separate moving pointer keeps evenHead fixed.', 'Splitting one list into two chains.'),
    N(10, 'Keeps going while there is an odd-position node after even.', 'Each pass moves one odd node and one even node into their chains.', 'even !== null handles even lengths; even.next !== null handles odd lengths.', 'Testing even (not odd) is enough, because even is always the further pointer.', 'Two pointers moving in step through a list.'),
    N(11, 'Links odd to the next odd-position node, skipping the even one.', 'Odd positions must be chained together without the even ones between them.', 'even.next is the node two positions after odd.', 'Relinking instead of copying values keeps memory at O(1).', 'Removing every other node from a chain.'),
    N(12, 'Moves odd onto the node it now links to.', 'That node is the new end of the odd chain.', 'odd.next was just set on the line above.', 'Advancing after linking keeps odd on the chain’s last node.', 'Advancing a chain tail.'),
    N(13, 'Links even to the next even-position node, skipping the odd one.', 'Even positions must be chained together the same way.', 'odd.next is the node right after the new odd, which is the next even one (or null).', 'Using odd.next works because odd was moved first.', 'Removing every other node from a chain.'),
    N(14, 'Moves even onto the node it now links to.', 'That node is the new end of the even chain.', 'even becomes null when the list ends after an odd position.', 'Same step as for odd, on the other chain.', 'Advancing a chain tail.'),
    N(16, 'Joins the end of the odd chain to the start of the even chain.', 'The answer is every odd-position node, then every even-position node.', 'odd is the last odd node; evenHead is the first even node.', 'The even chain already ends in null, so nothing else needs changing.', 'Concatenating two chains of a list.'),
    ...readNotes(18),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'Each pass moves two nodes into their chains, so the loop runs about n / 2 times; only four pointers are kept and no node is created.' },
  teaching: {
    statement: 'Given a singly linked list, reorder it so that every node at an odd position (the head is position 1, then 3, 5…) comes first, followed by every node at an even position. Inside each group the nodes keep their original order. Positions decide the group, not the values.',
    inputFormat: 'The node values from head to tail: 0 to 10 of them, each 0 to 100.',
    outputFormat: 'The values in the new order: odd positions first, then even positions.',
    intuition: 'Unzip the list into two chains, one for positions 1, 3, 5… and one for 2, 4, 6…, by letting each node skip its neighbour. Then hang the even chain after the last odd node.',
    bruteForce: 'Copy the values into an array, gather the odd-position values and the even-position values into two arrays, join them and rebuild the list: O(n) time and O(n) extra memory.',
    optimal: 'Keep odd and even pointers plus evenHead. Repeatedly link odd past even and even past the new odd, then attach evenHead after the last odd node. O(n) time, O(1) extra memory, no new nodes.',
    edgeCases: ['An empty list or a single node: nothing changes.', 'Two nodes: the loop never runs and the order stays the same.', 'An odd number of nodes: the even chain ends with null after the last pass.'],
    mistakes: ['Grouping by the values being odd or even instead of by position.', 'Forgetting to save evenHead, so the even chain cannot be reattached.', 'A loop condition that reads even.next when even is already null.'],
    hints: ['If every node skipped the node right after it, which nodes would still be linked together?', 'Which node will you need at the very end, and how will you still have it?', 'When should the loop stop for lists of odd and of even length?'],
    interview: 'Clarify first: positions or values? Then show the two-chain unzip with a small odd-length and even-length example, and state O(n) time and O(1) extra space.',
  },
  examples: [
    { name: 'Five nodes', raw: { values: '12, 40, 7, 33, 5' }, why: 'Odd length: 12, 7, 5 come first, then 40, 33; the loop stops when even.next is null.' },
    { name: 'Six nodes', raw: { values: '2, 4, 6, 8, 10, 12' }, why: 'Even length: the loop stops when even becomes null. All values are even, yet positions decide.' },
    { name: 'Empty list', raw: { values: '' }, why: 'There is nothing to regroup; the answer is empty.' },
    { name: 'Two nodes', raw: { values: '9, 1' }, why: 'The loop never runs; the list is already grouped.' },
  ],
  generate(rand) {
    return { values: genValues(rand, 0).join(', ') };
  },
};

// ───────────────────────────── 219 Sort a list of 0s, 1s and 2s ─────────────────────────────

const LIMITS012 = '0–10 nodes, each value 0, 1 or 2. (The original allows up to 100,000 nodes; ten keeps every step visible.)';

const sort012Brute: Approach<Vals, Out> = {
  key: 'brute',
  name: 'Count the 0s, 1s and 2s, then overwrite the values',
  idea: 'Walk the list once to count how many 0s, 1s and 2s there are, then walk it again writing that many 0s, then 1s, then 2s into the nodes. Two passes and O(1) memory, but it changes the values stored in the nodes instead of the links, which the problem does not allow when nodes carry more than a number.',
  listing: solveFn(
    'values',
    BUILD,
    `  const count = [0, 0, 0];
  for (let cur = head; cur !== null; cur = cur.next) {
    count[cur.val]++;
  }
  let v = 0;
  for (let cur = head; cur !== null; cur = cur.next) {
    while (count[v] === 0) {
      v++;
    }
    cur.val = v;
    count[v]--;
  }`,
    READ,
  ),
  syntaxLines: [5, 9, 14, 17, 21, 23],
  notes: [
    fnNote('returns the list sorted into 0s, then 1s, then 2s'),
    ...buildNotes(2),
    N(6, 'Starts one counter for each of the values 0, 1 and 2.', 'Knowing how many of each there are is enough to write the sorted list.', 'count[k] is the number of nodes holding k.', 'Three named variables would work; an array indexed by the value is shorter.', 'Counting sort on a tiny range of keys.'),
    N(7, 'Walks the whole list once to count the values.', 'Every node must be counted before anything is overwritten.', 'cur follows next pointers until it becomes null.', 'A while loop is the same walk written differently.', 'Any full traversal of a linked list.'),
    N(8, 'Adds one to the counter for this node’s value.', 'The value itself is a valid index 0, 1 or 2 into count.', 'count[cur.val]++ increments the right counter.', 'Using the value as an index avoids an if/else chain.', 'Counting occurrences of small keys.'),
    N(10, 'Starts v, the value being written, at 0.', 'All 0s must be written before any 1, and all 1s before any 2.', 'v only ever moves upwards, from 0 to 2.', 'One variable that rises is simpler than three separate write loops.', 'Writing the output of a counting sort.'),
    N(11, 'Walks the list again, visiting each node to overwrite.', 'Each node in order receives the next value of the sorted sequence.', 'cur starts again at head and follows next pointers.', 'A second pass is unavoidable once counting is separate from writing.', 'Two-pass algorithms over a list.'),
    N(12, 'Skips past values whose counter has run out.', 'Once all the 0s are written, the next node must get a 1, and so on.', 'While count[v] is 0, v moves up to the next value.', 'A while (not an if) also skips a value that never appeared at all.', 'Moving to the next non-empty bucket.'),
    N(13, 'Moves on to the next value.', 'The current value has no copies left to write.', 'v++ goes from 0 to 1 or from 1 to 2.', 'v never passes 2, because the counts add up to the list length.', 'Advancing through buckets in order.'),
    N(15, 'Writes value v into the current node.', 'This position of the sorted list holds v.', 'Only the value changes; the links stay as they were.', 'Overwriting values is the shortcut that the link-changing version avoids.', 'Rewriting a list in place.'),
    N(16, 'Uses up one copy of v.', 'Exactly count[v] nodes must receive the value v.', 'count[v]-- lowers the counter by one.', 'Counting down tells the loop above when to move on.', 'Consuming items from a bucket.'),
    ...readNotes(18),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'Two walks over the n nodes with constant work per node; only three counters and the value v are kept.' },
  run({ values }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    const count = [0, 0, 0];
    t.emit('count', 6, 'count = [0, 0, 0]: no 0s, 1s or 2s counted yet.', w.viz({ head: w.head }), [['count', [...count]]]);
    for (let cur = w.head; ; cur = w.nextOf(cur)) {
      t.emit('check', 7, cur !== null ? `cur is ${w.label(cur)}, a value to count.` : `cur is null: count is [${count.join(', ')}].`, w.viz({ cur }), [['cur', w.label(cur)]]);
      if (cur === null) break;
      const k = w.val(cur);
      count[k] = (count[k] ?? 0) + 1;
      t.emit('count', 8, `One more ${S(k)}: count is now [${count.join(', ')}].`, w.viz({ cur }), [['count', [...count]]]);
    }
    let v = 0;
    t.emit('start', 10, 'v starts at 0: the 0s are written first.', w.viz({ head: w.head }), [['v', 0]]);
    for (let cur = w.head; ; cur = w.nextOf(cur)) {
      t.emit('check', 11, cur !== null ? `cur is ${w.label(cur)}, the next node to overwrite.` : 'cur is null: every node holds its sorted value.', w.viz({ cur }), [['cur', w.label(cur)]]);
      if (cur === null) break;
      for (;;) {
        const empty = count[v] === 0;
        t.emit('check', 12, empty ? `count[${S(v)}] is 0: no ${S(v)}s are left to write.` : `count[${S(v)}] is ${S(count[v])}: there is still a ${S(v)} to write.`, w.viz({ cur }), [['v', v], ['count', [...count]]]);
        if (!empty) break;
        v++;
        t.emit('next', 13, `Move on to the value ${S(v)}.`, w.viz({ cur }), [['v', v]]);
      }
      const node = w.get(cur);
      if (node !== undefined) node.value = v;
      t.emit('write', 15, `Write ${S(v)} into this node.`, w.viz({ cur }), [['cur', w.label(cur)]]);
      count[v] = (count[v] ?? 0) - 1;
      t.emit('use', 16, `One ${S(v)} used: count is now [${count.join(', ')}].`, w.viz({ cur }), [['count', [...count]]]);
    }
    return traceRead(t, w, 18);
  },
};

export const llSort012: AlgorithmDef<Vals, Out> = {
  id: 'll-sort-012',
  title: 'Sort a linked list of 0s, 1s and 2s',
  source: credit(778, "Sort a Linked List of 0's 1's and 2's", 219, "sort-a-ll-of-0's-1's-and-2's"),
  family: 'linked-list',
  catalogueIds: ['t0778'],
  optimalName: 'Three chains behind placeholder nodes',
  approaches: [sort012Brute],
  fields: [{ name: 'values', label: 'List values', hint: 'Node values from head to tail, each 0, 1 or 2, commas between. Up to 10. Leave empty for an empty list.' }],
  limits: LIMITS012,
  parse(raw) {
    const values = intList(raw['values'], 'values', { min: 0, max: 10, lo: 0, hi: 2 });
    return values.ok ? { ok: true, input: { values: values.input } } : values;
  },
  run({ values }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    const zero = 20;
    const one = 21;
    const two = 22;
    w.add(zero, -1, null);
    t.emit('dummy', 6, 'A placeholder (value −1) starts the chain of 0s.', w.viz({ head: w.head, zero }), [['zero', w.label(zero)]]);
    w.add(one, -1, null);
    t.emit('dummy', 7, 'A placeholder starts the chain of 1s.', w.viz({ head: w.head, one }), [['one', w.label(one)]]);
    w.add(two, -1, null);
    t.emit('dummy', 8, 'A placeholder starts the chain of 2s.', w.viz({ head: w.head, two }), [['two', w.label(two)]]);
    const tails = [zero, one, two];
    const tailVars = (): ReadonlyArray<readonly [string, unknown]> => [['tails', tails.map((id) => w.label(id))]];
    t.emit('tails', 9, 'Each chain’s tail is its placeholder for now.', w.viz({ t0: zero, t1: one, t2: two }), tailVars());
    for (let cur = w.head; ; cur = w.nextOf(cur)) {
      t.emit('check', 10, cur !== null ? `cur is ${w.label(cur)}; it goes to the chain of ${S(w.val(cur))}s.` : 'cur is null: every node sits in one of the three chains.', w.viz({ cur, t0: tails[0] ?? null, t1: tails[1] ?? null, t2: tails[2] ?? null }), [['cur', w.label(cur)]]);
      if (cur === null) break;
      const k = w.val(cur);
      const tailNode = w.get(tails[k] ?? null);
      if (tailNode !== undefined) tailNode.next = cur;
      t.emit('link', 11, `${w.label(tails[k] ?? null)}, the end of the ${S(k)}s chain, now points to ${w.label(cur)}.`, w.viz({ cur, t0: tails[0] ?? null, t1: tails[1] ?? null, t2: tails[2] ?? null }), tailVars());
      tails[k] = cur;
      t.emit('advance', 12, `${w.label(cur)} becomes the new end of the ${S(k)}s chain.`, w.viz({ cur, t0: tails[0] ?? null, t1: tails[1] ?? null, t2: tails[2] ?? null }), tailVars());
    }
    const setNext = (id: number | undefined, next: number | null): void => {
      const n = w.get(id ?? null);
      if (n !== undefined) n.next = next;
    };
    setNext(tails[2], null);
    t.emit('cut', 14, `The 2s chain ends at ${w.label(tails[2] ?? null)}, which now points to null.`, w.viz({ t0: tails[0] ?? null, t1: tails[1] ?? null, t2: tails[2] ?? null }), tailVars());
    setNext(tails[1], w.nextOf(two));
    t.emit('join', 15, `The end of the 1s chain points to the first 2: ${w.label(w.nextOf(two))}.`, w.viz({ t0: tails[0] ?? null, t1: tails[1] ?? null }), tailVars());
    setNext(tails[0], w.nextOf(one));
    t.emit('join', 16, `The end of the 0s chain points to whatever follows the 1s placeholder: ${w.label(w.nextOf(one))}.`, w.viz({ t0: tails[0] ?? null }), tailVars());
    w.head = w.nextOf(zero);
    t.emit('head', 17, `head is the node after the 0s placeholder: ${w.label(w.head)}.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
    return traceRead(t, w, 18);
  },
  oracle: ({ values }) => [...values].sort((x, y) => x - y),
  format: fmtList,
  listing: solveFn(
    'values',
    BUILD,
    `  const zero = { val: -1, next: null };
  const one = { val: -1, next: null };
  const two = { val: -1, next: null };
  const tails = [zero, one, two];
  for (let cur = head; cur !== null; cur = cur.next) {
    tails[cur.val].next = cur;
    tails[cur.val] = cur;
  }
  tails[2].next = null;
  tails[1].next = two.next;
  tails[0].next = one.next;
  head = zero.next;`,
    READ,
  ),
  syntaxLines: [5, 13, 21, 23],
  notes: [
    fnNote('returns the list sorted into 0s, then 1s, then 2s'),
    ...buildNotes(2),
    N(6, 'Creates a placeholder node that starts the chain of 0s.', 'Appending to a chain is then the same whether or not it already has real nodes.', 'Its value −1 is never read; zero.next will be the first real 0.', 'Without placeholders every append would first check for an empty chain.', 'Dummy nodes for building lists.'),
    N(7, 'Creates a placeholder node that starts the chain of 1s.', 'The 1s are collected separately from the 0s and 2s.', 'one.next will be the first real 1, or stay null if there is none.', 'Same reason as the 0s placeholder.', 'Dummy nodes for building lists.'),
    N(8, 'Creates a placeholder node that starts the chain of 2s.', 'The 2s form the last part of the answer.', 'two.next will be the first real 2, or stay null if there is none.', 'Same reason as the 0s placeholder.', 'Dummy nodes for building lists.'),
    N(9, 'Keeps the current end of each chain, indexed by value.', 'A node with value k is appended to the end of chain k.', 'tails[0], tails[1], tails[2] start at the three placeholders.', 'Indexing by the value avoids an if/else for each of the three cases.', 'Bucketing items by a small key.'),
    N(10, 'Walks the original list once, node by node.', 'Every node must be moved into its chain.', 'cur.next is still the original next node, because only earlier nodes are relinked.', 'Reading cur.next after line 11 is safe: line 11 changes the previous tail, not cur.', 'Distributing list nodes into buckets.'),
    N(11, 'Hangs the current node after the end of its value’s chain.', 'Nodes are moved by relinking, never copied or overwritten.', 'tails[cur.val] is the end of chain 0, 1 or 2.', 'Changing links keeps any data the nodes carry, unlike overwriting values.', 'Appending a node to a list in O(1).'),
    N(12, 'Makes the current node the new end of its chain.', 'The next node with the same value must go after this one.', 'tails[cur.val] now refers to cur.', 'Keeping tails avoids walking a chain to find its end.', 'Advancing a chain tail.'),
    N(14, 'Ends the 2s chain with null.', 'Its last node may still point to an old neighbour from the original list.', 'If there are no 2s this sets two.next to null, which it already was.', 'Forgetting this can leave a cycle back into the list.', 'Closing off a rebuilt list.'),
    N(15, 'Joins the end of the 1s chain to the first 2.', 'All 2s come right after the last 1.', 'If there are no 1s, tails[1] is the placeholder, so one.next becomes the first 2.', 'Linking through the placeholders avoids checking which chains are empty.', 'Concatenating chains.'),
    N(16, 'Joins the end of the 0s chain to whatever follows the 1s placeholder.', 'After line 15, one.next is the first 1, or the first 2 if there are no 1s.', 'If there are no 0s, this links the 0s placeholder itself.', 'One assignment covers every combination of empty chains.', 'Concatenating chains.'),
    N(17, 'Makes the head the first real node after the 0s placeholder.', 'The placeholders are not part of the answer.', 'zero.next is the first 0, or the first 1 or 2 if earlier chains are empty, or null.', 'Returning zero itself would add a fake −1 at the front.', 'Finishing any dummy-node construction.'),
    ...readNotes(18),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'One walk over the n nodes with constant work each, then three joins; only three placeholders and three tail pointers are added, whatever n is.' },
  teaching: {
    statement: 'A singly linked list holds only the values 0, 1 and 2. Rearrange it so that all 0s come first, then all 1s, then all 2s, by changing the links between the existing nodes rather than creating new nodes or rewriting values.',
    inputFormat: 'The node values from head to tail: 0 to 10 of them, each 0, 1 or 2.',
    outputFormat: 'The values of the rearranged list, head first.',
    intuition: 'There are only three kinds of node. Walk the list once and hang each node on one of three chains, one per value, then join the three chains end to end.',
    bruteForce: 'Count the 0s, 1s and 2s, then walk again and overwrite the values in order. O(n) time and O(1) memory, but it rewrites data instead of moving nodes, which breaks as soon as nodes carry more than a number.',
    optimal: 'Three placeholder nodes start three chains; one pass appends every node to the chain for its value, then the chains are joined (2s end in null, 1s → first 2, 0s → whatever follows). O(n) time, O(1) extra memory.',
    edgeCases: ['An empty list stays empty.', 'A value missing entirely (say no 1s): the placeholders make the join skip that chain.', 'All nodes the same value: the list comes out unchanged.'],
    mistakes: ['Forgetting to set the last 2’s next to null, which can leave a cycle.', 'Joining 0s straight to the first 1 when there are no 1s, losing all the 2s.', 'Returning a placeholder instead of the first real node.'],
    hints: ['How many different kinds of node are there? Could each kind get its own list?', 'What makes appending to an empty chain awkward, and how can a placeholder help?', 'In which order should the three chains be joined, and what if one is empty?'],
    interview: 'Mention the counting version first and why it is not allowed, then the three dummy heads; walk the join order (2s, 1s, 0s) and the empty-chain cases.',
  },
  examples: [
    { name: 'Mixed values', raw: { values: '2, 0, 1, 2, 0, 1, 1' }, why: 'Every value appears; the nodes are moved into three chains and joined.' },
    { name: 'No 1s', raw: { values: '2, 2, 0' }, why: 'The 1s chain is empty, so the 0s must join straight to the 2s through the placeholder.' },
    { name: 'Empty list', raw: { values: '' }, why: 'Nothing to sort; every chain stays empty and head becomes null.' },
    { name: 'Only one value', raw: { values: '1, 1' }, why: 'Both nodes end up in the 1s chain; the order is unchanged.' },
  ],
  generate(rand) {
    const n = randInt(rand, 0, 10);
    const top = rand() < 0.2 ? 1 : 2;
    return { values: Array.from({ length: n }, () => randInt(rand, 0, top)).join(', ') };
  },
};

// ───────────────────────────── 220 Remove the n-th node from the end ─────────────────────────────

const valuesField1 = { name: 'values', label: 'List values', hint: `${VALUES_HINT} At least one.` };
const LIMITS1 = '1–10 nodes, each value 0 to 100, and n from 1 to the number of nodes. (The original allows up to 100,000 nodes with values up to 10,000; ten keeps every step visible.)';

const nthBrute: Approach<ValsN, Out> = {
  key: 'brute',
  name: 'Count the nodes, then walk to the one before the target',
  idea: 'Walk the whole list once to learn its length len. The n-th node from the end is node len − n + 1 from the front, so walk again to node len − n and make it skip its next. Two passes over the list; the optimal approach does it in one.',
  listing: solveFn(
    'values, n',
    BUILD,
    `  let len = 0;
  for (let cur = head; cur !== null; cur = cur.next) {
    len++;
  }
  if (n === len) {
    head = head.next;
  } else {
    let cur = head;
    for (let s = 1; s < len - n; s++) {
      cur = cur.next;
    }
    cur.next = cur.next.next;
  }`,
    READ,
  ),
  syntaxLines: [5, 9, 12, 16, 18, 22, 24],
  notes: [
    fnNote('returns the list after the n-th node from the end is removed', 'values and n'),
    ...buildNotes(2),
    N(6, 'Starts a counter for the length of the list.', 'Positions from the end can only be turned into positions from the front once the length is known.', 'len begins at 0 and goes up by one per node.', 'A list has no length property, so counting means walking it.', 'Finding the length of a linked list.'),
    N(7, 'Walks the whole list once to count its nodes.', 'The end of a singly linked list is found only by walking to it.', 'cur follows next pointers until it becomes null.', 'This first full pass is what the one-pass approach saves.', 'Any full traversal of a linked list.'),
    N(8, 'Counts the node cur is standing on.', 'Each node adds exactly one to the length.', 'len++ increases the counter by one.', 'Nothing simpler counts nodes one by one.', 'Measuring a sequence of unknown length.'),
    N(10, 'Checks whether the node to remove is the head.', 'The n-th from the end is the head exactly when n equals the length.', 'The head has no node before it, so it is handled separately.', 'A placeholder node in front of head would remove this special case.', 'Deleting from the front of a list.'),
    N(11, 'Removes the head by moving head to the second node.', 'Nothing points to the head except head itself.', 'head.next is the second node, or null for a one-node list.', 'One assignment; no other node changes.', 'Popping the first node of a list.'),
    N(13, 'Starts cur at the head, position 1.', 'cur must stop on the node just before the one to remove.', 'The target is at position len − n + 1, so cur must reach position len − n.', 'A separate pointer keeps head unchanged for the answer.', 'Walking to a position in a list.'),
    N(14, 'Steps until cur reaches position len − n.', 'That is the node right before the one to remove.', 's is the position cur is on; the loop runs len − n − 1 times.', 'Starting s at 1 matches the head being position 1.', 'Reaching the k-th node of a list.'),
    N(15, 'Moves cur one node further along.', 'Position len − n has not been reached yet.', 'cur.next is the node right after cur.', 'Nothing simpler advances along a singly linked list.', 'Advancing a pointer through a list.'),
    N(17, 'Links cur past the target node.', 'With nothing pointing to it, the target is out of the list.', 'cur.next.next is the node after the target, possibly null.', 'One link change removes the node; nothing has to be copied.', 'Deleting a node given the node before it.'),
    ...readNotes(19),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'One full pass to count the nodes and a second partial pass to reach the node before the target; only a counter and one pointer are kept.' },
  run({ values, n }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    let len = 0;
    t.emit('count', 6, 'len starts at 0; the list is walked once to measure it.', w.viz({ head: w.head }), [['len', 0]]);
    for (let cur = w.head; ; cur = w.nextOf(cur)) {
      t.emit('check', 7, cur !== null ? `cur is ${w.label(cur)}, one more node to count.` : `cur is null: the list has ${S(len)} node(s).`, w.viz({ cur }), [['cur', w.label(cur)], ['len', len]]);
      if (cur === null) break;
      len++;
      t.emit('count', 8, `Count it: len is now ${S(len)}.`, w.viz({ cur }), [['len', len]]);
    }
    t.emit('check', 10, n === len ? `n = ${S(n)} equals len: the node to remove is the head.` : `n = ${S(n)} < len = ${S(len)}: the target is node ${S(len - n + 1)} from the front.`, w.viz({ head: w.head }), [['n', n], ['len', len]]);
    if (n === len) {
      const old = w.head;
      w.head = w.nextOf(old);
      t.emit('unlink', 11, `head moves past ${w.label(old)} to ${w.label(w.head)}.`, w.viz({ head: w.head, old }), [['head', w.label(w.head)]]);
    } else {
      let cur = w.head;
      t.emit('start', 13, `cur starts at the head, ${w.label(cur)} (position 1).`, w.viz({ cur }), [['cur', w.label(cur)]]);
      for (let s = 1; ; s++) {
        t.emit('check', 14, s < len - n ? `s = ${S(s)} < ${S(len - n)}: cur is not yet just before the target.` : `s = ${S(s)} = len − n: cur is at position ${S(s)}, right before the target.`, w.viz({ cur }), [['s', s]]);
        if (s >= len - n) break;
        cur = w.nextOf(cur);
        t.emit('advance', 15, `Move cur on to ${w.label(cur)}.`, w.viz({ cur }), [['cur', w.label(cur)]]);
      }
      const node = w.get(cur);
      const gone = w.nextOf(cur);
      if (node !== undefined) node.next = w.nextOf(gone);
      t.emit('skip', 17, `${w.label(cur)}.next jumps over ${w.label(gone)} to ${w.label(node?.next ?? null)}.`, w.viz({ cur, old: gone }), [['cur', w.label(cur)]]);
    }
    return traceRead(t, w, 19);
  },
};

export const llRemoveNthFromEnd: AlgorithmDef<ValsN, Out> = {
  id: 'll-remove-nth-from-end',
  title: 'Remove the n-th node from the end of a linked list',
  source: credit(81, 'Remove Nth node from the back of the LL', 220, 'remove-nth-node-from-the-back-of-the-ll'),
  family: 'linked-list',
  catalogueIds: ['t0081'],
  optimalName: 'Fast pointer n steps ahead, one pass',
  approaches: [nthBrute],
  fields: [valuesField1, { name: 'n', label: 'n', hint: 'Which node to remove, counting the last node as 1. From 1 to the number of nodes.' }],
  limits: LIMITS1,
  parse(raw) {
    const values = parseValues(raw, 1);
    if (!values.ok) return values;
    const n = parseNumber(raw, 'n', 1, 10);
    if (!n.ok) return n;
    if (n.input > values.input.length) return err('n', `n is ${S(n.input)}, but the list has only ${S(values.input.length)} node(s).`);
    return { ok: true, input: { values: values.input, n: n.input } };
  },
  run({ values, n }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    const dummy = 20;
    w.add(dummy, -1, w.head);
    t.emit('dummy', 6, 'A placeholder node (value −1) is put in front of head, so even the head has a node before it.', w.viz({ head: w.head, dummy }), [['dummy', w.label(dummy)]]);
    let fast: number | null = dummy;
    t.emit('start', 7, 'fast starts at the placeholder.', w.viz({ dummy, fast }), [['fast', w.label(fast)]]);
    let slow: number | null = dummy;
    t.emit('start', 8, 'slow starts at the placeholder too.', w.viz({ dummy, fast, slow }), [['slow', w.label(slow)]]);
    for (let s = 0; ; s++) {
      t.emit('check', 9, s < n ? `s = ${S(s)} < n = ${S(n)}: fast takes another head-start step.` : `s = ${S(s)} = n: fast is now ${S(n)} node(s) ahead of slow.`, w.viz({ fast, slow }), [['s', s]]);
      if (s >= n) break;
      fast = w.nextOf(fast);
      t.emit('advance', 10, `fast moves to ${w.label(fast)}.`, w.viz({ fast, slow }), [['fast', w.label(fast)]]);
    }
    for (;;) {
      const more = w.nextOf(fast) !== null;
      t.emit('check', 12, more ? `fast.next is ${w.label(w.nextOf(fast))}: fast is not on the last node yet.` : `fast is on the last node, ${w.label(fast)}: slow is right before the target.`, w.viz({ fast, slow }), [['fast', w.label(fast)], ['slow', w.label(slow)]]);
      if (!more) break;
      fast = w.nextOf(fast);
      t.emit('advance', 13, `fast moves to ${w.label(fast)}.`, w.viz({ fast, slow }), [['fast', w.label(fast)]]);
      slow = w.nextOf(slow);
      t.emit('advance', 14, `slow moves to ${w.label(slow)}, keeping the same gap.`, w.viz({ fast, slow }), [['slow', w.label(slow)]]);
    }
    const node = w.get(slow);
    const gone = w.nextOf(slow);
    if (node !== undefined) node.next = w.nextOf(gone);
    t.emit('skip', 16, `${w.label(slow)}.next jumps over ${w.label(gone)} to ${w.label(node?.next ?? null)}.`, w.viz({ slow, old: gone }), [['slow', w.label(slow)]]);
    w.head = w.nextOf(dummy);
    t.emit('head', 17, `head is the node after the placeholder: ${w.label(w.head)}.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
    return traceRead(t, w, 18);
  },
  oracle: ({ values, n }) => values.filter((_, i) => i !== values.length - n),
  format: fmtList,
  listing: solveFn(
    'values, n',
    BUILD,
    `  const dummy = { val: -1, next: head };
  let fast = dummy;
  let slow = dummy;
  for (let s = 0; s < n; s++) {
    fast = fast.next;
  }
  while (fast.next !== null) {
    fast = fast.next;
    slow = slow.next;
  }
  slow.next = slow.next.next;
  head = dummy.next;`,
    READ,
  ),
  syntaxLines: [5, 11, 15, 21, 23],
  notes: [
    fnNote('returns the list after the n-th node from the end is removed', 'values and n'),
    ...buildNotes(2),
    N(6, 'Puts a placeholder node in front of the head.', 'Removing the head then works like removing any other node: through the node before it.', 'dummy.next is head; dummy.val is never read.', 'Without it, n equal to the length needs a separate head case.', 'Deletions that may hit the first node.'),
    N(7, 'Starts the fast pointer at the placeholder.', 'fast will run n nodes ahead of slow.', 'fast moves first, alone, for n steps.', 'Starting both at the placeholder makes slow stop one node early, exactly where it must.', 'The two-pointer gap technique.'),
    N(8, 'Starts the slow pointer at the placeholder.', 'slow must end on the node just before the target.', 'slow only moves together with fast, keeping the gap fixed.', 'Starting at the placeholder (not head) is what lets slow stop before the target.', 'The two-pointer gap technique.'),
    N(9, 'Gives fast a head start of n steps.', 'Then fast and slow are exactly n nodes apart.', 's counts the steps; the loop runs n times.', 'n is at most the length, so fast never steps past the end here.', 'Creating a fixed gap between two pointers.'),
    N(10, 'Moves fast one node further along.', 'Each step widens the gap by one.', 'fast.next is the node right after fast.', 'Nothing simpler advances along a singly linked list.', 'Advancing a pointer through a list.'),
    N(12, 'Moves both pointers until fast stands on the last node.', 'With the gap fixed at n, slow is then n nodes behind the last node: right before the target.', 'Stops when fast.next is null.', 'Stopping at the last node (not at null) is what places slow before the target rather than on it.', 'Finding a node at a fixed distance from the end.'),
    N(13, 'Moves fast one node along.', 'fast is heading for the last node.', 'fast.next is not null here, so this is safe.', 'Moving both together keeps the gap exactly n.', 'Two pointers moving in step.'),
    N(14, 'Moves slow one node along, keeping the gap.', 'slow follows fast at a distance of n nodes.', 'slow.next always exists, because fast is ahead of it.', 'Same step as fast, so the distance between them never changes.', 'Two pointers moving in step.'),
    N(16, 'Links slow past the target node.', 'slow is right before the n-th node from the end, so skipping slow.next removes it.', 'slow.next.next is the node after the target, possibly null.', 'One link change, the same move as any middle deletion.', 'Deleting a node given the node before it.'),
    N(17, 'Takes the real head from after the placeholder.', 'If the old head was removed, dummy.next is now the second node.', 'dummy.next is the first node still in the list, or null.', 'Returning the old head would be wrong when the head was the target.', 'Finishing any dummy-node construction.'),
    ...readNotes(18),
  ],
  complexity: { time: 'O(n) in one pass', space: 'O(1) extra', reason: 'fast walks from the placeholder to the last node exactly once and slow trails behind it, so every node is passed at most twice in a single sweep; only two pointers and a placeholder are added.' },
  teaching: {
    statement: 'Given a non-empty singly linked list and a number n, remove the node that is n-th from the end (the last node is 1st from the end) and return the list. n is between 1 and the number of nodes.',
    inputFormat: 'The node values from head to tail (1 to 10 of them, each 0 to 100) and the whole number n.',
    outputFormat: 'The values of the list after the removal, head first; an empty list if the only node was removed.',
    intuition: 'If one pointer starts n nodes ahead of another and both move together, then when the front one reaches the last node, the back one is exactly n nodes behind it, right before the node to delete.',
    bruteForce: 'Count the nodes to get len, then walk again to node len − n and link it past the next node, handling n = len (the head) on its own. O(n) time, but two passes.',
    optimal: 'Put a placeholder in front of head. Move fast n steps, then move fast and slow together until fast.next is null; slow.next is the target, so set slow.next = slow.next.next. One pass, O(1) extra memory.',
    edgeCases: ['n equals the length: the head is removed (the placeholder handles it).', 'A single node with n = 1: the answer is empty.', 'n = 1: the last node is removed.'],
    mistakes: ['Stopping when fast is null instead of on the last node, which puts slow on the target instead of before it.', 'Forgetting the head case, so removing the first node crashes or does nothing.', 'Off-by-one in the head start: moving fast n − 1 or n + 1 steps.'],
    hints: ['Which node must you stand on to delete a node in a singly linked list?', 'If two pointers keep a fixed distance apart, where is the back one when the front one is at the end?', 'How can a placeholder node make deleting the head look like any other deletion?'],
    interview: 'Start with the two-pass count, then show the gap technique and draw the n = length case to explain the dummy node. Say it is one pass, O(n) time and O(1) space.',
  },
  examples: [
    { name: 'Middle node', raw: { values: '11, 22, 33, 44, 55', n: '2' }, why: 'The 2nd from the end is 44; slow stops on 33 and skips it.' },
    { name: 'Remove the head', raw: { values: '6, 7, 8', n: '3' }, why: 'n equals the length, so the head goes; the placeholder covers it.' },
    { name: 'Single node', raw: { values: '0', n: '1' }, why: 'The smallest case: the only node is removed and the list becomes empty.' },
    { name: 'Remove the tail', raw: { values: '3, 9, 9', n: '1' }, why: 'n = 1 removes the last node; the equal value before it stays.' },
  ],
  generate(rand) {
    const values = genValues(rand, 1);
    return { values: values.join(', '), n: S(randInt(rand, 1, values.length)) };
  },
};

// ───────────────────────────── 222 Add one to a number ─────────────────────────────

/** A number written most significant digit first: 1–10 digits, no leading 0. */
function parseDigits(raw: Readonly<Record<string, string>>): Parsed<number[]> {
  const d = intList(raw['values'], 'values', { min: 1, max: 10, lo: 0, hi: 9 });
  if (!d.ok) return d;
  if (d.input.length > 1 && d.input[0] === 0) return err('values', 'A number does not start with 0 unless it is just 0.');
  return d;
}

const addOneBrute = arrayRoundTrip<Vals>({
  name: 'Copy the digits to an array, add with a carry, rebuild',
  idea: 'Copy the digits into an array, add 1 at the last index and carry leftwards like on paper, put a 1 in front if the carry survives, then build a new list. Correct and O(n) time, but it uses O(n) extra memory and new nodes.',
  params: 'values',
  does: 'returns the digits of the number plus one',
  edit: `  let carry = 1;
  for (let i = arr.length - 1; i >= 0; i--) {
    const sum = arr[i] + carry;
    arr[i] = sum % 10;
    carry = Math.floor(sum / 10);
  }
  if (carry === 1) {
    arr.unshift(1);
  }`,
  editSyntax: [5, 8],
  editNotes: [
    N(10, 'Starts the carry at 1, which is the one being added.', 'Adding one is the same as carrying 1 into the units place.', 'carry is 1 or 0 from here on.', 'Treating the +1 as a carry makes every digit go through the same code.', 'Incrementing a number stored as digits.'),
    N(11, 'Walks the digits from the units (the last index) to the front.', 'Addition starts at the least significant digit.', 'i counts down from arr.length − 1 to 0.', 'An array can be walked backwards, which a singly linked list cannot: the reason for copying.', 'Right-to-left digit arithmetic.'),
    N(12, 'Adds the carry to this digit.', 'The carry from the place to the right belongs here.', 'sum is at most 9 + 1 = 10.', 'Stopping as soon as carry is 0 would save time; the full loop is simpler to read.', 'Column addition.'),
    N(13, 'Keeps only the last digit of the sum in this place.', 'A place holds a single digit; 10 leaves 0 here.', 'sum % 10 is 0 for 10 and sum itself otherwise.', 'The same rule as in any long addition.', 'Column addition.'),
    N(14, 'Works out the carry for the next place to the left.', 'Only a 9 that became 10 sends a 1 onwards.', 'Math.floor(sum / 10) is 1 for 10 and 0 otherwise.', 'A comparison sum === 10 would give the same result here.', 'Column addition.'),
    N(16, 'Checks whether a carry is left after the first digit.', 'That happens only when every digit was 9.', 'carry === 1 means the number needs one more digit.', 'Checking once after the loop covers the all-9s case.', 'Growing a number by one digit.'),
    N(17, 'Puts a 1 in front of all the digits.', '999 + 1 is 1000: one more digit than before.', 'unshift inserts at index 0 and shifts the rest right.', 'unshift is O(n), which is fine because it happens at most once.', 'Adding a leading digit.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying, adding and rebuilding each walk the n digits once, and the array plus the new nodes take O(n) memory.' },
  traceEdit(_input, t, w, arr) {
    let carry = 1;
    t.emit('carry', 10, 'carry starts at 1: that is the one being added.', w.viz({ head: w.head }), [['carry', 1]]);
    for (let i = arr.length - 1; ; i--) {
      t.emit('check', 11, i >= 0 ? `i = ${S(i)}: the digit ${S(arr[i])} gets the carry ${S(carry)}.` : 'i = -1: every digit has been processed.', w.viz({ head: w.head }), [['i', i], ['carry', carry]]);
      if (i < 0) break;
      const sum = (arr[i] ?? 0) + carry;
      t.emit('sum', 12, `sum = ${S(arr[i])} + ${S(carry)} = ${S(sum)}.`, w.viz({ head: w.head }), [['sum', sum]]);
      arr[i] = sum % 10;
      t.emit('digit', 13, `Index ${S(i)} keeps ${S(arr[i])}; arr is now [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
      carry = Math.floor(sum / 10);
      t.emit('carry', 14, `carry for the next place is ${S(carry)}.`, w.viz({ head: w.head }), [['carry', carry]]);
    }
    t.emit('check', 16, carry === 1 ? 'A carry is left over: every digit was 9.' : 'No carry is left; the length stays the same.', w.viz({ head: w.head }), [['carry', carry]]);
    if (carry === 1) {
      arr.unshift(1);
      t.emit('grow', 17, `A 1 goes in front: arr is now [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
    }
    return arr;
  },
});

export const llAddOne: AlgorithmDef<Vals, Out> = {
  id: 'll-add-one',
  title: 'Add one to a number stored as a linked list',
  source: credit(767, 'Add one to a number represented by LL', 222, 'add-one-to-a-number-represented-by-ll'),
  family: 'linked-list',
  catalogueIds: ['t0767'],
  optimalName: 'Find the last digit that is not 9',
  approaches: [addOneBrute],
  fields: [{ name: 'values', label: 'Digits', hint: 'The digits from the head, most significant first (so 1, 2, 9 is the number 129). 1 to 10 digits, each 0 to 9, no leading 0.' }],
  limits: '1–10 digits, each 0 to 9, with no leading 0 unless the number is just 0. (The original allows up to 100,000 digits; ten keeps every step visible.)',
  parse(raw) {
    const values = parseDigits(raw);
    return values.ok ? { ok: true, input: { values: values.input } } : values;
  },
  run({ values }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    let last: number | null = null;
    t.emit('start', 6, 'lastNotNine starts as null: no digit below 9 has been seen yet.', w.viz({ head: w.head }), [['lastNotNine', 'null']]);
    for (let cur = w.head; ; cur = w.nextOf(cur)) {
      t.emit('check', 7, cur !== null ? `cur is ${w.label(cur)}.` : `cur is null: the last digit below 9 is ${w.label(last)}.`, w.viz({ cur, lastNotNine: last }), [['cur', w.label(cur)]]);
      if (cur === null) break;
      const below = w.val(cur) !== 9;
      t.emit('check', 8, below ? `${S(w.val(cur))} is not 9, so a +1 could stop here.` : 'This digit is 9; a carry would pass straight through it.', w.viz({ cur, lastNotNine: last }), [['digit', w.val(cur)]]);
      if (below) {
        last = cur;
        t.emit('mark', 9, `lastNotNine is now ${w.label(last)}.`, w.viz({ cur, lastNotNine: last }), [['lastNotNine', w.label(last)]]);
      }
    }
    t.emit('check', 12, last === null ? 'Every digit is 9: the number needs a new leading 1.' : `${w.label(last)} absorbs the +1; every digit after it is a 9.`, w.viz({ head: w.head, lastNotNine: last }), [['lastNotNine', w.label(last)]]);
    if (last === null) {
      w.add(20, 1, w.head);
      w.head = 20;
      t.emit('grow', 13, `A new node holding 1 goes in front: head is ${w.label(w.head)}.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
      last = w.head;
      t.emit('mark', 14, 'lastNotNine points at the new 1, so every old digit after it is reset below.', w.viz({ head: w.head, lastNotNine: last }), [['lastNotNine', w.label(last)]]);
    } else {
      const node = w.get(last);
      if (node !== undefined) node.value += 1;
      t.emit('add', 16, `That digit goes up by one: ${w.label(last)}.`, w.viz({ head: w.head, lastNotNine: last }), [['lastNotNine', w.label(last)]]);
    }
    for (let cur = w.nextOf(last); ; cur = w.nextOf(cur)) {
      t.emit('check', 18, cur !== null ? `${w.label(cur)} is a 9 after the changed digit.` : 'cur is null: every trailing 9 has been reset.', w.viz({ cur, lastNotNine: last }), [['cur', w.label(cur)]]);
      if (cur === null) break;
      const node = w.get(cur);
      if (node !== undefined) node.value = 0;
      t.emit('zero', 19, `The 9 becomes 0, because the carry passed through it.`, w.viz({ cur, lastNotNine: last }), [['cur', w.label(cur)]]);
    }
    return traceRead(t, w, 21);
  },
  oracle({ values }) {
    const out = [...values];
    let i = out.length - 1;
    while (i >= 0 && out[i] === 9) {
      out[i] = 0;
      i--;
    }
    if (i < 0) return [1, ...out];
    out[i] = (out[i] ?? 0) + 1;
    return out;
  },
  format: fmtList,
  listing: solveFn(
    'values',
    BUILD,
    `  let lastNotNine = null;
  for (let cur = head; cur !== null; cur = cur.next) {
    if (cur.val !== 9) {
      lastNotNine = cur;
    }
  }
  if (lastNotNine === null) {
    head = { val: 1, next: head };
    lastNotNine = head;
  } else {
    lastNotNine.val++;
  }
  for (let cur = lastNotNine.next; cur !== null; cur = cur.next) {
    cur.val = 0;
  }`,
    READ,
  ),
  syntaxLines: [5, 10, 11, 15, 17, 20, 24, 26],
  notes: [
    fnNote('returns the digits of the number plus one'),
    ...buildNotes(2),
    N(6, 'Starts lastNotNine, the rightmost digit that is not 9, as none.', 'Adding one turns trailing 9s into 0s and raises the first digit to their left.', 'It stays null if every digit is 9.', 'Remembering one node avoids reversing the list or using recursion.', 'Finding where a carry stops.'),
    N(7, 'Walks the whole list once from the most significant digit.', 'The rightmost non-9 can only be known after seeing every digit.', 'cur follows next pointers until it becomes null.', 'A singly linked list cannot be walked backwards, so scan forwards and remember.', 'Any full traversal of a linked list.'),
    N(8, 'Checks whether this digit is below 9.', 'Such a digit can take the +1 without carrying further.', 'cur.val !== 9 is true for 0 to 8.', 'Only the last such digit matters, so later ones overwrite earlier ones.', 'Tracking the last position that meets a condition.'),
    N(9, 'Remembers this digit as the latest one below 9.', 'Every digit after it, if any, must be a 9.', 'lastNotNine now refers to cur.', 'Overwriting keeps only the rightmost candidate.', 'Tracking the last position that meets a condition.'),
    N(12, 'Checks whether every digit was a 9.', 'Then the carry runs off the front and the number gains a digit.', 'lastNotNine is null only if no digit was below 9.', 'Handling the all-9s case here keeps the reset loop below the same for both cases.', 'Growing a number by one digit.'),
    N(13, 'Puts a new node holding 1 in front of the list.', '999 + 1 = 1000: one more digit, which is a 1.', 'The new node points at the old head and becomes the head.', 'Creating one node is the only allocation this approach ever makes.', 'Pushing onto the front of a list.'),
    N(14, 'Treats the new 1 as the changed digit.', 'Every old digit after it was a 9 and must become 0.', 'lastNotNine refers to the new head.', 'Reusing the same reset loop avoids a second loop just for the all-9s case.', 'Sharing code between two cases.'),
    N(16, 'Raises the rightmost non-9 digit by one.', 'That is where the +1 stops carrying.', 'Its value is at most 8, so it becomes at most 9 with no carry.', 'Changing one value in place instead of rebuilding the list.', 'Incrementing a number stored as digits.'),
    N(18, 'Walks every node after the changed digit.', 'Those were all 9s, which the carry passed through.', 'cur starts at lastNotNine.next and stops at null.', 'Nothing has to be checked: every one of them is known to be a 9.', 'Resetting a tail of a list.'),
    N(19, 'Turns this 9 into a 0.', '9 + 1 is 10: this place keeps 0 and carries 1 to the left.', 'The node’s value is overwritten; the links stay.', 'Writing 0 directly is simpler than computing (9 + 1) % 10.', 'Carry propagation.'),
    ...readNotes(21),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'One pass finds the rightmost non-9 and a second partial pass resets the 9s after it; at most one new node is created and only two pointers are kept.' },
  teaching: {
    statement: 'A non-negative whole number is stored in a singly linked list, one digit per node, with the most significant digit at the head. Add one to it and return the result stored the same way.',
    inputFormat: 'The digits from the head, most significant first: 1 to 10 of them, each 0 to 9, with no leading 0 unless the number is 0.',
    outputFormat: 'The digits of the number plus one, most significant first.',
    intuition: 'Adding one only changes the trailing 9s (they become 0) and the digit just before them (it goes up by one). So find the rightmost digit that is not 9; if there is none, the number grows by a leading 1.',
    bruteForce: 'Copy the digits into an array, add 1 from the end with a carry, put a 1 in front if the carry survives, and build a new list. O(n) time and O(n) extra memory. Reversing the list, adding and reversing back is another O(n) route.',
    optimal: 'Scan once remembering the last node whose digit is not 9. If none, put a new 1 at the front and use it as that node. Raise it by one (unless it is the new 1) and set every node after it to 0. O(n) time, O(1) extra memory.',
    edgeCases: ['All digits 9: the answer has one more digit, 1 followed by zeros.', 'The number 0: the answer is 1.', 'A last digit below 9: only that digit changes.'],
    mistakes: ['Trying to walk backwards from the tail in a singly linked list.', 'Forgetting the all-9s case, so 99 becomes 00 instead of 100.', 'Raising the wrong digit: the first non-9 instead of the rightmost one.'],
    hints: ['Which digits change when you add one to 1299?', 'What is special about the digits after the one that goes up?', 'What happens when there is no digit below 9 at all?'],
    interview: 'Offer three routes: reverse-add-reverse, recursion that returns the carry (O(n) stack), and the last-non-9 scan with O(1) extra memory. Walk 1299 and 999 to show both branches.',
  },
  examples: [
    { name: 'Trailing nines', raw: { values: '1, 2, 9, 9' }, why: '1299 + 1 = 1300: the 2 goes up and both 9s become 0.' },
    { name: 'All nines', raw: { values: '9, 9, 9' }, why: '999 + 1 = 1000: no digit is below 9, so a new leading 1 is added.' },
    { name: 'Zero', raw: { values: '0' }, why: 'The smallest number: 0 + 1 = 1, a single digit changes.' },
    { name: 'No carry', raw: { values: '4, 0, 7' }, why: '407 + 1 = 408: only the last digit changes.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const nines = rand() < 0.4;
    const d = Array.from({ length: n }, (_, i) => (nines && i > 0 ? 9 : randInt(rand, i === 0 && n > 1 ? 1 : 0, 9)));
    if (rand() < 0.15) d.fill(9);
    return { values: d.join(', ') };
  },
};
