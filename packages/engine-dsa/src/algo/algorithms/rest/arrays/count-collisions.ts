import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly directions: string;
}

const MAX_LEN = 12;

const header = solveNote(
  'returns the total collision score of the cars on the road',
  'directions',
  'A plain function fits: one string goes in and one score comes out.',
  'Simulation questions that collapse into counting, such as asteroids or particles meeting on a line.',
);

function road(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const s = input.directions;
  const hot: number[] = [];
  for (const key of ['i', 'j']) {
    const x = v[key];
    if (typeof x === 'number' && x >= 0 && x < s.length) hot.push(x);
  }
  const off: number[] = [];
  const lo = v['lo'];
  const hi = v['hi'];
  for (let x = 0; x < s.length; x++) {
    if ((typeof lo === 'number' && x < lo) || (typeof hi === 'number' && x > hi)) off.push(x);
  }
  return textViz([{ label: 'cars', text: s, hot, off }], 'cars, by position');
}

export const countCollisions = problem<In, number>({
  id: 'count-collisions',
  title: 'Count Collisions',
  source: restCredit(807, 'Count Collisions', [
    tufPage('count-collisons', 'Count Collisions'),
    leetcode('count-collisions-on-a-road', 2211, 'Count Collisions on a Road'),
  ]),
  family: 'array',
  catalogueIds: ['t0807'],
  fields: [{ name: 'directions', label: 'Cars', hint: 'A string of L, R and S (left, right, standing), one letter per car from left to right. 1 to 12 cars.' }],
  limits: '1–12 cars, each L, R or S. (The original allows 100,000 cars; twelve keep the road readable.)',
  parse(raw): Parsed<In> {
    const t = (raw['directions'] ?? '').replace(/[\s,]+/g, '').toUpperCase();
    if (t === '') return err('directions', 'Enter at least one car as L, R or S.');
    if (t.length > MAX_LEN) return err('directions', `${S(t.length)} cars is over the limit of ${S(MAX_LEN)}.`);
    if (!/^[LRS]+$/.test(t)) return err('directions', 'Use only the letters L, R and S.');
    return { ok: true, input: { directions: t } };
  },
  oracle({ directions }) {
    let score = 0;
    let movingRight = 0;
    let wall = false;
    for (const c of directions) {
      if (c === 'R') movingRight++;
      else if (c === 'S') {
        score += movingRight;
        movingRight = 0;
        wall = true;
      } else if (movingRight > 0) {
        score += movingRight + 1;
        movingRight = 0;
        wall = true;
      } else if (wall) score += 1;
    }
    return score;
  },
  format: (o) => S(o),
  pic: road,
  brute: {
    name: 'Ask every car whether it ever stops',
    idea: 'Every collision stops each moving car involved, and the score adds exactly 1 per moving car that stops (2 for a head-on pair, 1 for hitting a still car). A right-mover stops if anything ahead of it is not also moving right; a left-mover stops if anything behind it is not moving left. Scan for each car: O(n²).',
    watch: ['i', 'd', 'j', 'total'],
    listing: `function solve({ directions }) {
  let total = 0;
  for (let i = 0; i < directions.length; i++) {
    const d = directions[i];
    if (d === 'R') {
      for (let j = i + 1; j < directions.length; j++) {
        if (directions[j] !== 'R') {
          total++;
          break;
        }
      }
    } else if (d === 'L') {
      for (let j = i - 1; j >= 0; j--) {
        if (directions[j] !== 'L') {
          total++;
          break;
        }
      }
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts the collision score at 0.', 'No car has been checked yet.', 'It grows by one for each moving car that ends up stopped.', 'Simulating time ticks to add points is far more work.', 'Counting items that pass a test.'),
      N(3, 'Visits every car i from left to right.', 'Each moving car may add one point to the score.', 'i runs over every index of the string.', 'Visiting only moving cars would need a filter first.', 'A pass over every item of a line.'),
      N(4, 'Reads car i\'s direction into d.', 'The direction decides which side to look at.', 'd is one of the letters L, R or S.', 'Repeating directions[i] in each test works but reads worse.', 'Naming a value that is tested more than once.'),
      N(5, 'Checks whether car i is moving right.', 'A right-mover can only meet cars ahead of it.', 'A string comparison with the letter R.', 'A lookup table of directions is overkill for three letters.', 'Branching on a category.'),
      N(6, 'Looks at every car j ahead of car i.', 'Something ahead may block car i.', 'j runs from i + 1 to the end of the road.', 'Looking only at the next car misses a jam further ahead.', 'Scanning one side of an item.'),
      N(7, 'Checks whether car j is not moving right.', 'An L or S car ahead means car i, or the cars it joins, will hit something.', 'Cars moving right at the same speed never close the gap.', 'Stopping at the first L only would miss standing cars.', 'Finding the first blocker in one direction.'),
      N(8, 'Adds one point for car i stopping.', 'Car i will collide and stop, which is worth one point.', 'total grows by one with the increment operator.', 'Scoring per collision instead needs the head-on special case.', 'Counting items that pass a test.'),
      N(9, 'Stops looking further ahead for car i.', 'One blocker is enough; car i stops only once.', 'break leaves the inner scan.', 'Carrying on could count car i several times.', 'Ending a search at the first hit.'),
      N(12, 'Checks whether car i is moving left instead.', 'A left-mover can only meet cars behind it.', 'Runs only when d is not R; an S car skips both branches.', 'A plain else would wrongly treat standing cars as movers.', 'Branching on a category.'),
      N(13, 'Looks at every car j behind car i.', 'Something behind may block car i.', 'j runs from i - 1 down to 0.', 'Looking only at the car just behind misses a pile-up further back.', 'Scanning the other side of an item.'),
      N(14, 'Checks whether car j is not moving left.', 'An R or S car behind means car i will hit something.', 'Cars moving left at the same speed never close the gap.', 'Stopping at the first R only would miss standing cars.', 'Finding the first blocker in one direction.'),
      N(15, 'Adds one point for car i stopping.', 'Car i will collide and stop, which is worth one point.', 'total grows by one with the increment operator.', 'Scoring per collision instead needs the head-on special case.', 'Counting items that pass a test.'),
      N(16, 'Stops looking further back for car i.', 'One blocker is enough; car i stops only once.', 'break leaves the inner scan.', 'Carrying on could count car i several times.', 'Ending a search at the first hit.'),
      N(21, 'Returns the total collision score.', 'Every car has been checked once.', 'total holds one point per moving car that stops.', 'Returning a list of stopped cars would answer another question.', 'The end of an exhaustive check.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each car may scan the whole road on one side; only a few variables are stored.' },
  },
  optimal: {
    name: 'Trim the escapees, count the rest',
    idea: 'Left-movers at the far left and right-movers at the far right drive away and never stop. Every other moving car eventually stops and adds one point. So skip the leading L run and the trailing R run, then count the cars in between that are not S.',
    watch: ['lo', 'hi', 'i', 'total'],
    listing: `function solve({ directions }) {
  let lo = 0;
  let hi = directions.length - 1;
  while (lo <= hi && directions[lo] === 'L') {
    lo++;
  }
  while (hi >= lo && directions[hi] === 'R') {
    hi--;
  }
  let total = 0;
  for (let i = lo; i <= hi; i++) {
    if (directions[i] !== 'S') {
      total++;
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts lo at the leftmost car.', 'Cars driving left off the start of the road must be skipped.', 'lo will move right past the leading L cars.', 'Copying the string without them would use extra memory.', 'Trimming the start of a sequence with a pointer.'),
      N(3, 'Starts hi at the rightmost car.', 'Cars driving right off the end of the road must be skipped.', 'hi will move left past the trailing R cars.', 'Reversing the string to reuse the first loop is clumsier.', 'Trimming the end of a sequence with a pointer.'),
      N(4, 'Repeats while the car at lo moves left.', 'Nothing is to its left that is not also moving left, so it escapes.', 'lo <= hi stops the loop when every car escapes.', 'A regular expression could strip them, but hides the idea.', 'Skipping a leading run of one kind.'),
      N(5, 'Moves lo past that escaping car.', 'It never collides and adds nothing to the score.', 'lo grows by one with the increment operator.', 'Removing the car from the string costs O(n) each time.', 'Advancing a trimming pointer.'),
      N(7, 'Repeats while the car at hi moves right.', 'Nothing ahead of it blocks it, so it escapes.', 'hi >= lo stops the loop before the two pointers cross.', 'A regular expression could strip them, but hides the idea.', 'Skipping a trailing run of one kind.'),
      N(8, 'Moves hi past that escaping car.', 'It never collides and adds nothing to the score.', 'hi shrinks by one with the decrement operator.', 'Removing the car from the string costs O(n) each time.', 'Advancing a trimming pointer.'),
      N(10, 'Starts the collision score at 0.', 'No car in the middle part has been counted yet.', 'It grows by one for each moving car in the middle.', 'Summing with reduce over a slice does the same less plainly.', 'Counting items that pass a test.'),
      N(11, 'Visits every car i between lo and hi.', 'Every moving car in this middle part is sure to stop.', 'i runs from lo to hi, both ends included; no pass if lo > hi.', 'Scanning the whole road again would count the escapees.', 'A pass over a trimmed range.'),
      N(12, 'Checks whether car i is moving.', 'Standing cars never earn points themselves; moving ones earn one when they stop.', 'Any letter that is not S is a moving car.', 'Testing L or R separately works but takes two comparisons.', 'Filtering items by category.'),
      N(13, 'Adds one point for this car, which will stop.', 'Something in the middle part blocks it in its direction.', 'total grows by one with the increment operator.', 'Scoring collisions pairwise needs the head-on special case.', 'Counting items that pass a test.'),
      N(16, 'Returns the total collision score.', 'Every moving car between the escapees has been counted.', 'total holds one point per car that stops.', 'Returning hi - lo + 1 would wrongly count standing cars.', 'The end of a counting pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each car is passed over at most twice, by a trimming loop and the counting loop; only a few numbers are kept.' },
  },
  teaching: {
    statement: 'Cars stand on a straight road at different positions, listed from left to right as a string: L means the car drives left, R means it drives right, S means it stands still. Moving cars all have the same speed. When two cars driving towards each other meet, the score goes up by 2; when a moving car hits a standing car, it goes up by 1. Cars that collide stop for good where they meet. Return the final score.',
    inputFormat: 'directions: a string of the letters L, R and S, one per car, left to right.',
    outputFormat: 'One number: the total collision score.',
    intuition: 'Look at the score per car instead of per crash: each moving car that ends up stopped adds exactly 1. Only the left-movers at the far left and the right-movers at the far right never stop.',
    bruteForce: 'For each moving car, scan the side it drives towards for a car that is not moving the same way: O(n²) time, O(1) memory.',
    optimal: 'Skip the leading L cars and trailing R cars, then count the non-S cars that remain: O(n) time, O(1) memory.',
    edgeCases: ['A single car never collides → 0.', 'All cars standing → 0.', 'Only L cars or only R cars → every car escapes, 0.', 'With 100,000 cars, scanning a side for every car is too slow.'],
    mistakes: ['Simulating each collision step by step and mishandling chains of pile-ups.', 'Scoring a head-on crash as 1 instead of 2.', 'Counting the trailing R cars or leading L cars, which drive away untouched.'],
    hints: ['Count the score per car instead of per collision: how much does each stopping car add?', 'Which moving cars can never be stopped by anything?'],
    interview: 'Re-frame from collisions to cars: a head-on crash stops two moving cars for 2 points, a crash into a still car stops one for 1. Then the answer is just how many moving cars stop.',
  },
  examples: [
    { name: 'Cars escape on both sides', raw: { directions: 'LLRSLRR' }, why: 'The two L cars on the left and two R cars on the right drive away; in R S L the R and the L both stop: answer 2.' },
    { name: 'Head-on and a chain', raw: { directions: 'RRL' }, why: 'The second R meets the L for 2, then the first R hits the stopped pair for 1: answer 3.' },
    { name: 'One car', raw: { directions: 'L' }, why: 'The smallest case: a single car drives away with nothing to hit: answer 0.' },
    { name: 'Everyone stands', raw: { directions: 'SSS' }, why: 'No car moves, so nobody collides: answer 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const letters = 'LRS';
    return { directions: Array.from({ length: n }, () => letters[randInt(rand, 0, 2)] ?? 'S').join('') };
  },
});
