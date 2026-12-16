import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
  readonly shift: number[][];
}

const MAX_LEN = 10;
const MAX_SHIFTS = 6;
const MAX_AMOUNT = 10;

const header = solveNote(
  'returns s after applying every shift in the list, in order',
  's and the list shift of [direction, amount] pairs',
  'A plain function fits: the shifts are applied to a copy and the final text is returned.',
  'Rotating a circular buffer, a carousel of items or a cipher wheel by a sequence of moves.',
);

function parseShifts(raw: string | undefined): Parsed<number[][]> {
  const parts = (raw ?? '').split(',').map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length === 0) return err('shift', 'Enter at least one shift as "direction amount", for example "1 3".');
  if (parts.length > MAX_SHIFTS) return err('shift', `${S(parts.length)} shifts is over the limit of ${S(MAX_SHIFTS)}.`);
  const out: number[][] = [];
  for (const p of parts) {
    const m = /^([01])\s+(\d+)$/.exec(p);
    if (m === null) return err('shift', `"${p}" is not a shift: write the direction (0 for left, 1 for right), a space, then the amount.`);
    const amount = Number(m[2]);
    if (amount > MAX_AMOUNT) return err('shift', `The amount in "${p}" is over the limit of ${S(MAX_AMOUNT)}.`);
    out.push([Number(m[1]), amount]);
  }
  return { ok: true, input: out };
}

function draw(v: Vars, input: In): Viz {
  if (typeof v['t'] === 'string') return textViz([{ label: 't', text: v['t'], hot: [0, v['t'].length - 1] }], 'the text after each one-step shift; the two end letters are the ones that move');
  const rows: { label: string; text: string; hot: number[] }[] = [];
  const cut = typeof v['n'] === 'number' && typeof v['r'] === 'number' ? v['n'] - v['r'] : -1;
  rows.push({ label: 's', text: input.s, hot: cut >= 0 && cut < input.s.length ? [cut] : [] });
  if (typeof v['net'] === 'number') rows.push({ label: 'net right', text: S(v['net']), hot: [] });
  return textViz(rows, 'the lit letter is where the new text starts');
}

export const performStringShifts = problem<In, string>({
  id: 'perform-string-shifts',
  title: 'Perform String Shifts',
  source: restCredit(599, 'Perform String Shifts', [
    tufPage('perform-string-shifts', 'Perform String Shifts'),
    doocs(1427, 'Perform String Shifts'),
    leetcode('perform-string-shifts', 1427, 'Perform String Shifts'),
  ]),
  family: 'string',
  catalogueIds: ['t0599'],
  fields: [
    { name: 's', label: 'Text s', hint: `Lowercase letters a–z, 1 to ${S(MAX_LEN)} of them.` },
    { name: 'shift', label: 'Shifts', hint: `Pairs "direction amount" separated by commas, e.g. "0 2, 1 5". Direction 0 = left, 1 = right; amount 0 to ${S(MAX_AMOUNT)}; 1 to ${S(MAX_SHIFTS)} pairs.` },
  ],
  limits: `s: 1–${S(MAX_LEN)} lowercase letters; 1–${S(MAX_SHIFTS)} shifts, each amount 0–${S(MAX_AMOUNT)}. (The original allows 100 letters, 100 shifts and amounts up to 100; these keep every one-step move visible.)`,
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', MAX_LEN);
    if (!s.ok) return s;
    const sh = parseShifts(raw['shift']);
    if (!sh.ok) return sh;
    return { ok: true, input: { s: s.input, shift: sh.input } };
  },
  oracle({ s, shift }) {
    const a = s.split('');
    for (const pair of shift) {
      const steps = (pair[1] ?? 0) % a.length;
      for (let k = 0; k < steps; k++) {
        if (pair[0] === 0) a.push(a.shift() ?? '');
        else a.unshift(a.pop() ?? '');
      }
    }
    return a.join('');
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Move one letter at a time',
    idea: 'Do exactly what each shift says, one step at a time: a left step moves the first letter to the end, a right step moves the last letter to the front. Correct, but the work grows with the total of all amounts times the length of s.',
    watch: ['t', 'k', 'dir', 'amount', 'r'],
    listing: `function solve({ s, shift }) {
  let t = s;
  for (let k = 0; k < shift.length; k++) {
    const dir = shift[k][0];
    const amount = shift[k][1];
    for (let r = 0; r < amount; r++) {
      if (dir === 0) {
        t = t.slice(1) + t[0];
      } else {
        t = t[t.length - 1] + t.slice(0, -1);
      }
    }
  }
  return t;
}`,
    notes: [
      header,
      N(2, 'Copies s into t, the text that will be shifted.', 'Each step builds a new version of the text; t always holds the latest one.', 'Strings cannot be changed in place in JavaScript, so t is reassigned each step.', 'Working on an array of letters would allow in-place moves with shift and push.', 'Keeping a running state while simulating.'),
      N(3, 'Takes the shifts one by one, by index k.', 'The shifts must be applied in the order they are listed.', 'k runs from 0 to the last shift.', 'A for…of loop over shift reads the same pairs.', 'Replaying a list of commands.'),
      N(4, 'Reads the direction dir of shift k.', 'The direction decides which end of the text moves.', 'The first number of the pair: 0 for left, 1 for right.', 'Destructuring both numbers in one line also works.', 'Unpacking a command into named parts.'),
      N(5, 'Reads the amount of shift k.', 'The amount says how many one-step moves to make.', 'The second number of the pair.', 'Reducing it with % t.length first would skip full turns.', 'Unpacking a command into named parts.'),
      N(6, 'Repeats one step amount times, counting with r.', 'A shift by several places is the same as that many one-place shifts.', 'r runs from 0 to amount - 1; an amount of 0 runs nothing.', 'Doing the whole shift in one slice is the faster idea used later.', 'Simulating a big move as many small ones.'),
      N(7, 'Checks whether this is a left shift.', 'Left and right move letters from opposite ends.', 'dir is 0 for left and 1 for right.', 'Turning a left shift into a right shift by n - amount would merge the cases.', 'Branching on a command\'s direction.'),
      N(8, 'Moves the first letter to the end.', 'One step to the left: every other letter moves one place forward.', 'slice(1) is everything after the first letter; t[0] is the first letter.', 'An array with push(a.shift()) does the same without making new strings.', 'A one-step left rotation.'),
      N(10, 'Moves the last letter to the front.', 'One step to the right: every other letter moves one place back.', 't[t.length - 1] is the last letter; slice(0, -1) is everything before it.', 'An array with unshift(a.pop()) does the same without making new strings.', 'A one-step right rotation.'),
      N(14, 'Returns the text after all the shifts.', 'Every step of every shift has been applied.', 't holds the final version.', 'Nothing else is needed: the shifts were applied in order.', 'The end of a step-by-step simulation.'),
    ],
    complexity: { time: 'O(M × A × N)', space: 'O(N)', reason: 'Each of the M shifts makes up to A one-step moves, and each move copies the N letters into a new string.' },
  },
  optimal: {
    name: 'Add up the net shift, rotate once',
    idea: 'Left and right shifts cancel each other, so only the total matters: count right shifts as plus and left shifts as minus. Reduce the total modulo the length, then cut s once and swap the two pieces.',
    watch: ['net', 'dir', 'amount', 'n', 'r'],
    listing: `function solve({ s, shift }) {
  let net = 0;
  for (const [dir, amount] of shift) {
    if (dir === 1) {
      net += amount;
    } else {
      net -= amount;
    }
  }
  const n = s.length;
  const r = ((net % n) + n) % n;
  return s.slice(n - r) + s.slice(0, n - r);
}`,
    notes: [
      header,
      N(2, 'Starts net, the total shift to the right, at 0.', 'Every shift will add to or take from this one number.', 'A positive total means right, a negative total means left.', 'Keeping separate left and right totals and subtracting at the end is the same.', 'Summing signed moves before acting on them.'),
      N(3, 'Takes each shift as its direction dir and its amount.', 'Every shift contributes to the total, in any order.', 'Destructuring the pair into two names in the loop header.', 'Indexing shift[k][0] and shift[k][1] works too.', 'Folding a list of commands into one value.'),
      N(4, 'Checks whether the shift goes right.', 'Right shifts add to the total and left shifts take away.', 'dir is 1 for right.', 'net += dir === 1 ? amount : -amount does it in one line.', 'Giving a direction a sign.'),
      N(5, 'Adds a right shift\'s amount to net.', 'Moving right by amount pushes the total that way.', 'Plain addition of the amount onto the running total.', 'Reducing modulo n at every step keeps numbers small but is not needed here.', 'Accumulating a signed total.'),
      N(7, 'Takes a left shift\'s amount away from net.', 'A left shift undoes the same amount of right shift.', 'Plain subtraction; net may go negative.', 'Adding n - amount % n instead would keep net non-negative.', 'Accumulating a signed total.'),
      N(10, 'Stores the length of s as n.', 'Shifting by n places brings the text back to where it was.', 'A single read of s.length.', 'Reading s.length each time is the same, only longer to write.', 'Naming the cycle length of a rotation.'),
      N(11, 'Reduces net to a right shift r between 0 and n - 1.', 'Whole turns change nothing, and a left shift is a right shift by the rest of the turn.', 'JavaScript % can return a negative number, so n is added and % taken again.', 'Using net % n alone fails for a negative total.', 'Normalising an index or rotation into a range.'),
      N(12, 'Cuts s before its last r letters and puts those letters in front.', 'A right shift by r moves the last r letters to the front in one go.', 'slice(n - r) is the tail; slice(0, n - r) is the head.', 'Writing each letter to (i + r) % n in an array gives the same result.', 'Rotating text with one cut.'),
    ],
    complexity: { time: 'O(N + M)', space: 'O(N)', reason: 'One pass over the M shifts adds up the total; the final cut and join touch the N letters once and build one new string.' },
  },
  teaching: {
    statement: 'You have a word s and a list of shifts. Each shift is a direction and an amount: direction 0 means shift left (take the first letter and put it at the end), direction 1 means shift right (take the last letter and put it at the front). A shift by an amount repeats that move amount times. Apply all shifts in order and return the final word.',
    inputFormat: 's: lowercase letters. shift: pairs "direction amount", where direction is 0 or 1 and amount is a whole number from 0 up.',
    outputFormat: 'The word after every shift has been applied, as one string of the same letters.',
    intuition: 'A left shift and a right shift by the same amount cancel, and shifting by the full length changes nothing. So the whole list collapses into one right shift by (total right − total left) modulo the length, done with a single cut.',
    bruteForce: 'Simulate every one-letter move: O(M × A × N) time, since each move copies the text.',
    optimal: 'Sum the signed amounts, reduce modulo n (fixing negatives), then cut and swap once: O(N + M) time, O(N) for the new text.',
    edgeCases: ['A one-letter s never changes, whatever the shifts.', 'An amount of 0 does nothing.', 'Shifts whose total is a multiple of the length give back s unchanged.', 'A negative total (more left than right) must still give a valid cut point.'],
    mistakes: ['Using net % n directly: in JavaScript a negative total gives a negative remainder.', 'Mixing up the directions: left takes from the front, right takes from the back.', 'Simulating every step when amounts are large, which is far slower than needed.'],
    hints: ['Does the order of the shifts matter for the final word?', 'What does a shift by exactly s.length do?'],
    interview: 'Check which number means left and which means right. Say the simulation first, then point out that rotations add up and wrap around, so one modulo and one slice finish the job. Mention the negative-modulo trap in languages such as JavaScript, Java and C++.',
  },
  examples: [
    { name: 'Left and right mixed', raw: { s: 'planet', shift: '0 2, 1 5' }, why: 'Two left and five right add up to three right, so the last three letters move to the front: "netpla".' },
    { name: 'More left than right', raw: { s: 'garden', shift: '1 1, 0 4' }, why: 'The total is three to the left, a negative net that must be wrapped: the answer is "dengar".' },
    { name: 'A single letter', raw: { s: 'x', shift: '1 4' }, why: 'The smallest s: any shift of one letter leaves it as "x".' },
    { name: 'Zero amounts', raw: { s: 'river', shift: '0 0, 1 0' }, why: 'Amounts of 0 move nothing, so "river" comes back unchanged.' },
    { name: 'Full turn', raw: { s: 'moon', shift: '1 6, 0 2' }, why: 'Six right minus two left is four, exactly the length, so "moon" is unchanged.' },
  ],
  generate(rand) {
    const s = randWord(rand, randInt(rand, 1, MAX_LEN), 'abcdefgh');
    const m = randInt(rand, 1, MAX_SHIFTS);
    const pairs: string[] = [];
    for (let k = 0; k < m; k++) pairs.push(`${S(randInt(rand, 0, 1))} ${S(randInt(rand, 0, MAX_AMOUNT))}`);
    return { s, shift: pairs.join(', ') };
  },
});
