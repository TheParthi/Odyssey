import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly doors: number[];
  readonly k: number;
}

const MAX_N = 8;
const MAX_K = 10;

const header = solveNote(
  'counts the houses on a circular street using only the street\'s door and move operations, given that there are at most k houses',
  'doors (the hidden starting door states, used only to build the street) and k',
  'A plain function drives the street; the Street class stands in for the object the platform would give you.',
  'Measuring a loop you can only walk: the length of a cycle, a ring buffer or a circular route.',
);

const BASE = `class Street {
  constructor(doors) {
    this.doors = doors.slice();
    this.at = 0;
  }
  isDoorOpen() {
    return this.doors[this.at] === 1;
  }
  openDoor() {
    this.doors[this.at] = 1;
  }
  closeDoor() {
    this.doors[this.at] = 0;
  }
  moveRight() {
    this.at = (this.at + 1) % this.doors.length;
  }`;

const LEFT = `
  moveLeft() {
    this.at = (this.at + this.doors.length - 1) % this.doors.length;
  }`;

/** Notes for the Street class; `c` is the line of `class Street {`. */
function streetNotes(c: number, withLeft: boolean): LineNote[] {
  const notes = [
    N(c, 'Declares Street, the stand-in for the hidden circular street.', 'The real problem only lets you use these operations; the door list lives inside this class.', 'The class is defined when the listing loads, before solve is called.', 'A closure over the doors and a position would hide them just as well.', 'Simulating an API whose internals the caller must not see.'),
    N(c + 1, 'Builds the street from the starting door states.', 'The street must remember the doors and where you stand between calls.', 'The constructor runs once, when solve says new Street(doors).', 'Passing the doors to solve directly would let it cheat with doors.length.', 'Setting up a simulated environment.'),
    N(c + 2, 'Stores a private copy of the door states.', 'Opening and closing doors changes them; the input should stay as it was.', 'slice copies the list: 1 is an open door, 0 a closed one.', 'Booleans would read as well; 0 and 1 match the input format.', 'Keeping the hidden state of a simulated API.'),
    N(c + 3, 'Places you in front of house 0.', 'Every operation acts on the house you are standing at.', 'at is an index into the door list.', 'Starting at a random house would change nothing about the count.', 'A cursor over a circular structure.'),
    N(c + 5, 'Declares isDoorOpen, which reports the current door.', 'Looking at doors is the only way to learn anything about the street.', 'It reads the door at the current position.', 'Returning the whole door list would break the rules of the problem.', 'A read-only query on a simulated API.'),
    N(c + 6, 'Answers whether the door in front of you is open.', 'The caller uses open doors as markers.', 'Compares the stored state with 1.', 'Returning the raw 0 or 1 would also work as a truthy value.', 'Reporting one piece of hidden state.'),
    N(c + 8, 'Declares openDoor, which opens the current door.', 'Opening a door leaves a marker that can be recognised later.', 'It changes the door at the current position only.', 'A toggle method would make the caller track the old state.', 'A write operation on a simulated API.'),
    N(c + 9, 'Sets the current door to open.', 'This door now differs from every closed one.', 'The stored state becomes 1.', 'Writing true would need isDoorOpen to change too.', 'Changing one piece of hidden state.'),
    N(c + 11, 'Declares closeDoor, which closes the current door.', 'Closing every door wipes out the unknown starting pattern.', 'It changes the door at the current position only.', 'A toggle method would make the caller track the old state.', 'A write operation on a simulated API.'),
    N(c + 12, 'Sets the current door to closed.', 'A closed door is the "nothing here" state.', 'The stored state becomes 0.', 'Writing false would need isDoorOpen to change too.', 'Changing one piece of hidden state.'),
    N(c + 14, 'Declares moveRight, which steps to the next house.', 'Walking is how the caller explores the street.', 'It moves the position forward by one house.', 'A move(steps) method would hide the step-by-step walk.', 'Moving a cursor on a ring.'),
    N(c + 15, 'Moves one house to the right, wrapping round after the last house.', 'The street is a circle, so after the last house comes house 0 again.', 'Adding one and taking the remainder by the number of houses wraps the index.', 'An if that resets to 0 at the end says the same thing.', 'Advancing an index around a circular array.'),
  ];
  if (withLeft) {
    notes.push(
      N(c + 17, 'Declares moveLeft, which steps to the previous house.', 'The brute force walks back home after each look.', 'It moves the position back by one house.', 'Walking right n - 1 times would do the same, but n is unknown.', 'Moving a cursor on a ring.'),
      N(c + 18, 'Moves one house to the left, wrapping round before house 0.', 'Before house 0 comes the last house on a circle.', 'Adding the length before subtracting one keeps the remainder non-negative.', 'Writing (at - 1) % length would give -1 at house 0 in JavaScript.', 'Moving an index backwards around a circular array.'),
    );
  }
  return notes;
}

function picture(v: Vars, input: In): Viz {
  const doors = Array.isArray(v['street.doors']) ? (v['street.doors'] as number[]) : Array.isArray(v['this.doors']) ? (v['this.doors'] as number[]) : input.doors;
  const atRaw = typeof v['street.at'] === 'number' ? v['street.at'] : v['this.at'];
  const at = typeof atRaw === 'number' ? atRaw : 0;
  const open = doors.flatMap((d, idx) => (d === 1 ? [idx] : []));
  return arrayViz(doors, { marks: { you: at }, highlight: [at], settled: open });
}

export const countHousesInACircularStreet = problem<In, number>({
  id: 'count-houses-in-a-circular-street',
  title: 'Count Houses in a Circular Street',
  source: restCredit(637, 'Count Houses in a Circular Street', [
    tufPage('count-houses-in-a-circular-street', 'Count Houses in a Circular Street'),
    doocs(2728, 'Count Houses in a Circular Street'),
    leetcode('count-houses-in-a-circular-street', 2728, 'Count Houses in a Circular Street'),
  ]),
  family: 'array',
  catalogueIds: ['t0637'],
  fields: [
    { name: 'doors', label: 'Hidden doors', hint: '1 to 8 values, 1 for an open door and 0 for a closed one, separated by commas. You start at the first house. Your code only sees them through the street\'s operations.' },
    { name: 'k', label: 'Upper bound k', hint: 'A whole number from 1 to 10, at least the number of houses.' },
  ],
  limits: '1–8 houses; k from the number of houses up to 10. (The original allows k up to 1000; a short street keeps every move visible.)',
  parse(raw): Parsed<In> {
    const doors = intList(raw['doors'], 'doors', { min: 1, max: MAX_N, lo: 0, hi: 1 });
    if (!doors.ok) return doors;
    const k = intValue(raw['k'], 'k', 1, MAX_K);
    if (!k.ok) return k;
    if (k.input < doors.input.length) return err('k', `k must be at least the number of houses (${S(doors.input.length)}); ${S(k.input)} is smaller.`);
    return { ok: true, input: { doors: doors.input, k: k.input } };
  },
  oracle({ doors }) {
    return doors.length;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Close every door, then test each guess d',
    idea: 'First walk k houses to the right closing every door, so the only open door will be the one you open at home. Then, for each guess d = 1, 2, …, walk d houses right, look at the door, and walk d houses back. The first d that lands on the open home door is the number of houses. Every guess walks there and back, so the total walking grows with the square of n.',
    watch: ['step', 'd', 's', 'open', 'street.doors', 'street.at', 'this.doors', 'this.at'],
    listing: `function solve({ doors, k }) {
  const street = new Street(doors);
  for (let step = 0; step < k; step++) {
    street.closeDoor();
    street.moveRight();
  }
  street.openDoor();
  for (let d = 1; d <= k; d++) {
    for (let s = 0; s < d; s++) {
      street.moveRight();
    }
    const open = street.isDoorOpen();
    for (let s = 0; s < d; s++) {
      street.moveLeft();
    }
    if (open) {
      return d;
    }
  }
}
${BASE}${LEFT}
}`,
    notes: [
      header,
      N(2, 'Creates the street you will walk.', 'In the real problem the platform supplies this object; here the class plays that part.', 'new runs the Street constructor with the hidden doors.', 'Calling global functions would hide where the position is kept.', 'Setting up a simulated environment before using it.'),
      N(3, 'Repeats k times: close the door here, then step right.', 'k is at least the number of houses, so k steps pass every house at least once.', 'step counts from 0 to k - 1.', 'Stopping earlier is impossible: n is not known yet.', 'Sweeping a ring with a known upper bound on its size.'),
      N(4, 'Closes the door of the current house.', 'After the sweep every door is closed, whatever the starting pattern was.', 'A door already closed simply stays closed.', 'Checking isDoorOpen first would only add a call.', 'Resetting hidden state to a known value.'),
      N(5, 'Steps one house to the right.', 'The next pass closes the next door.', 'The street wraps round after the last house.', 'Moving left works just as well for the sweep.', 'Advancing around a ring.'),
      N(7, 'Opens the door of the house you now stand at.', 'It becomes the one open door on the street: a marker for "home".', 'After k steps you are at some house; that house is home now.', 'Any one marked house works; it does not have to be house 0.', 'Placing a unique marker on a ring.'),
      N(8, 'Tries each guess d for the number of houses, from 1 up.', 'The smallest d that brings you back to the marker is the answer.', 'd runs from 1 to k; the answer is found by d = n.', 'Trying guesses from k downwards would find a multiple of n, not n.', 'Testing candidate answers in increasing order.'),
      N(9, 'Walks d houses to the right.', 'After d steps you are back home exactly when d is a multiple of n.', 's counts the steps of this walk.', 'A single long walk is the optimal version.', 'Moving a fixed distance on a ring.'),
      N(10, 'Steps one house to the right.', 'Part of the d-step walk of this guess.', 'The street wraps round after the last house.', 'Nothing faster exists in this API: moves are one house at a time.', 'Advancing around a ring.'),
      N(12, 'Looks at the door where the walk ended.', 'Only the home door is open, so open means you are home.', 'isDoorOpen reports the current door.', 'Comparing positions directly is impossible: positions are hidden.', 'Reading a marker after a walk.'),
      N(13, 'Walks the same d houses back to the left.', 'Every guess must start from home.', 's counts the steps back.', 'Leaving the position where it is would need different arithmetic for later guesses.', 'Undoing a walk to restore a starting point.'),
      N(14, 'Steps one house to the left.', 'Part of the walk back home.', 'The street wraps round before house 0.', 'Walking right n - d steps is impossible: n is unknown.', 'Moving backwards around a ring.'),
      N(16, 'Checks whether the walk had landed on the open door.', 'The first guess that lands on the marker is the number of houses.', 'open was read before walking back.', 'Reading the door after walking back would always see the home door.', 'Accepting the first candidate that passes.'),
      N(17, 'Returns d, the number of houses.', 'Smaller guesses all landed on closed doors, so d is the smallest loop length.', 'The loop is certain to stop here by d = n, since n ≤ k.', 'Returning after the loop is never needed for valid input.', 'The end of a search over candidate answers.'),
      ...streetNotes(21, true),
    ],
    complexity: { time: 'O(k + n²)', space: 'O(1)', reason: 'The sweep takes k moves; guess d costs 2d moves, and guesses 1 to n add up to about n² moves.' },
  },
  optimal: {
    name: 'Close every door, mark home, walk until the mark',
    idea: 'Walk k houses closing every door, so the street is all closed. Open the door where you stand as a marker. Then walk right, counting houses, until you see an open door: that is the marker, and the count is the number of houses.',
    watch: ['step', 'count', 'open', 'street.doors', 'street.at', 'this.doors', 'this.at'],
    listing: `function solve({ doors, k }) {
  const street = new Street(doors);
  for (let step = 0; step < k; step++) {
    street.closeDoor();
    street.moveRight();
  }
  street.openDoor();
  street.moveRight();
  let count = 1;
  let open = street.isDoorOpen();
  while (!open) {
    count++;
    street.moveRight();
    open = street.isDoorOpen();
  }
  return count;
}
${BASE}
}`,
    notes: [
      header,
      N(2, 'Creates the street you will walk.', 'In the real problem the platform supplies this object; here the class plays that part.', 'new runs the Street constructor with the hidden doors.', 'Calling global functions would hide where the position is kept.', 'Setting up a simulated environment before using it.'),
      N(3, 'Repeats k times: close the door here, then step right.', 'k is at least the number of houses, so k steps pass every house at least once.', 'step counts from 0 to k - 1.', 'Stopping earlier is impossible: n is not known yet.', 'Sweeping a ring with a known upper bound on its size.'),
      N(4, 'Closes the door of the current house.', 'After the sweep every door is closed, whatever the starting pattern was.', 'A door already closed simply stays closed.', 'Checking isDoorOpen first would only add a call.', 'Resetting hidden state to a known value.'),
      N(5, 'Steps one house to the right.', 'The next pass closes the next door.', 'The street wraps round after the last house.', 'Moving left works just as well for the sweep.', 'Advancing around a ring.'),
      N(7, 'Opens the door of the house you now stand at.', 'It becomes the one open door on the street: a marker for "home".', 'After k steps you are at some house; that house is home now.', 'Any one marked house works; it does not have to be house 0.', 'Placing a unique marker on a ring.'),
      N(8, 'Takes the first step away from home.', 'The count starts from the first move, so home itself is not mistaken for the end.', 'The street wraps round; with one house you are home again at once.', 'Checking the door before moving would see the marker immediately.', 'Leaving the starting point of a loop walk.'),
      N(9, 'Counts that one step, count = 1.', 'Each step to a new house adds one house to the count.', 'count holds the steps taken so far.', 'Starting at 0 and adding after the loop works but reads worse.', 'Counting the length of a walk.'),
      N(10, 'Looks at the door after the first step.', 'An open door means you are already home, which happens only on a one-house street.', 'isDoorOpen reports the current door.', 'Calling it inside the while condition would hide a method call in a test.', 'Reading a marker after a move.'),
      N(11, 'Keeps walking while the door in front is closed.', 'Every door but the home door is closed, so a closed door means "not home yet".', 'The open flag from the last look is the condition.', 'Walking a fixed k steps and counting would overshoot n.', 'Walking a ring until a marker reappears.'),
      N(12, 'Counts one more house.', 'The next step will reach a house not counted yet.', 'count grows by one.', 'Counting after the move instead needs the starting value changed to 0.', 'Counting the length of a walk.'),
      N(13, 'Steps one house to the right.', 'The walk continues around the circle.', 'The street wraps round after the last house.', 'Moving left would work too, if every move went left.', 'Advancing around a ring.'),
      N(14, 'Looks at the door where you now stand.', 'An open door here is the home marker: the loop is complete.', 'isDoorOpen reports the current door.', 'Comparing positions directly is impossible: positions are hidden.', 'Reading a marker after a move.'),
      N(16, 'Returns the number of houses.', 'You took count steps to go once around and return to the marker.', 'count equals n, the size of the circle.', 'Returning k would only be the upper bound, not the real size.', 'The end of a walk around a cycle.'),
      ...streetNotes(18, false),
    ],
    complexity: { time: 'O(k)', space: 'O(1)', reason: 'k moves close every door and at most n ≤ k more moves find the marker; only a counter and a flag are kept.' },
  },
  teaching: {
    statement: 'Some houses stand around a circular street, and you stand in front of one of them. You cannot see how many there are. You can only open or close the door in front of you, ask whether it is open, and move one house to the right or to the left. The doors start in an unknown mix of open and closed. You are told a number k that is at least the number of houses. Return the number of houses.',
    inputFormat: 'doors: the hidden starting state of each door (1 open, 0 closed), with you at the first one; used only to build the street. k: the upper bound.',
    outputFormat: 'One number: how many houses the street has.',
    intuition: 'The starting doors are noise. Walk k houses closing every door so they are all closed, then open just one as a marker. Walking right, the first open door you meet is the marker again, and the steps taken are the number of houses.',
    bruteForce: 'After the same reset, test each guess d by walking d right, looking, and walking d back: O(k + n²) moves.',
    optimal: 'Reset, mark home, then one walk to the right until the marker reappears: O(k) moves and O(1) memory.',
    edgeCases: ['One house → after the first step you are already back at the open door: answer 1.', 'k equals the number of houses → the sweep passes every house exactly once.', 'All doors start open, or all closed → the sweep makes them all closed either way.', 'k much larger than n → the sweep goes round several times, which is harmless.'],
    mistakes: ['Skipping the reset and using a starting open door as the marker, which may not be unique.', 'Checking the door before the first move, which sees the marker at once and answers 0.', 'Sweeping fewer than k houses, so some doors are never closed.'],
    hints: ['The doors start in an unknown pattern. How can you make them all the same first?', 'Once every door is closed, how can one open door tell you when you have gone all the way round?'],
    interview: 'Point out that k is what makes the reset possible: without an upper bound you could not know when every door is closed. Then mark, walk and count. Mention the follow-up where doors cannot be reset, which needs a different trick.',
  },
  examples: [
    { name: 'Mixed doors', raw: { doors: '1, 0, 1, 1, 0', k: '7' }, why: 'Several doors start open; after the reset only the marker is open and the walk counts 5 houses.' },
    { name: 'k equals n', raw: { doors: '0, 0, 0', k: '3' }, why: 'The sweep passes each house exactly once: answer 3.' },
    { name: 'One house', raw: { doors: '1', k: '4' }, why: 'The first step brings you straight back to the open marker: answer 1.' },
    { name: 'Repeating pattern', raw: { doors: '0, 1, 0, 1', k: '10' }, why: 'The starting pattern repeats every two houses, which would fool a walk that trusted the old doors; the answer is 4.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const k = randInt(rand, n, MAX_K);
    const doors = Array.from({ length: n }, () => (rand() < 0.5 ? 1 : 0));
    return { doors: doors.join(', '), k: S(k) };
  },
});
