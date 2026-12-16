import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly cars: number[];
  readonly directions: number[];
  readonly arrivalTimes: number[];
}

const header = solveNote(
  'returns the ordered log of events at the crossing: each time a road\'s light turns green, and each car crossing',
  'cars and directions, already in arrival order (arrivalTimes only fixes that order)',
  'A plain driver function that feeds the cars, one call at a time, in arrival order.',
  'Any shared resource that only one group may use at a time: a one-lane bridge, a shared printer, a lock with two modes.',
);

const roadName = (d: number): string => (d <= 2 ? 'A' : 'B');

/** One column per car: its id, direction, road and arrival time; the car being handled is lit, cars already through are settled. */
function crossingPic(input: In, at: unknown, green: unknown, passed: number): Viz {
  const i = typeof at === 'number' && at < input.cars.length ? at : null;
  const g = green === 1 ? 'A' : green === 2 ? 'B' : 'A (at the start)';
  const rows = [input.cars.map(S), input.directions.map(S), input.directions.map(roadName), input.arrivalTimes.map(S)];
  return gridViz(rows, {
    rowLabels: ['car', 'direction', 'road', 'arrives at'],
    colLabels: input.cars.map((_, k) => `#${S(k + 1)}`),
    tones: rows.map(() => input.cars.map((_, k) => (k === i ? ('on' as const) : k < passed ? ('done' as const) : ('plain' as const)))),
    current: i === null ? null : [0, i],
    depsLabel: `green light: road ${g}`,
  });
}

function crossedCount(log: unknown): number {
  return Array.isArray(log) ? log.filter((e) => typeof e === 'string' && e.startsWith('Car ')).length : 0;
}

export const trafficLightControlledIntersection = problem<In, string[]>({
  id: 'traffic-light-controlled-intersection',
  title: 'Traffic Light Controlled Intersection',
  source: restCredit(1054, 'Traffic Light Controlled Intersection', [
    tufPage('traffic-light-controlled-intersection', 'Traffic Light Controlled Intersection'),
    doocs(1279, 'Traffic Light Controlled Intersection'),
    leetcode('traffic-light-controlled-intersection', 1279, 'Traffic Light Controlled Intersection'),
  ]),
  family: 'array',
  catalogueIds: ['t1054'],
  fields: [
    { name: 'cars', label: 'Car ids', hint: 'Different whole numbers from 1 to 99, separated by commas. 1 to 8 of them.' },
    { name: 'directions', label: 'Directions', hint: 'One per car, each 1 to 4: 1 and 2 drive on road A, 3 and 4 on road B.' },
    { name: 'arrivalTimes', label: 'Arrival times', hint: 'One per car, whole numbers from 0 to 99 that never go down.' },
  ],
  limits: '1–8 cars with different ids from 1 to 99; directions 1–4; arrival times 0–99, never decreasing. (The original allows up to 20 cars; eight keep the whole log readable.)',
  parse(raw): Parsed<In> {
    const cars = intList(raw['cars'], 'cars', { min: 1, max: 8, lo: 1, hi: 99 });
    if (!cars.ok) return cars;
    if (new Set(cars.input).size !== cars.input.length) return err('cars', 'Every car id must be different.');
    const dirs = intList(raw['directions'], 'directions', { min: 1, max: 8, lo: 1, hi: 4 });
    if (!dirs.ok) return dirs;
    if (dirs.input.length !== cars.input.length) return err('directions', `Give one direction per car: ${S(cars.input.length)} needed, ${S(dirs.input.length)} given.`);
    const times = intList(raw['arrivalTimes'], 'arrivalTimes', { min: 1, max: 8, lo: 0, hi: 99 });
    if (!times.ok) return times;
    if (times.input.length !== cars.input.length) return err('arrivalTimes', `Give one arrival time per car: ${S(cars.input.length)} needed, ${S(times.input.length)} given.`);
    for (let k = 1; k < times.input.length; k++) {
      if ((times.input[k] ?? 0) < (times.input[k - 1] ?? 0)) return err('arrivalTimes', `Arrival times must never go down; ${S(times.input[k] ?? 0)} comes after ${S(times.input[k - 1] ?? 0)}.`);
    }
    return { ok: true, input: { cars: cars.input, directions: dirs.input, arrivalTimes: times.input } };
  },
  oracle({ cars, directions }) {
    const out: string[] = [];
    let start = 0;
    let previous = 'A';
    while (start < cars.length) {
      const road = roadName(directions[start] ?? 1);
      let end = start;
      while (end < cars.length && roadName(directions[end] ?? 1) === road) end++;
      if (road !== previous) out.push(`Road ${road} turns green`);
      for (let k = start; k < end; k++) out.push(`Car ${S(cars[k] ?? 0)} crosses road ${road} in direction ${S(directions[k] ?? 0)}`);
      previous = road;
      start = end;
    }
    return out;
  },
  format: (o) => o.join('; '),
  pic(v, input) {
    return crossingPic(input, v['i'], v['this.green'], crossedCount(v['log']));
  },
  brute: {
    name: 'Replay the history for every car',
    idea: 'Keep no light state at all. When a car arrives, work out which road is green by replaying every earlier car from the start (the light always ends on the road of the last car that crossed). Switch only if the car\'s road differs. Correct, but each car re-reads all earlier cars: quadratic work.',
    watch: ['i', 'roadId', 'p', 'green', 'log'],
    pic(v, input) {
      return crossingPic(input, v['i'], v['green'], crossedCount(v['log']));
    },
    listing: `function solve({ cars, directions }) {
  const log = [];
  for (let i = 0; i < cars.length; i++) {
    const roadId = directions[i] <= 2 ? 1 : 2;
    let green = 1;
    for (let p = 0; p < i; p++) {
      green = directions[p] <= 2 ? 1 : 2;
    }
    if (green !== roadId) {
      log.push('Road ' + (roadId === 1 ? 'A' : 'B') + ' turns green');
    }
    log.push('Car ' + cars[i] + ' crosses road ' + (roadId === 1 ? 'A' : 'B') + ' in direction ' + directions[i]);
  }
  return log;
}`,
    notes: [
      header,
      N(2, 'Creates log, the ordered list of events.', 'The answer is the sequence of light changes and crossings, in the order they happen.', 'An empty array; events are pushed onto its end.', 'Printing each event at once would lose the ability to return them.', 'Recording a history of events.'),
      N(3, 'Handles the cars one at a time, in arrival order.', 'Only one car may act at a time at the crossing, so the calls happen one after another.', 'i runs over the positions of the cars list.', 'Real threads would call in parallel; a lock is what puts them in this one-at-a-time order.', 'Serialising requests to a shared resource.'),
      N(4, 'Works out the road this car needs: 1 for road A, 2 for road B.', 'Directions 1 and 2 drive on road A, directions 3 and 4 on road B.', 'A comparison with 2 picks the road.', 'A lookup array [0, 1, 1, 2, 2] indexed by direction does the same.', 'Mapping a detailed value to its group.'),
      N(5, 'Starts the replay with road A green.', 'At the very beginning the light shows green on road A.', 'green = 1 before any car has been replayed.', 'Keeping green between cars would remove the replay: the optimal idea.', 'Recomputing state from the initial condition.'),
      N(6, 'Replays every car that came before this one.', 'Without stored state, history is the only way to know the light.', 'p runs from 0 to i - 1.', 'Only the last earlier car matters, so reading directions[i - 1] alone would do.', 'Rebuilding state by replaying a log.'),
      N(7, 'Sets green to the road of earlier car p.', 'Every car that crossed left its own road green.', 'The same 1-or-2 mapping as for the current car.', 'An if that only changes green on a switch gives the same result.', 'Applying one past event to the state.'),
      N(9, 'Checks whether this car\'s road is red right now.', 'The light must switch only when the road is not already green; switching a green road is the classic wrong answer.', 'Compares the replayed green road with roadId.', 'Switching unconditionally would log needless, forbidden light changes.', 'Changing a mode only when it differs.'),
      N(10, 'Logs that this car\'s road turns green.', 'The car cannot cross until its road is green, and the other road turns red at the same moment.', 'Pushes "Road A turns green" or "Road B turns green".', 'In the original this is the turnGreen callback.', 'Recording a state change.'),
      N(12, 'Logs that the car crosses, with its road and direction.', 'Its road is now green, so it may cross.', 'Builds the event text from the car id, road letter and direction.', 'In the original this is the crossCar callback.', 'Recording an action once its precondition holds.'),
      N(14, 'Returns the full event log.', 'Every car has crossed, so the history is complete.', 'The array of event strings, in order.', 'Returning only the number of switches would be a different question.', 'Handing back a recorded history.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Car i replays all i earlier cars, about n²/2 steps in total; the log holds at most 2n events.' },
  },
  optimal: {
    name: 'One light object that remembers its green road',
    idea: 'Keep the light\'s state in an object: which road is green. Each arriving car asks the light; if its road is red, the light switches and logs it, then the car crosses. Because calls arrive one at a time (in the original, through a lock), the state is always up to date and each car costs constant work.',
    watch: ['i', 'roadId', 'carId', 'direction', 'this.green', 'log'],
    listing: `function solve({ cars, directions }) {
  const light = new TrafficLight();
  const log = [];
  for (let i = 0; i < cars.length; i++) {
    const roadId = directions[i] <= 2 ? 1 : 2;
    light.carArrived(cars[i], roadId, directions[i], log);
  }
  return log;
}
class TrafficLight {
  constructor() {
    this.green = 1;
  }
  carArrived(carId, roadId, direction, log) {
    if (this.green !== roadId) {
      this.green = roadId;
      log.push('Road ' + (roadId === 1 ? 'A' : 'B') + ' turns green');
    }
    log.push('Car ' + carId + ' crosses road ' + (roadId === 1 ? 'A' : 'B') + ' in direction ' + direction);
  }
}`,
    notes: [
      header,
      N(2, 'Creates the traffic light.', 'All cars share one light, and it holds the only state the crossing needs.', 'new TrafficLight() runs the constructor below.', 'A plain variable would work in one function, but the object matches the class the problem asks for.', 'Wrapping shared state in an object.'),
      N(3, 'Creates log, the ordered list of events.', 'The answer is the sequence of light changes and crossings.', 'An empty array the light writes into.', 'In the original, the callbacks print these events instead.', 'Recording a history of events.'),
      N(4, 'Sends the cars to the light one at a time, in arrival order.', 'The original marks carArrived synchronized: only one call runs at a time, which is the order modelled here.', 'i runs over the positions of the cars list.', 'With real threads, a mutex around the method gives this same one-at-a-time behaviour.', 'Serialising requests to a shared object.'),
      N(5, 'Works out the road this car needs: 1 for road A, 2 for road B.', 'The light only cares about roads, not the direction within a road.', 'Directions 1 and 2 are road A; 3 and 4 are road B.', 'A lookup array indexed by direction does the same.', 'Mapping a detailed value to its group.'),
      N(6, 'Lets the light handle this car.', 'The light decides whether to switch and then lets the car cross.', 'Calls carArrived with the car\'s id, road and direction and the shared log.', 'Passing callbacks, as the original does, would hide the log inside them.', 'Delegating to an object\'s method.'),
      N(8, 'Returns the full event log.', 'Every car has been handled, so the history is complete.', 'The array of event strings, in order.', 'Returning only the number of switches would be a different question.', 'Handing back a recorded history.'),
      N(10, 'Declares the TrafficLight class.', 'The problem is a design exercise: one object with one method called per car.', 'The class body holds the constructor and carArrived.', 'A closure holding the state would work just as well in JavaScript.', 'Modelling a stateful device as a class.'),
      N(11, 'Declares the constructor, run once when the light is made.', 'The light needs its starting state before the first car arrives.', 'constructor() takes no arguments here.', 'Setting the field outside the class would scatter the state.', 'Initialising an object.'),
      N(12, 'Makes road A green at the start.', 'The crossing begins with road A green and road B red.', 'this.green = 1 stores the green road on the object.', 'Two booleans, one per road, could drift into an impossible both-green state.', 'Encoding a two-way mode as a single value.'),
      N(14, 'Declares carArrived, called once per car.', 'Each car asks for the crossing through this one method.', 'Receives the car id, its road, its direction and the log.', 'The original also receives turnGreen and crossCar callbacks to report events.', 'The single entry point of a shared object.'),
      N(15, 'Checks whether this car\'s road is red right now.', 'Switching a road that is already green is forbidden, so the light only switches when needed.', 'Compares the stored green road with roadId.', 'Switching unconditionally would log needless, forbidden light changes.', 'Changing a mode only when it differs.'),
      N(16, 'Switches the light to this car\'s road.', 'The car\'s road becomes green and the other turns red, because only one road may be green.', 'this.green = roadId updates the shared state.', 'Toggling (3 - green) works too, since there are just two roads.', 'Updating shared state under the lock.'),
      N(17, 'Logs that this car\'s road turns green.', 'The switch is an event the log must show before the car crosses.', 'Pushes "Road A turns green" or "Road B turns green".', 'In the original this is the turnGreen callback.', 'Recording a state change.'),
      N(19, 'Logs that the car crosses, with its road and direction.', 'Its road is green now, so crossing is safe.', 'Builds the event text from the car id, road letter and direction.', 'In the original this is the crossCar callback.', 'Recording an action once its precondition holds.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each car costs one comparison and at most two log entries; the light stores one number, the log at most 2n events.' },
  },
  teaching: {
    statement: 'Two roads meet at a crossing. Road A carries traffic in directions 1 and 2, road B in directions 3 and 4. A single light makes one road green at a time, and it starts with road A green. Cars arrive one by one; for each car you must make its road green if it is not already (never "switch" a road that is already green), and then let the car cross. Return the log of events in order: every light change and every crossing. (The original is a concurrency exercise: carArrived is called from several threads and must be made thread-safe; here the calls are taken one at a time, in arrival order, which is what a lock achieves.)',
    inputFormat: 'cars: the car ids. directions: each car\'s direction, 1 to 4. arrivalTimes: when each car arrives, never decreasing (equal times keep list order).',
    outputFormat: 'The events joined by "; ", such as "Car 3 crosses road A in direction 2; Road B turns green; Car 5 crosses road B in direction 4".',
    intuition: 'The only thing that matters when a car arrives is which road is green now. Keep that one fact in the light object: compare, switch if needed, let the car cross. The concurrency part is making sure two calls cannot interleave between the check and the switch, which a lock around the method guarantees.',
    bruteForce: 'Keep no state and recompute the green road for each car by replaying all earlier cars. O(n²) work.',
    optimal: 'Store the green road in the object and update it on each switch. O(1) per car, O(n) in total.',
    edgeCases: ['A single car on road A → it crosses at once, no light change.', 'A single car on road B → the light must switch first.', 'All car ids are different, so the log names each car exactly once.', 'Equal arrival times → the cars are handled in list order.', 'Several cars in a row on the same road → only the first can cause a switch.'],
    mistakes: ['Calling turn-green for a road that is already green, which the problem treats as wrong.', 'Forgetting that the light starts green on road A, so the first car on road B must switch it.', 'Checking and switching the light outside the lock, so two threads can both decide to switch (a race condition).'],
    hints: ['What single fact about the light do you need to know when a car arrives?', 'What could go wrong if two cars on different roads ran the method at exactly the same time?'],
    interview: 'State the invariant: exactly one road is green, and a car crosses only on a green road. Store the green road, switch only on a change, and make the whole method atomic (synchronized, or a mutex) so check-then-switch cannot be interleaved; mention that this cannot deadlock because there is only one lock.',
  },
  examples: [
    { name: 'One switch halfway', raw: { cars: '1, 3, 5, 2, 4', directions: '2, 1, 2, 4, 3', arrivalTimes: '10, 20, 30, 40, 50' }, why: 'Three cars use road A, already green; the fourth needs road B, so the light switches once.' },
    { name: 'Single car on road B', raw: { cars: '7', directions: '3', arrivalTimes: '0' }, why: 'The smallest input where road A starts green, so the light must turn road B green first.' },
    { name: 'Single car on road A', raw: { cars: '4', directions: '1', arrivalTimes: '5' }, why: 'Road A is already green: the car just crosses, with no light change.' },
    { name: 'Alternating roads, equal times', raw: { cars: '1, 2, 3, 4', directions: '4, 1, 3, 2', arrivalTimes: '0, 0, 1, 1' }, why: 'Every car needs the other road, so the light switches before each one; equal times keep the list order.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const ids: number[] = [];
    while (ids.length < n) {
      const id = randInt(rand, 1, 99);
      if (!ids.includes(id)) ids.push(id);
    }
    const dirs = Array.from({ length: n }, () => randInt(rand, 1, 4));
    const times: number[] = [];
    let t = randInt(rand, 0, 10);
    for (let k = 0; k < n; k++) {
      t = Math.min(99, t + randInt(rand, 0, 12));
      times.push(t);
    }
    return { cars: ids.join(', '), directions: dirs.join(', '), arrivalTimes: times.join(', ') };
  },
});
