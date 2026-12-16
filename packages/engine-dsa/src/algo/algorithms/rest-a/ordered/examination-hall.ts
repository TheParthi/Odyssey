import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

type Op = [string, number];

interface In {
  readonly n: number;
  readonly ops: Op[];
}

const MAX_N = 12;
const MAX_OPS = 8;

const header = solveNote(
  'builds an ExamRoom of n seats, replays the calls and returns the seat chosen by every seat() call',
  'n (seats 0 to n - 1) and ops (each [name, p]: "seat" or "leave" with a seat number)',
  'The class is the thing being designed; solve is only a small driver that replays the calls.',
  'Testing a data-structure design: replay a script of calls and compare the answers in order.',
);

/** Driver lines 2–11, the same in both listings. */
const driver: LineNote[] = [
  N(2, 'Creates the room with n empty seats.', 'Every call works on this one room, so who sits where carries over.', 'new runs the constructor with n.', 'A new room per call would forget everyone seated.', 'Setting up the object under test before replaying calls.'),
  N(3, 'Starts an empty list of answers.', 'Only seat() answers something; those answers are collected in order.', 'An empty array; one entry is pushed per seat call.', 'Printing each answer would make the result hard to compare.', 'Recording the outputs of a scripted run.'),
  N(4, 'Takes the calls one by one, in order.', 'Where a student sits depends on who arrived and left before.', 'for...of with destructuring into name and p.', 'Indexing ops with a counter works the same way.', 'Replaying a script of operations.'),
  N(5, 'Checks whether this call is leave.', 'There are only two kinds of call, so one test picks the method.', 'Compares the call name with the text "leave".', 'A map from names to methods scales to many methods; two do not need it.', 'Dispatching a named command to a method.'),
  N(6, 'Tells the room that the student in seat p leaves.', 'Later choices must treat seat p as empty.', 'Calls leave; it returns nothing.', 'Recording an answer here would mix void calls into the output.', 'Applying a state-changing call.'),
  N(8, 'Seats a new student and records the chosen seat.', 'This is the answer the caller checks.', 'seat() returns the seat number it filled.', 'Treating any non-leave call as seat is safe because parse allows only these two.', 'Recording a query answer.'),
  N(11, 'Returns the seats chosen by all seat calls, in order.', 'The caller compares them with the expected answers.', 'out holds one seat number per seat call.', 'Returning the final seating would hide the order of choices.', 'The end of a scripted run.'),
];

const common: LineNote[] = [
  N(13, 'Declares the ExamRoom class.', 'The problem asks for an object with a constructor, seat and leave.', 'A JavaScript class; its fields are set in the constructor.', 'Plain closures would work, but a class matches the requested interface.', 'Designing a stateful data structure.'),
  N(14, 'Runs when the room is created with n seats.', 'The room starts empty.', 'Receives n from new ExamRoom(n).', 'Allocating one slot per seat would cost 10^9 entries in the original.', 'Initialising a data structure.'),
  N(15, 'Stores n, the number of seats.', 'The last seat, n - 1, is a candidate at the right edge.', 'this.n keeps it for seat().', 'Passing n to every call would change the interface.', 'Keeping a bound inside an object.'),
];

/** Who sits where, after the rule; used by parse (to check leave calls) and by the oracle. */
function seatByWalking(n: number, sitting: boolean[]): number {
  let best = -1;
  let bestDist = -1;
  for (let c = 0; c < n; c++) {
    if (sitting[c] === true) continue;
    let left = Infinity;
    let right = Infinity;
    for (let x = c - 1; x >= 0; x--) {
      if (sitting[x] === true) {
        left = c - x;
        break;
      }
    }
    for (let x = c + 1; x < n; x++) {
      if (sitting[x] === true) {
        right = x - c;
        break;
      }
    }
    const d = Math.min(left, right);
    if (d > bestDist) {
      best = c;
      bestDist = d;
    }
  }
  return best;
}

function roomPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const taken = Array.isArray(v['this.taken']) ? (v['this.taken'] as unknown[]) : Array.isArray(v['room.taken']) ? (v['room.taken'] as unknown[]) : [];
  const seats: number[] = Array.from({ length: input.n }, (_, k): number => (taken.includes(k) ? 1 : 0));
  const marks: Record<string, number> = {};
  const put = (name: string): void => {
    const x = v[name];
    if (typeof x === 'number' && x >= 0 && x < input.n) marks[name] = x;
  };
  put('c');
  put('best');
  return arrayViz(seats, { marks, highlight: Object.values(marks), settled: seats.flatMap((s, k) => (s === 1 ? [k] : [])) });
}

export const examinationHall = problem<In, number[]>({
  id: 'examination-hall',
  title: 'Examination Hall',
  source: restCredit(1369, 'Examination Hall', [tufPage('examination-hall', 'Examination Hall')]),
  family: 'array',
  catalogueIds: ['t1369'],
  fields: [
    { name: 'n', label: 'Seats n', hint: `A whole number from 1 to ${S(MAX_N)}: seats are numbered 0 to n - 1.` },
    { name: 'ops', label: 'Calls', hint: `One call per line: "seat" or "leave p". 1 to ${S(MAX_OPS)} calls. leave p needs someone in seat p; seat needs a free seat.`, multiline: true },
  ],
  limits: `1–${S(MAX_N)} seats and 1–${S(MAX_OPS)} calls. (The original allows 10^9 seats and 10^4 calls; a short row keeps every distance visible.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const lines = (raw['ops'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('ops', 'Enter at least one call: "seat" or "leave p", one per line.');
    if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} calls is over the limit of ${S(MAX_OPS)}.`);
    const sitting: boolean[] = Array.from({ length: n.input }, (): boolean => false);
    const ops: Op[] = [];
    for (const [i, line] of lines.entries()) {
      if (line === 'seat') {
        const c = seatByWalking(n.input, sitting);
        if (c < 0) return err('ops', `Line ${S(i + 1)}: every seat is taken, so no one else can sit down.`);
        sitting[c] = true;
        ops.push(['seat', 0]);
        continue;
      }
      const m = /^leave\s+(\d+)$/.exec(line);
      if (m === null) return err('ops', `Line ${S(i + 1)} ("${line}") should be "seat" or "leave p" with a whole number p.`);
      const p = Number(m[1]);
      if (p >= n.input) return err('ops', `Line ${S(i + 1)}: seat ${S(p)} is outside 0 to ${S(n.input - 1)}.`);
      if (sitting[p] !== true) return err('ops', `Line ${S(i + 1)}: nobody is sitting in seat ${S(p)}, so nobody can leave it.`);
      sitting[p] = false;
      ops.push(['leave', p]);
    }
    return { ok: true, input: { n: n.input, ops } };
  },
  oracle({ n, ops }) {
    const sitting: boolean[] = Array.from({ length: n }, (): boolean => false);
    const answers: number[] = [];
    for (const [name, p] of ops) {
      if (name === 'leave') {
        sitting[p] = false;
      } else {
        const c = seatByWalking(n, sitting);
        sitting[c] = true;
        answers.push(c);
      }
    }
    return answers;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: roomPic,
  brute: {
    name: 'Try every seat',
    idea: 'For each seat of the row, measure its distance to the nearest seated student, and take the seat with the largest distance (the first one on a tie). An empty room gives every seat an infinite distance, so seat 0 wins. Each call costs O(n · k) for n seats and k students, hopeless for 10^9 seats.',
    watch: ['out', 'name', 'p', 'room.taken', 'this.n', 'this.taken', 'best', 'bestDist', 'c', 'd', 'q'],
    listing: `function solve({ n, ops }) {
  const room = new ExamRoom(n);
  const out = [];
  for (const [name, p] of ops) {
    if (name === 'leave') {
      room.leave(p);
    } else {
      out.push(room.seat());
    }
  }
  return out;
}
class ExamRoom {
  constructor(n) {
    this.n = n;
    this.taken = [];
  }
  seat() {
    let best = 0;
    let bestDist = -1;
    for (let c = 0; c < this.n; c++) {
      let d = Infinity;
      for (const q of this.taken) {
        d = Math.min(d, Math.abs(c - q));
      }
      if (d > bestDist) {
        best = c;
        bestDist = d;
      }
    }
    this.taken.push(best);
    return best;
  }
  leave(p) {
    this.taken = this.taken.filter((q) => q !== p);
  }
}`,
    notes: [
      header,
      ...driver,
      ...common,
      N(16, 'Starts the list of taken seats, empty.', 'Distances are measured to these seats.', 'An unordered list of seat numbers.', 'A boolean per seat would cost memory for every seat in the row.', 'Storing only the occupied positions.'),
      N(18, 'Runs when a new student arrives.', 'It must pick the seat farthest from everyone.', 'Takes no arguments and returns the chosen seat.', 'Precomputing the next seat would break when someone leaves.', 'Answering a query that also updates the structure.'),
      N(19, 'Starts best, the chosen seat, at 0.', 'Some seat will always beat the starting distance below.', 'Replaced by the first seat that improves bestDist.', 'Starting at -1 would also work and signals "none yet".', 'A running argmax.'),
      N(20, 'Starts bestDist below every real distance.', 'The first seat looked at must become the best so far.', '-1 is less than 0, the distance of an occupied seat.', 'Starting at 0 would never pick an occupied seat but loses the first free one on a tie.', 'A sentinel for a running maximum.'),
      N(21, 'Tries every seat c from left to right.', 'Any seat may be the farthest one; going left to right settles ties on the lowest number.', 'c runs from 0 to n - 1.', 'Only gap middles and the two ends can win, which is what the faster design uses.', 'An exhaustive scan of candidates.'),
      N(22, 'Starts d, the distance to the nearest student, at Infinity.', 'With nobody seated, every seat is infinitely far from everyone.', 'Math.min below can only lower it.', 'Using n as "far" works too, but Infinity says it plainly.', 'Starting a running minimum.'),
      N(23, 'Takes each seated student q.', 'The nearest student decides the seat\'s distance.', 'for...of over the taken list.', 'Keeping taken sorted would let a binary search find the two neighbours.', 'The inner loop of a nearest-point search.'),
      N(24, 'Keeps the smaller of d and the distance from c to q.', 'Only the closest student counts.', 'Math.abs gives the distance whichever side q is on.', 'An if (Math.abs(c - q) < d) does the same.', 'Updating a running minimum.'),
      N(26, 'Checks whether seat c is farther than the best so far.', 'The rule wants the largest distance to the nearest student.', 'Strictly greater keeps the lower seat on a tie.', 'Using >= would move ties to the highest seat, against the rule.', 'Argmax with first-wins tie-breaking.'),
      N(27, 'Makes c the chosen seat.', 'It is the farthest seat found so far.', 'A plain assignment.', 'Storing both in one pair object is the same thing.', 'Updating the argmax.'),
      N(28, 'Records its distance as the one to beat.', 'Later seats must be strictly farther to replace it.', 'A plain assignment of d.', 'Recomputing it from best later would repeat work.', 'Updating the maximum value.'),
      N(31, 'Seats the student at best.', 'Later calls must measure distances to this seat too.', 'push appends; the list stays unordered.', 'Inserting in order would allow faster search.', 'Committing the choice.'),
      N(32, 'Returns the chosen seat.', 'This is seat()\'s answer.', 'best is a free seat because the room is not full.', 'Returning the distance would answer a different question.', 'The result of an argmax search.'),
      N(34, 'Runs when the student in seat p leaves.', 'Seat p must stop counting as taken.', 'Receives the seat number p.', 'Marking it empty in a per-seat array needs memory for all seats.', 'Removing an element from the structure.'),
      N(35, 'Keeps every taken seat except p.', 'Seat p is free again.', 'filter builds a new list without p.', 'splice at indexOf(p) removes it in place.', 'Deleting from an unordered list.'),
    ],
    complexity: { time: 'O(n · k) per seat', space: 'O(k)', reason: 'Each of the n seats is compared with each of the k seated students; only the k seats are stored.' },
  },
  optimal: {
    name: 'Sorted seats, scan the gaps',
    idea: 'Keep the taken seats sorted. The best free seat is either seat 0 (distance = first taken seat), the middle of a gap between two neighbours (distance = half the gap, rounded down), or seat n - 1 (distance = n - 1 - last). Scan those candidates left to right with strict improvements and insert the winner in place. O(k) per call for k students, independent of n.',
    watch: ['out', 'name', 'p', 'room.taken', 'this.n', 'this.taken', 'best', 'bestDist', 'at', 'i', 'gap', 'last'],
    listing: `function solve({ n, ops }) {
  const room = new ExamRoom(n);
  const out = [];
  for (const [name, p] of ops) {
    if (name === 'leave') {
      room.leave(p);
    } else {
      out.push(room.seat());
    }
  }
  return out;
}
class ExamRoom {
  constructor(n) {
    this.n = n;
    this.taken = [];
  }
  seat() {
    if (this.taken.length === 0) {
      this.taken.push(0);
      return 0;
    }
    let best = 0;
    let bestDist = this.taken[0];
    let at = 0;
    for (let i = 1; i < this.taken.length; i++) {
      const gap = Math.floor((this.taken[i] - this.taken[i - 1]) / 2);
      if (gap > bestDist) {
        best = this.taken[i - 1] + gap;
        bestDist = gap;
        at = i;
      }
    }
    const last = this.taken[this.taken.length - 1];
    if (this.n - 1 - last > bestDist) {
      best = this.n - 1;
      at = this.taken.length;
    }
    this.taken.splice(at, 0, best);
    return best;
  }
  leave(p) {
    this.taken.splice(this.taken.indexOf(p), 1);
  }
}`,
    notes: [
      header,
      ...driver,
      ...common,
      N(16, 'Starts the sorted list of taken seats, empty.', 'In order, a seat\'s nearest students are its two neighbours in the list.', 'Kept sorted by inserting each new seat in its place.', 'A balanced tree set plus a heap of gaps gives O(log k) calls, at much more code.', 'Keeping occupied positions in order.'),
      N(18, 'Runs when a new student arrives.', 'It must pick the seat farthest from everyone.', 'Takes no arguments and returns the chosen seat.', 'Precomputing the next seat would break when someone leaves.', 'Answering a query that also updates the structure.'),
      N(19, 'Checks whether the room is empty.', 'With nobody seated, the rule says the first student takes seat 0.', 'An empty taken list.', 'Folding this into the scan needs an Infinity distance case.', 'Handling the empty structure first.'),
      N(20, 'Seats the student at 0.', 'Seat 0 is the lowest-numbered of all equally far seats.', 'push onto the empty list keeps it sorted.', 'Choosing n - 1 would break the lowest-number tie rule.', 'The base case of an insert.'),
      N(21, 'Returns seat 0 as the answer.', 'This is the answer for an empty room.', 'Stops seat() early.', 'Falling through would compare against an empty list.', 'An early return for the empty case.'),
      N(23, 'Starts with seat 0 as the candidate.', 'The left edge is the first candidate, so it wins any later tie.', 'best = 0 is the seat at the left end of the row.', 'Leaving the edges for last would need >= and break the tie rule.', 'Seeding an argmax with the leftmost candidate.'),
      N(24, 'Sets bestDist to the distance from seat 0 to the first student.', 'Nobody sits left of the first taken seat, so seat 0 is that far from everyone.', 'taken[0] is that distance; it is 0 when seat 0 is taken.', 'Skipping this case misses rooms where everyone sits far right.', 'Scoring the left-edge candidate.'),
      N(25, 'Starts at, the insert position, at 0.', 'Seat 0 would go at the front of the sorted list.', 'at always matches best: the index where it belongs.', 'Searching for the position after choosing costs another O(k).', 'Tracking where the winner goes.'),
      N(26, 'Walks over each pair of neighbouring taken seats.', 'The best seat inside a gap is its middle.', 'i runs from 1; the pair is taken[i - 1] and taken[i].', 'Scanning every seat between them is the brute force.', 'Iterating over adjacent pairs.'),
      N(27, 'Computes gap, the best distance inside this gap.', 'The middle seat is half the gap away from both neighbours.', 'Rounded down; the lower middle wins a tie.', 'Rounding up would pick the higher middle on even gaps.', 'Scoring a gap by its midpoint.'),
      N(28, 'Checks whether this gap\'s middle is farther than the best.', 'The rule wants the largest distance.', 'Strictly greater keeps the leftmost on a tie.', '>= would prefer later, higher seats.', 'Argmax with first-wins tie-breaking.'),
      N(29, 'Chooses the middle seat of the gap.', 'It is farthest from both neighbours.', 'The left neighbour plus gap.', 'Using the right neighbour minus gap picks the higher middle.', 'Updating the argmax.'),
      N(30, 'Records gap as the distance to beat.', 'Later candidates must be strictly farther.', 'A plain assignment.', 'Recomputing it later would repeat work.', 'Updating the maximum value.'),
      N(31, 'Records that the seat goes at index i of the list.', 'It lies between taken[i - 1] and taken[i].', 'splice at i keeps the list sorted.', 'Sorting after a push costs O(k log k).', 'Remembering the insert position.'),
      N(34, 'Reads last, the highest taken seat.', 'The right-edge candidate is measured from it.', 'The final element of the sorted list.', 'Math.max over the list gives the same in O(k).', 'Reading the end of an ordered list.'),
      N(35, 'Checks whether seat n - 1 is farther than the best.', 'Nobody sits right of last, so seat n - 1 is n - 1 - last away.', 'Strictly greater, since it is the highest seat and loses ties.', 'Checking it first would wrongly win ties against lower seats.', 'Scoring the right-edge candidate last.'),
      N(36, 'Chooses the last seat, n - 1.', 'It is the farthest candidate.', 'A plain assignment.', 'Any seat left of n - 1 would be closer to last.', 'Updating the argmax.'),
      N(37, 'Records that the seat goes at the end of the list.', 'n - 1 is larger than every taken seat.', 'at = taken.length means append.', 'push would do the same, but splice below handles every case.', 'Remembering the insert position.'),
      N(39, 'Inserts the chosen seat at position at.', 'The list stays sorted for the next call.', 'splice(at, 0, best) inserts without removing anything.', 'push then sort works but costs more.', 'Ordered insertion into an array.'),
      N(40, 'Returns the chosen seat.', 'This is seat()\'s answer.', 'best is free because the room is not full.', 'Returning the distance would answer a different question.', 'The result of an argmax search.'),
      N(42, 'Runs when the student in seat p leaves.', 'Seat p must leave the sorted list.', 'Receives the seat number p.', 'Marking it in a per-seat array needs memory for all seats.', 'Removing an element from the structure.'),
      N(43, 'Removes p from the sorted list.', 'The two neighbours of p now face each other across a wider gap.', 'indexOf finds p; splice removes one element there.', 'A binary search would find p in O(log k), but splice is O(k) anyway.', 'Deleting from an ordered list.'),
    ],
    complexity: { time: 'O(k) per call', space: 'O(k)', reason: 'seat scans the k taken seats once and inserts in O(k); leave finds and removes in O(k). Nothing depends on n.' },
  },
  teaching: {
    statement: 'An exam hall has n seats in one row, numbered 0 to n - 1. Design a class ExamRoom: the constructor takes n; seat() seats a new student in the seat whose distance to the nearest seated student is as large as possible, taking the lowest seat number on a tie (seat 0 if the hall is empty), and returns that seat; leave(p) frees seat p, which is guaranteed to be occupied. Here the calls come as a script, seat() is only called while a seat is free, and the output is the list of seats chosen.',
    inputFormat: 'n: the number of seats. ops: one call per line, "seat" or "leave p".',
    outputFormat: 'The seats returned by the seat calls, in order.',
    intuition: 'Between two seated students, the best place is the middle of the gap. At the two ends, the best place is the end seat itself. So only k + 1 candidates matter, and with the seats kept sorted they can be scanned in one pass.',
    bruteForce: 'Measure every seat\'s distance to every student and take the largest: O(n · k) per call, impossible with 10^9 seats.',
    optimal: 'Keep taken seats sorted; compare the left edge, every gap middle and the right edge, with strict comparisons so ties stay on the lowest seat: O(k) per call. A tree set plus a priority queue of gaps brings this to O(log k).',
    edgeCases: ['n = 1: the only seat is 0, before and after its student leaves.', 'An empty hall always gives seat 0.', 'Ties between two gap middles go to the lower seat.', 'After the student in seat 0 leaves, seat 0 becomes a candidate again through the left edge.'],
    mistakes: ['Forgetting the edges: the first and last seats are measured from one neighbour only.', 'Breaking ties toward the higher seat by using >= or checking the right edge first.', 'Rounding the gap middle up instead of down.', 'Using an array of n flags when n can be 10^9.'],
    hints: ['Between two seated students at a and b, which seat is farthest from both?', 'What about the seats left of the first student and right of the last?', 'In which order should you compare candidates so ties go to the smallest seat?'],
    interview: 'Clarify the tie rule and the empty-room case. Present the sorted-list scan (O(k) per call), then the O(log k) design: a tree set of seats plus a priority queue of gaps ordered by (distance desc, start asc), with lazy deletion of gaps broken by a leave.',
  },
  examples: [
    { name: 'Edges, middles and a leave', raw: { n: '10', ops: 'seat\nseat\nseat\nseat\nleave 0\nseat\nseat' }, why: 'Uses the empty case, the right edge, gap middles, a tie between gaps and the left edge after seat 0 is freed.' },
    { name: 'One seat', raw: { n: '1', ops: 'seat\nleave 0\nseat' }, why: 'The smallest hall: the only seat is taken, freed and taken again.' },
    { name: 'Tie between two gaps', raw: { n: '6', ops: 'seat\nseat\nseat\nseat' }, why: 'After 0, 5 and 2, seats 1 and 3 are equally far from everyone; the lower one, 1, wins.' },
    { name: 'Everyone sits on the right', raw: { n: '8', ops: 'seat\nseat\nleave 0\nseat\nseat' }, why: 'With only seat 7 taken, seat 0 is 7 away; later the middle of the remaining gap wins.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? randInt(rand, 1, 2) : randInt(rand, 3, MAX_N);
    const count = randInt(rand, 1, MAX_OPS);
    const sitting: boolean[] = Array.from({ length: n }, (): boolean => false);
    const lines: string[] = [];
    for (let i = 0; i < count; i++) {
      const occupied = sitting.flatMap((s, k) => (s ? [k] : []));
      const full = occupied.length === n;
      if (occupied.length > 0 && (full || rand() < 0.3)) {
        const p = occupied[randInt(rand, 0, occupied.length - 1)] ?? 0;
        sitting[p] = false;
        lines.push(`leave ${S(p)}`);
      } else {
        const c = seatByWalking(n, sitting);
        sitting[c] = true;
        lines.push('seat');
      }
    }
    return { n: S(n), ops: lines.join('\n') };
  },
});
