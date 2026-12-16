import type { Parsed } from '../../../types.js';
import { N, S, doocs, err, gridViz, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly sensor1: number[];
  readonly sensor2: number[];
}

const header = solveNote(
  'returns 1 or 2 for the sensor that must have lost a reading, or -1 when neither or both stories fit',
  'sensor1 and sensor2',
  'A plain function is enough: both reading lists are only read, never changed.',
  'Comparing two logs of the same events when one may have skipped an entry.',
);

/** True when `faulty` is `truth` with one reading dropped, the rest shifted left and a different value at the end. */
function explains(faulty: number[], truth: number[]): boolean {
  const n = truth.length;
  const head = faulty.slice(0, n - 1).join(',');
  return truth.some((dropped, d) => faulty[n - 1] !== dropped && truth.filter((_, k) => k !== d).join(',') === head);
}

function same(a: number[], b: number[]): boolean {
  return a.join(',') === b.join(',');
}

export const faultySensor = problem<In, number>({
  id: 'faulty-sensor',
  title: 'Faulty Sensor',
  source: restCredit(640, 'Faulty Sensor', [tufPage('faulty-sensor', 'Faulty Sensor'), doocs(1826, 'Faulty Sensor'), leetcode('faulty-sensor', 1826, 'Faulty Sensor')]),
  family: 'array',
  catalogueIds: ['t0640'],
  fields: [
    { name: 'sensor1', label: 'Sensor 1 readings', hint: 'Whole numbers from 1 to 100, separated by commas. 1 to 8 of them.' },
    { name: 'sensor2', label: 'Sensor 2 readings', hint: 'Same count as sensor 1, each 1 to 100. At most one sensor may be faulty.' },
  ],
  limits: '1–8 readings per sensor, each 1–100, both lists the same length, and the pair must be possible with at most one faulty sensor. (The original allows up to 100 readings.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['sensor1'], 'sensor1', { min: 1, max: 8, lo: 1, hi: 100 });
    if (!a.ok) return a;
    const b = intList(raw['sensor2'], 'sensor2', { min: 1, max: 8, lo: 1, hi: 100 });
    if (!b.ok) return b;
    if (a.input.length !== b.input.length) return err('sensor2', `Sensor 2 has ${S(b.input.length)} readings but sensor 1 has ${S(a.input.length)}; both sensors record the same number of points.`);
    if (!same(a.input, b.input) && !explains(a.input, b.input) && !explains(b.input, a.input)) {
      return err('sensor2', 'These two lists cannot come from at most one faulty sensor: neither is the other with one reading dropped and a new last value.');
    }
    return { ok: true, input: { sensor1: a.input, sensor2: b.input } };
  },
  oracle({ sensor1, sensor2 }) {
    const one = explains(sensor1, sensor2);
    const two = explains(sensor2, sensor1);
    if (one === two) return -1;
    return one ? 1 : 2;
  },
  format: (o) => S(o),
  pic(v, input) {
    const n = input.sensor1.length;
    const cells = [input.sensor1.map(S), input.sensor2.map(S)];
    const tones = cells.map((r) => r.map(() => 'plain' as 'plain' | 'on' | 'muted'));
    const at = (r: number, c: unknown, tone: 'on' | 'muted'): void => {
      if (typeof c === 'number' && c >= 0 && c < n) (tones[r] as Array<'plain' | 'on' | 'muted'>)[c] = tone;
    };
    if (typeof v['d'] === 'number') {
      at(0, v['d'], 'muted');
      at(1, v['d'], 'muted');
    }
    if (typeof v['j'] === 'number') {
      at(0, v['j'], 'on');
      at(1, v['j'], 'on');
      at(0, v['from'], 'on');
      at(1, v['from'], 'on');
    }
    if (typeof v['i'] === 'number') {
      at(0, v['i'], 'on');
      at(1, v['i'], 'on');
      at(0, v['i'] + 1, 'on');
      at(1, v['i'] + 1, 'on');
    }
    return gridViz(cells, { rowLabels: ['sensor1', 'sensor2'], tones });
  },
  brute: {
    name: 'Try every dropped position for both sensors',
    idea: 'For each position d, ask: could sensor 1 be sensor 2 with reading d dropped (everything after it shifted left, a different value at the end)? Ask the same with the roles swapped. If exactly one sensor can be explained that way, it is the faulty one. Each of the n positions re-reads the whole list, so the work grows with n².',
    watch: ['n', 'd', 'ok1', 'ok2', 'j', 'from', 'fits1', 'fits2'],
    listing: `function solve({ sensor1, sensor2 }) {
  const n = sensor1.length;
  let fits1 = false;
  let fits2 = false;
  for (let d = 0; d < n; d++) {
    let ok1 = sensor1[n - 1] !== sensor2[d];
    let ok2 = sensor2[n - 1] !== sensor1[d];
    for (let j = 0; j < n - 1; j++) {
      const from = j < d ? j : j + 1;
      if (sensor1[j] !== sensor2[from]) {
        ok1 = false;
      }
      if (sensor2[j] !== sensor1[from]) {
        ok2 = false;
      }
    }
    if (ok1) {
      fits1 = true;
    }
    if (ok2) {
      fits2 = true;
    }
  }
  if (fits1 && !fits2) {
    return 1;
  }
  if (fits2 && !fits1) {
    return 2;
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Names the number of readings n.', 'Both sensors have n readings, and the last index n - 1 matters for the fault rule.', 'A plain read of sensor1.length; sensor2 has the same length.', 'Writing sensor1.length everywhere works but reads worse.', 'Naming a size used in several places.'),
      N(3, 'Starts fits1 as false: no story yet blames sensor 1.', 'It turns true once some dropped position explains sensor 1 from sensor 2.', 'A boolean flag that only ever changes from false to true.', 'Counting the fitting positions would work, but only yes or no matters.', 'Recording whether any candidate passed a test.'),
      N(4, 'Starts fits2 as false: no story yet blames sensor 2.', 'It turns true once some dropped position explains sensor 2 from sensor 1.', 'A second flag kept alongside fits1, for the swapped roles.', 'Running the whole search twice with the roles swapped also works.', 'Recording whether any candidate passed a test.'),
      N(5, 'Tries each position d as the reading that was dropped.', 'The fault drops exactly one reading, and it could be any of the n.', 'd runs from 0 to n - 1; both sensors are tested for the same d.', 'Stopping at the first fitting d is fine, but both sensors need checking.', 'The outer loop of a check-every-candidate search.'),
      N(6, 'Starts ok1 by checking sensor 1\'s last reading.', 'After a drop, the last slot gets a new value that must differ from the dropped one.', 'ok1 is true only if sensor1[n - 1] differs from sensor2[d].', 'Checking this after the loop gives the same verdict in a different order.', 'Testing the easy condition of a candidate first.'),
      N(7, 'Starts ok2 the same way with the roles swapped.', 'For sensor 2 to be faulty, its last value must differ from sensor 1\'s dropped reading.', 'ok2 is true only if sensor2[n - 1] differs from sensor1[d].', 'A helper function taking (faulty, truth) would avoid the twin lines.', 'Testing the mirror-image candidate side by side.'),
      N(8, 'Walks over the first n - 1 readings of the suspect sensor.', 'Those are the readings that must match the other sensor with d removed.', 'j runs from 0 to n - 2; the last slot was handled above.', 'Building the shortened list with slice and comparing it would copy data.', 'Comparing two sequences position by position.'),
      N(9, 'Works out which reading of the healthy sensor lines up with slot j.', 'Before the drop nothing moves; from d on, every reading slid one place left.', 'from is j when j is before d, otherwise j + 1.', 'Using two separate loops for before and after d also works.', 'Mapping an index across a deletion.'),
      N(10, 'Checks whether sensor 1 breaks the story at slot j.', 'If sensor 1 were faulty, sensor1[j] would equal sensor2[from].', 'A single comparison of two readings.', 'Breaking out on the first mismatch saves time but needs extra flags here.', 'Looking for a counter-example to a candidate.'),
      N(11, 'Marks the sensor 1 story for this d as impossible.', 'One mismatch is enough to rule this dropped position out.', 'ok1 becomes false and stays false for this d.', 'An early break would also need ok2 settled first.', 'Rejecting a candidate on its first counter-example.'),
      N(13, 'Checks whether sensor 2 breaks its story at slot j.', 'If sensor 2 were faulty, sensor2[j] would equal sensor1[from].', 'The same comparison with the sensors swapped.', 'Testing both stories in one pass halves the number of loops written.', 'Looking for a counter-example to a candidate.'),
      N(14, 'Marks the sensor 2 story for this d as impossible.', 'One mismatch is enough to rule this dropped position out.', 'ok2 becomes false and stays false for this d.', 'Nothing simpler records that the candidate failed.', 'Rejecting a candidate on its first counter-example.'),
      N(17, 'Checks whether dropping d explains sensor 1 completely.', 'ok1 survived every comparison, so the story holds for this d.', 'Reads the flag built up by the inner loop.', 'Writing fits1 = fits1 || ok1 does the same without an if.', 'Collecting the verdict of one candidate.'),
      N(18, 'Notes that sensor 1 could be the faulty one.', 'At least one dropped position explains its readings.', 'fits1 becomes true; later positions cannot undo it.', 'Storing d too would tell which reading was lost.', 'Remembering that some candidate passed.'),
      N(20, 'Checks whether dropping d explains sensor 2 completely.', 'ok2 survived every comparison, so the swapped story holds.', 'Reads the flag built up by the inner loop.', 'Writing fits2 = fits2 || ok2 does the same without an if.', 'Collecting the verdict of one candidate.'),
      N(21, 'Notes that sensor 2 could be the faulty one.', 'At least one dropped position explains its readings.', 'fits2 becomes true; later positions cannot undo it.', 'Storing d too would tell which reading was lost.', 'Remembering that some candidate passed.'),
      N(24, 'Checks whether only sensor 1 can be blamed.', 'The answer must be certain, so the other story must be impossible.', 'fits1 true and fits2 false together.', 'Returning 1 whenever fits1 is true would ignore ambiguous data.', 'Turning two flags into a single verdict.'),
      N(25, 'Returns 1: sensor 1 is the faulty sensor.', 'Only the story "sensor 1 lost a reading" fits the data.', 'return ends the search with the sensor number.', 'Returning the lost position as well is a different question.', 'Reporting a certain verdict.'),
      N(27, 'Checks whether only sensor 2 can be blamed.', 'Same rule as above with the roles swapped.', 'fits2 true and fits1 false together.', 'Checking fits1 !== fits2 first would merge the two tests.', 'Turning two flags into a single verdict.'),
      N(28, 'Returns 2: sensor 2 is the faulty sensor.', 'Only the story "sensor 2 lost a reading" fits the data.', 'return ends the search with the sensor number.', 'Nothing more is needed once the culprit is unique.', 'Reporting a certain verdict.'),
      N(30, 'Returns -1: no sensor can be blamed for sure.', 'Either the lists match (no fault seen) or both stories fit equally well.', 'Reached when the two flags are equal.', 'Returning 0 would also work only if the problem asked for it; it asks for -1.', 'The "cannot tell" answer of a decision.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'For each of the n dropped positions, the inner loop compares n - 1 readings; only a few flags are kept.' },
  },
  optimal: {
    name: 'Skip the shared start, then test the shift',
    idea: 'Walk past the readings both sensors agree on. From the first difference on, a faulty sensor 2 would equal sensor 1 shifted one place left, and a faulty sensor 1 would equal sensor 2 shifted left. The first slot where one of those shifts fails rules that sensor out, so the other one is to blame. One pass, no extra memory.',
    watch: ['n', 'i'],
    listing: `function solve({ sensor1, sensor2 }) {
  const n = sensor1.length;
  let i = 0;
  while (i < n - 1 && sensor1[i] === sensor2[i]) {
    i++;
  }
  while (i < n - 1) {
    if (sensor1[i + 1] !== sensor2[i]) {
      return 1;
    }
    if (sensor2[i + 1] !== sensor1[i]) {
      return 2;
    }
    i++;
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Names the number of readings n.', 'The scans stop at n - 1, because the last slot holds a random value after a fault.', 'A plain read of sensor1.length.', 'Writing sensor1.length in each condition works but reads worse.', 'Naming a size used in several places.'),
      N(3, 'Starts the scan at the first reading, i = 0.', 'Readings before the dropped one are identical in both sensors.', 'i will stop at the first slot where the sensors disagree.', 'A for loop with a break does the same walk.', 'Skipping a common prefix.'),
      N(4, 'Moves on while both sensors agree and the last slot is not reached.', 'Matching readings say nothing about which sensor is faulty.', 'Stops at the first difference or at n - 1, whichever comes first.', 'Including the last slot would compare the random replacement value.', 'Finding where two sequences first differ.'),
      N(5, 'Steps to the next reading.', 'The readings at i matched, so the difference lies further on.', 'i grows by one, to the next slot.', 'Nothing simpler advances the scan.', 'Advancing a scan pointer.'),
      N(7, 'Keeps checking the shifted readings until the last slot.', 'From the first difference on, the faulty sensor is the other one moved one place left.', 'Runs while i is below n - 1; i only grows.', 'Comparing whole slices at once copies data and hides the step.', 'Verifying a shift relation slot by slot.'),
      N(8, 'Checks whether sensor 2 can still be the shifted (faulty) one.', 'A faulty sensor 2 would have sensor2[i] equal to sensor1[i + 1].', 'If they differ, sensor 2 is not faulty, so sensor 1 must be.', 'Testing the sensor 1 story first is equally valid.', 'Ruling out a suspect with one counter-example.'),
      N(9, 'Returns 1: sensor 1 is the faulty sensor.', 'The data differ, so one sensor is faulty, and sensor 2 has just been ruled out.', 'return ends the scan at once.', 'Continuing the scan would only confirm the same verdict.', 'Early exit once the answer is certain.'),
      N(11, 'Checks whether sensor 1 can still be the shifted (faulty) one.', 'A faulty sensor 1 would have sensor1[i] equal to sensor2[i + 1].', 'If they differ, sensor 1 is not faulty, so sensor 2 must be.', 'This is the mirror image of the test above.', 'Ruling out a suspect with one counter-example.'),
      N(12, 'Returns 2: sensor 2 is the faulty sensor.', 'Sensor 1 has just been ruled out, so sensor 2 lost a reading.', 'return ends the scan at once.', 'Continuing the scan would only confirm the same verdict.', 'Early exit once the answer is certain.'),
      N(14, 'Moves to the next slot; both stories still fit.', 'Neither sensor has been ruled out yet.', 'i grows by one, to the next slot.', 'Nothing simpler advances the scan.', 'Advancing a scan pointer.'),
      N(16, 'Returns -1: no sensor can be blamed for sure.', 'Either the readings never differed before the last slot, or both shifted stories held to the end.', 'Reached after both loops finish.', 'Guessing a sensor here would be wrong on ambiguous data.', 'The "cannot tell" answer of a decision.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'i only moves forward, at most n - 1 times over both loops; only the index is kept.' },
  },
  teaching: {
    statement: 'Two sensors record the same n readings. At most one of them is faulty. A faulty sensor loses exactly one reading: every reading after it slides one place to the left, and the empty last slot is filled with some value that is different from the lost one. Given both lists, return the number of the faulty sensor (1 or 2). Return -1 if there is no fault or if the data fit a fault in either sensor equally well.',
    inputFormat: 'sensor1 and sensor2: two lists of the same length n with whole numbers from 1 to 100.',
    outputFormat: 'One number: 1, 2 or -1.',
    intuition: 'Up to the lost reading both lists agree. After it, the faulty list is the healthy list moved one place left. So find the first difference and test which list is the shifted copy of the other; the first slot where a shift fails clears that sensor.',
    bruteForce: 'For every lost position d and each sensor, rebuild the comparison and check it: O(n²) time, O(1) memory.',
    optimal: 'Skip the equal start, then walk once checking both shift relations, stopping at the first one that breaks: O(n) time, O(1) memory.',
    edgeCases: ['One reading per sensor → any difference fits a fault in either sensor, so the answer is -1.', 'Identical lists → no fault is visible: -1.', 'The only difference is in the last slot → losing the last reading explains either sensor: -1.', 'Repeated values (like 2, 2, 2) make a shift look like no change, which is why the last slot alone cannot decide.'],
    mistakes: ['Comparing the last slot, which holds a random value after a fault.', 'Returning a sensor as soon as the lists differ without checking that the other story fails.', 'Forgetting that a lost reading inside a run of equal values shifts nothing visible.'],
    hints: ['Where do the two lists start to differ, and what must be true after that point if sensor 2 is the faulty one?', 'Why can the last reading never be trusted?'],
    interview: 'Clarify that at most one sensor is faulty and what to return when both stories fit. Explain the shift relation after the first difference, give the O(n) scan, and test a single reading and a difference only at the end.',
  },
  examples: [
    { name: 'Sensor 1 lost a reading', raw: { sensor1: '2, 3, 4, 5', sensor2: '2, 1, 3, 4' }, why: 'Sensor 1 is sensor 2 with the 1 dropped and a new last value 5, and the reverse story fails: answer 1.' },
    { name: 'Sensor 2 lost a reading', raw: { sensor1: '2, 3, 2, 2, 3, 2', sensor2: '2, 3, 2, 3, 2, 7' }, why: 'Dropping a 2 from sensor 1 gives sensor 2\'s first five readings; sensor 1 cannot be explained the other way: answer 2.' },
    { name: 'Both stories fit', raw: { sensor1: '2, 2, 2, 2, 2', sensor2: '2, 2, 2, 2, 5' }, why: 'Losing the last reading explains either sensor, so nobody can be blamed: -1.' },
    { name: 'One reading each', raw: { sensor1: '7', sensor2: '3' }, why: 'The smallest case: a single different value fits a fault in either sensor: -1.' },
    { name: 'No fault at all', raw: { sensor1: '1, 2, 3', sensor2: '1, 2, 3' }, why: 'Identical readings show no fault: -1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const hi = rand() < 0.6 ? 3 : 100;
    const truth = Array.from({ length: n }, () => randInt(rand, 1, hi));
    if (rand() < 0.2) return { sensor1: truth.join(', '), sensor2: truth.join(', ') };
    const d = randInt(rand, 0, n - 1);
    const lost = truth[d] ?? 1;
    let last = randInt(rand, 1, Math.min(100, hi + 1));
    if (last === lost) last = lost === 100 ? 1 : lost + 1;
    const faulty = [...truth.slice(0, d), ...truth.slice(d + 1), last];
    return rand() < 0.5 ? { sensor1: faulty.join(', '), sensor2: truth.join(', ') } : { sensor1: truth.join(', '), sensor2: faulty.join(', ') };
  },
});
