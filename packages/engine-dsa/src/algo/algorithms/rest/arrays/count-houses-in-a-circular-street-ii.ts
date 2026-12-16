import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly doors: number[];
  readonly k: number;
}

const MAX_N = 8;
const MAX_K = 10;

const header = solveNote(
  'counts the houses on a circular street using only the door check, door close and move-right operations, given at most k houses and at least one open door',
  'doors (the hidden starting door states, used only to build the street) and k',
  'A plain function drives the street; the Street class stands in for the object the platform would give you.',
  'Measuring a loop you can only walk forwards, when the only marks you can make are ones that erase information.',
);

const BASE = `class Street {
  constructor(doors) {
    this.doors = doors.slice();
    this.at = 0;
  }
  isDoorOpen() {
    return this.doors[this.at] === 1;
  }
  closeDoor() {
    this.doors[this.at] = 0;
  }
  moveRight() {
    this.at = (this.at + 1) % this.doors.length;
  }
}`;

/** Notes for the Street class; `c` is the line of `class Street {`. */
function streetNotes(c: number): LineNote[] {
  return [
    N(c, 'Declares Street, the stand-in for the hidden circular street.', 'The real problem only lets you use these three operations; the door list lives inside this class.', 'The class is defined when the listing loads, before solve is called.', 'A closure over the doors and a position would hide them just as well.', 'Simulating an API whose internals the caller must not see.'),
    N(c + 1, 'Builds the street from the starting door states.', 'The street must remember the doors and where you stand between calls.', 'The constructor runs once, when solve says new Street(doors).', 'Passing the doors to solve directly would let it cheat with doors.length.', 'Setting up a simulated environment.'),
    N(c + 2, 'Stores a private copy of the door states.', 'Closing doors changes them; the input should stay as it was.', 'slice copies the list: 1 is an open door, 0 a closed one.', 'Booleans would read as well; 0 and 1 match the input format.', 'Keeping the hidden state of a simulated API.'),
    N(c + 3, 'Places you in front of house 0.', 'Every operation acts on the house you are standing at.', 'at is an index into the door list.', 'Starting at a random house would change nothing about the count.', 'A cursor over a circular structure.'),
    N(c + 5, 'Declares isDoorOpen, which reports the current door.', 'Looking at doors is the only way to learn anything about the street.', 'It reads the door at the current position.', 'Returning the whole door list would break the rules of the problem.', 'A read-only query on a simulated API.'),
    N(c + 6, 'Answers whether the door in front of you is open.', 'The caller uses open doors as markers.', 'Compares the stored state with 1.', 'Returning the raw 0 or 1 would also work as a truthy value.', 'Reporting one piece of hidden state.'),
    N(c + 8, 'Declares closeDoor, which closes the current door.', 'Closing is the only change you may make, and it can never be undone.', 'It changes the door at the current position only.', 'There is no openDoor in this version, unlike part I.', 'A write operation on a simulated API.'),
    N(c + 9, 'Sets the current door to closed.', 'A closed door no longer stands out from the others.', 'The stored state becomes 0.', 'Writing false would need isDoorOpen to change too.', 'Changing one piece of hidden state.'),
    N(c + 11, 'Declares moveRight, which steps to the next house.', 'Walking right is the only way to explore the street here.', 'It moves the position forward by one house.', 'A move(steps) method would hide the step-by-step walk.', 'Moving a cursor on a ring.'),
    N(c + 12, 'Moves one house to the right, wrapping round after the last house.', 'The street is a circle, so after the last house comes house 0 again.', 'Adding one and taking the remainder by the number of houses wraps the index.', 'An if that resets to 0 at the end says the same thing.', 'Advancing an index around a circular array.'),
  ];
}

function picture(v: Vars, input: In): Viz {
  const doors = Array.isArray(v['street.doors']) ? (v['street.doors'] as number[]) : Array.isArray(v['this.doors']) ? (v['this.doors'] as number[]) : input.doors;
  const atRaw = typeof v['street.at'] === 'number' ? v['street.at'] : v['this.at'];
  const at = typeof atRaw === 'number' ? atRaw : 0;
  const open = doors.flatMap((d, idx) => (d === 1 ? [idx] : []));
  return arrayViz(doors, { marks: { you: at }, highlight: [at], settled: open });
}

const FIND = [
  N(2, 'Creates the street you will walk.', 'In the real problem the platform supplies this object; here the class plays that part.', 'new runs the Street constructor with the hidden doors.', 'Calling global functions would hide where the position is kept.', 'Setting up a simulated environment before using it.'),
  N(3, 'Looks at the door you start in front of.', 'The walk needs to start at an open door, which becomes the marker.', 'isDoorOpen reports the current door.', 'Calling it inside the while condition would hide a method call in a test.', 'Reading the state before a search loop.'),
  N(4, 'Keeps walking while the door in front is closed.', 'At least one door is open, so this stops within n - 1 moves.', 'The open flag from the last look is the condition.', 'Skipping this search breaks the count when the starting door is closed.', 'Searching a ring for the first marked spot.'),
  N(5, 'Steps one house to the right.', 'The next door may be the open one.', 'The street wraps round after the last house.', 'There is no other way to move in this version.', 'Advancing around a ring.'),
  N(6, 'Looks at the door where you now stand.', 'An open door ends the search; you are now at the marker.', 'isDoorOpen reports the current door.', 'Counting these moves is pointless: the start is not special.', 'Reading a marker after a move.'),
];

export const countHousesInACircularStreetII = problem<In, number>({
  id: 'count-houses-in-a-circular-street-ii',
  title: 'Count Houses in a Circular Street II',
  source: restCredit(862, 'Count Houses in a Circular Street II', [
    tufPage('count-houses-in-a-circular-street-ii', 'Count Houses in a Circular Street II'),
    doocs(2753, 'Count Houses in a Circular Street II'),
    leetcode('count-houses-in-a-circular-street-ii', 2753, 'Count Houses in a Circular Street II'),
  ]),
  family: 'array',
  catalogueIds: ['t0862'],
  fields: [
    { name: 'doors', label: 'Hidden doors', hint: '1 to 8 values, 1 for an open door and 0 for a closed one, separated by commas; at least one must be 1. You start at the first house. Your code only sees them through the street\'s operations.' },
    { name: 'k', label: 'Upper bound k', hint: 'A whole number from 1 to 10, at least the number of houses.' },
  ],
  limits: '1–8 houses with at least one open door; k from the number of houses up to 10. (The original allows k up to 100,000; a short street keeps every move visible.)',
  parse(raw): Parsed<In> {
    const doors = intList(raw['doors'], 'doors', { min: 1, max: MAX_N, lo: 0, hi: 1 });
    if (!doors.ok) return doors;
    if (!doors.input.includes(1)) return err('doors', 'At least one door must start open (a 1); the problem guarantees it.');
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
    name: 'Write down the whole walk, then read it back',
    idea: 'Move right until you face an open door; that is home. Then take k more steps, and at each one write down whether the door was open, closing it if so. Afterwards read the notes: the last step that saw an open door is the step that came back home, so its number is the count. It works, but keeps a note for every one of the k steps.',
    watch: ['open', 'step', 'seen', 'answer', 'street.doors', 'street.at', 'this.doors', 'this.at'],
    listing: `function solve({ doors, k }) {
  const street = new Street(doors);
  let open = street.isDoorOpen();
  while (!open) {
    street.moveRight();
    open = street.isDoorOpen();
  }
  const seen = [];
  for (let step = 1; step <= k; step++) {
    street.moveRight();
    open = street.isDoorOpen();
    seen.push(open);
    if (open) {
      street.closeDoor();
    }
  }
  let answer = 0;
  for (let step = 1; step <= k; step++) {
    if (seen[step - 1]) {
      answer = step;
    }
  }
  return answer;
}
${BASE}`,
    notes: [
      header,
      ...FIND,
      N(8, 'Starts an empty notebook of what each step saw.', 'The brute force decides only after the whole walk.', 'seen[step - 1] will say whether step number step met an open door.', 'Keeping only the latest open step is the optimal version.', 'Recording observations to analyse later.'),
      N(9, 'Takes k steps away from home, numbered 1 to k.', 'Since n ≤ k, the walk passes home again at step n.', 'step is the distance walked from home so far.', 'Fewer than k steps could stop before getting home.', 'Walking a ring with a known upper bound on its size.'),
      N(10, 'Steps one house to the right.', 'Each step reaches the house step places after home.', 'The street wraps round after the last house.', 'There is no other way to move in this version.', 'Advancing around a ring.'),
      N(11, 'Looks at the door where you now stand.', 'Only the first lap can still show open doors.', 'isDoorOpen reports the current door.', 'Reading it twice would only repeat a call.', 'Reading the state after a move.'),
      N(12, 'Writes down whether this step saw an open door.', 'The notes are read back after the walk.', 'push appends true or false for this step.', 'Storing only the step numbers of open doors would save some memory.', 'Recording observations to analyse later.'),
      N(13, 'Checks whether this door is open.', 'An open door must be closed so a later lap does not see it again.', 'Uses the value just read.', 'Not closing it would let every lap repeat the same open doors.', 'Acting on a reading.'),
      N(14, 'Closes the door you are standing at.', 'After the first lap only home could still be open, and home is closed when reached at step n.', 'closeDoor changes the current door only.', 'There is no way to mark a door except closing it.', 'Consuming a marker so it is seen once.'),
      N(17, 'Starts the answer at 0.', 'It will become the last step number that saw an open door.', 'Some step always sees home, so 0 never survives.', 'Starting at -1 would make a mistake easier to spot.', 'A running "latest match" value.'),
      N(18, 'Reads the notes from step 1 to step k.', 'The last open sighting is wanted, so every note is read.', 'step runs over the same numbers as the walk.', 'Reading from the end and stopping at the first open note is faster.', 'Scanning a record for its last match.'),
      N(19, 'Checks whether step number step saw an open door.', 'Every open sighting is a candidate for the last one.', 'seen is zero-based, so step - 1 is its slot.', 'Using seen[step] would be off by one.', 'Testing a recorded observation.'),
      N(20, 'Records step as the latest open sighting so far.', 'Later open sightings overwrite earlier ones.', 'answer is simply overwritten.', 'Collecting all of them would answer a different question.', 'Keeping the last match of a scan.'),
      N(23, 'Returns the number of houses.', 'The last open door seen was home, reached after exactly n steps; every later door was already closed.', 'answer equals n.', 'Returning k would only be the upper bound.', 'The end of a search for the last match.'),
      ...streetNotes(25),
    ],
    complexity: { time: 'O(k)', space: 'O(k)', reason: 'At most n - 1 moves find home, then k moves and k reads of the notes; the notebook holds k entries.' },
  },
  optimal: {
    name: 'Stand at an open door, walk k steps closing open doors, keep the last',
    idea: 'Move right until you face an open door: call it home. Then take k steps. Each time the door in front is open, remember the current step number and close the door. Home stays open until you come back to it at step n, and by then every other door has been closed, so no later step finds an open door. The last remembered step is n.',
    watch: ['open', 'step', 'answer', 'street.doors', 'street.at', 'this.doors', 'this.at'],
    listing: `function solve({ doors, k }) {
  const street = new Street(doors);
  let open = street.isDoorOpen();
  while (!open) {
    street.moveRight();
    open = street.isDoorOpen();
  }
  let answer = 0;
  for (let step = 1; step <= k; step++) {
    street.moveRight();
    open = street.isDoorOpen();
    if (open) {
      answer = step;
      street.closeDoor();
    }
  }
  return answer;
}
${BASE}`,
    notes: [
      header,
      ...FIND,
      N(8, 'Starts the answer at 0.', 'It will hold the step number of the latest open door met.', 'Home is always met by step n ≤ k, so 0 never survives.', 'Starting at -1 would make a mistake easier to spot.', 'A running "latest match" value.'),
      N(9, 'Takes k steps away from home, numbered 1 to k.', 'Since n ≤ k, the walk passes home again at step n.', 'step is the distance walked from home so far.', 'Stopping at the first open door would stop at a non-home door.', 'Walking a ring with a known upper bound on its size.'),
      N(10, 'Steps one house to the right.', 'Each step reaches the house step places after home.', 'The street wraps round after the last house.', 'There is no other way to move in this version.', 'Advancing around a ring.'),
      N(11, 'Looks at the door where you now stand.', 'Only open doors change the answer.', 'isDoorOpen reports the current door.', 'Calling it inside the if would hide a method call in a test.', 'Reading the state after a move.'),
      N(12, 'Checks whether this door is open.', 'An open door may be home, so its step number is a candidate.', 'Uses the value just read.', 'Checking only for home is impossible: houses look alike.', 'Acting on a reading.'),
      N(13, 'Remembers this step number as the latest open sighting.', 'The last open door met is home, at step n.', 'answer is simply overwritten.', 'Keeping a list of sightings is the brute force.', 'Keeping the last match of a scan.'),
      N(14, 'Closes the door you are standing at.', 'Each open door is counted once; on later laps everything is closed.', 'closeDoor changes the current door only.', 'Leaving doors open would let later laps raise the answer past n.', 'Consuming a marker so it is seen once.'),
      N(17, 'Returns the number of houses.', 'Home was the last open door met, after exactly n steps.', 'answer equals n.', 'Returning k would only be the upper bound.', 'The end of a walk around a cycle.'),
      ...streetNotes(19),
    ],
    complexity: { time: 'O(k)', space: 'O(1)', reason: 'At most n - 1 moves find home and k more moves finish the walk; only the answer and a flag are kept.' },
  },
  teaching: {
    statement: 'Houses stand around a circular street and you stand in front of one of them. You cannot see how many there are. You may only ask whether the door in front of you is open, close it, and move one house to the right; there is no way to open a door. At least one door starts open, and you are told a number k that is at least the number of houses. Return the number of houses.',
    inputFormat: 'doors: the hidden starting state of each door (1 open, 0 closed), with you at the first one and at least one 1; used only to build the street. k: the upper bound.',
    outputFormat: 'One number: how many houses the street has.',
    intuition: 'Stand at an open door and call it home. Walking right, you meet each house in order; close every open door you meet and remember its distance. Home is the one open door you meet only after a full lap, at distance n. After that all doors are closed, so nothing changes the remembered distance again.',
    bruteForce: 'Write down what every one of the k steps saw, then read the notes for the last open sighting: O(k) time and O(k) memory.',
    optimal: 'Keep only the latest open sighting while walking: O(k) time and O(1) memory.',
    edgeCases: [
      'One house → the first step comes straight back to the open home door: answer 1.',
      'The starting door is closed → first walk to an open door; the start is not special.',
      'All doors open → each step meets an open door until home, so the answer grows by one each step until n.',
      'k equal to the number of houses → the walk ends exactly at home.',
    ],
    mistakes: [
      'Starting the count at a closed door, so the walk has no reliable home.',
      'Stopping at the first open door met, which may be any open house, not home.',
      'Forgetting to close open doors, so later laps keep raising the answer past n.',
    ],
    hints: [
      'You cannot open doors. Which door could serve as a marker anyway?',
      'If you close every open door you pass, which open door is the last one you can still meet?',
    ],
    interview: 'Point out that without openDoor you cannot create a marker, so you borrow an existing open door. Explain why closing the doors you pass leaves home as the last open door you meet, at distance n, and why k bounds the walk. Compare with part I, where you reset and then mark.',
  },
  examples: [
    { name: 'Start at a closed door', raw: { doors: '0, 0, 1, 0, 1', k: '6' }, why: 'You first walk to the open door at house 2; the walk then meets house 4 at step 2 and home at step 5: answer 5.' },
    { name: 'Every door open', raw: { doors: '1, 1, 1, 1', k: '10' }, why: 'Steps 1 to 4 all meet open doors, the last at home; steps 5 to 10 meet only closed doors: answer 4.' },
    { name: 'One house', raw: { doors: '1', k: '3' }, why: 'The first step comes straight back to the open home door: answer 1.' },
    { name: 'k equals n with a repeating pattern', raw: { doors: '0, 1, 0, 1', k: '4' }, why: 'The pattern repeats every two houses, but closing doors breaks the repeat: answer 4.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const k = randInt(rand, n, MAX_K);
    const doors = Array.from({ length: n }, () => (rand() < 0.5 ? 1 : 0));
    if (!doors.includes(1)) doors[randInt(rand, 0, n - 1)] = 1;
    return { doors: doors.join(', '), k: S(k) };
  },
});
