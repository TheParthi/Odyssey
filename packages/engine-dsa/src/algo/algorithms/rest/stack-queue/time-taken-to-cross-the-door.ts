import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly arrival: number[];
  readonly state: number[];
}

const MAX_N = 8;

const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);

/** People as tokens (the one being looked at marked), the waiting line in the middle, crossing times below. */
function draw(input: In, at: number | null, waiting: ReadonlyArray<string>, ans: ReadonlyArray<number>, done: (k: number) => boolean): Viz {
  return {
    kind: 'stack',
    tokens: input.arrival.map((a, k) => `#${S(k)} ${input.state[k] === 1 ? 'out' : 'in'} @${S(a)}`),
    at: at !== null && at >= 0 && at < input.arrival.length ? at : null,
    stack: [...waiting],
    output: input.arrival.map((_, k) => (done(k) ? S(ans[k] ?? '') : '')),
  };
}

const header = solveNote(
  'returns, for every person, the second at which they pass through the door',
  'arrival (sorted arrival seconds) and state (0 = wants to enter, 1 = wants to leave)',
  'A plain function replaying the clock second by second matches how the rules are stated.',
  'Single-server scheduling with priorities: one lane, one item per tick, rules for ties.',
);

export const timeTakenToCrossTheDoor = problem<In, number[]>({
  id: 'time-taken-to-cross-the-door',
  title: 'Time Taken to Cross the Door',
  source: restCredit(490, 'Time Taken to Cross the Door', [
    tufPage('time-taken-to-cross-doors', 'Time Taken to Cross Doors'),
    doocs(2534, 'Time Taken to Cross the Door'),
    leetcode('time-taken-to-cross-the-door', 2534, 'Time Taken to Cross the Door'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t0490'],
  fields: [
    { name: 'arrival', label: 'Arrival seconds', hint: `Whole numbers from 0 to n (n = how many people), never going down, separated by commas. 1 to ${S(MAX_N)} of them.` },
    { name: 'state', label: 'Direction', hint: 'One 0 or 1 per person, in the same order: 0 = wants to enter, 1 = wants to leave.' },
  ],
  limits: `1–${S(MAX_N)} people; arrival[i] from 0 to n in non-decreasing order; state[i] is 0 or 1. (The original allows 10⁵ people.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['arrival'], 'arrival', { min: 1, max: MAX_N, lo: 0, hi: MAX_N });
    if (!a.ok) return a;
    const n = a.input.length;
    const big = a.input.find((x) => x > n);
    if (big !== undefined) return err('arrival', `${S(big)} is later than ${S(n)}, the number of people; arrivals go from 0 to n.`);
    for (let k = 1; k < n; k++) {
      if ((a.input[k] ?? 0) < (a.input[k - 1] ?? 0)) return err('arrival', `Arrivals must never go down: ${S(a.input[k] ?? 0)} comes after ${S(a.input[k - 1] ?? 0)}.`);
    }
    const s = intList(raw['state'], 'state', { min: 1, max: MAX_N, lo: 0, hi: 1 });
    if (!s.ok) return s;
    if (s.input.length !== n) return err('state', `Give one direction per person: ${S(n)} arrivals but ${S(s.input.length)} directions.`);
    return { ok: true, input: { arrival: a.input, state: s.input } };
  },
  oracle({ arrival, state }) {
    const n = arrival.length;
    const crossed: Array<number | undefined> = Array.from({ length: n }, () => undefined);
    let prev: 'idle' | 'in' | 'out' = 'idle';
    for (let sec = 0; crossed.some((c) => c === undefined); sec++) {
      const ready = arrival.map((_, k) => k).filter((k) => crossed[k] === undefined && (arrival[k] ?? 0) <= sec);
      const ins = ready.filter((k) => state[k] === 0);
      const outs = ready.filter((k) => state[k] === 1);
      let who: number | undefined;
      if (ins.length > 0 && outs.length > 0) who = prev === 'in' ? ins[0] : outs[0];
      else who = ins[0] ?? outs[0];
      if (who === undefined) {
        prev = 'idle';
      } else {
        crossed[who] = sec;
        prev = state[who] === 0 ? 'in' : 'out';
      }
    }
    return crossed.map((c) => c ?? -1);
  },
  format: (o) => o.join(', '),
  pic(v, input) {
    const q = Array.isArray(v['q']) ? (v['q'] as unknown[]) : [];
    const head = nums(v['head']);
    const waiting: string[] = [];
    for (const d of [0, 1]) {
      const line = nums(q[d]).slice(head[d] ?? 0);
      for (const k of line) waiting.push(`${d === 0 ? 'in' : 'out'} #${S(k)}`);
    }
    const ans = nums(v['ans']);
    const i = v['i'];
    return draw(input, typeof i === 'number' ? i : null, waiting, ans, (k) => ans[k] !== undefined && ans[k] !== -1);
  },
  brute: {
    name: 'Scan everyone every second',
    idea: 'Run the clock one second at a time. Each second, look at every person who has arrived and not crossed yet, and pick the one the rules prefer: the earliest of the favoured direction if anyone wants that way, otherwise the earliest of the other. Simple, but each second costs O(n).',
    watch: ['n', 'ans', 'left', 't', 'last', 'pick', 'i'],
    pic(v, input) {
      const ans = nums(v['ans']);
      const t = typeof v['t'] === 'number' ? v['t'] : 0;
      const waiting = input.arrival.flatMap((a, k) => (ans[k] === -1 && a <= t ? [`${input.state[k] === 1 ? 'out' : 'in'} #${S(k)}`] : []));
      const pick = v['pick'];
      if (typeof pick === 'number' && pick >= 0 && ans[pick] === -1) waiting.unshift(`chosen so far: #${S(pick)}`);
      const i = v['i'];
      return draw(input, typeof i === 'number' ? i : null, waiting, ans, (k) => ans[k] !== undefined && ans[k] !== -1);
    },
    listing: `function solve({ arrival, state }) {
  const n = arrival.length;
  const ans = new Array(n).fill(-1);
  let left = n;
  let t = 0;
  let last = 1;
  let pick = -1;
  let i = 0;
  while (left > 0) {
    pick = -1;
    for (i = 0; i < n; i++) {
      if (ans[i] === -1 && arrival[i] <= t) {
        if (pick === -1 || (state[pick] !== last && state[i] === last)) {
          pick = i;
        }
      }
    }
    if (pick === -1) {
      last = 1;
    } else {
      ans[pick] = t;
      last = state[pick];
      left--;
    }
    t++;
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Stores the number of people, n.', 'Loops below run over every person by index.', 'arrival has one entry per person.', 'Reading arrival.length each time works but repeats itself.', 'Naming the input size once.'),
      N(3, 'Makes ans, one crossing second per person, all -1 for "not yet".', 'The answer lists a second for each person, and -1 marks who still waits.', 'new Array(n).fill(-1) gives n slots holding -1.', 'A separate boolean array for "crossed" would also work, with one more array.', 'A result array that doubles as a "done" marker.'),
      N(4, 'Counts the people still to cross, left.', 'The clock stops once nobody is left.', 'Starts at n and drops by one per crossing.', 'Checking ans for any -1 each second costs O(n) more.', 'A countdown that ends a simulation.'),
      N(5, 'Starts the clock t at second 0.', 'The earliest arrival is at second 0 or later.', 't goes up by one per pass of the main loop.', 'Jumping to the next arrival when the door is idle is faster, but must reset the priority.', 'A discrete clock for a simulation.'),
      N(6, 'Sets last, the direction that has priority, to 1 (leaving).', 'Before anyone has used the door it counts as unused, and an unused door favours people leaving.', '0 means entering, 1 means leaving.', 'A separate "idle" value would also work, but idle and "last was leaving" act the same.', 'Encoding a tie rule as a remembered state.'),
      N(7, 'Declares pick, the person chosen this second, before the loop.', 'It is reset every second; declaring it outside keeps it visible on every step.', '-1 means nobody chosen yet.', 'Declaring it inside the loop works but hides it between seconds.', 'A per-round choice with a "none" value.'),
      N(8, 'Declares i, the person index used by the scan.', 'Declaring it outside keeps its value visible between scans.', 'The for loop below reuses it.', 'A for (let i …) scoped to the loop is the usual style.', 'A shared loop index.'),
      N(9, 'Runs one pass per second while someone has not crossed.', 'Each second at most one person crosses.', 'left reaches 0 exactly when everyone has crossed.', 'A for loop over t would need its own stop test.', 'The main loop of a clock simulation.'),
      N(10, 'Clears pick for this second.', 'Last second\'s choice must not carry over.', 'Back to -1, meaning nobody chosen.', 'Forgetting this would make someone cross twice.', 'Resetting a per-round choice.'),
      N(11, 'Looks at every person i in index order.', 'Everybody who has arrived and not crossed is a candidate.', 'i goes from 0 to n - 1.', 'Keeping queues of waiting people avoids this full scan (the optimal method).', 'A full scan for the best candidate.'),
      N(12, 'Checks that person i is waiting: not crossed and already arrived.', 'Only waiting people may use the door this second.', 'ans[i] is -1 until they cross; arrival[i] <= t means they are there.', 'Testing arrival[i] < t would make people wait one second too long.', 'Filtering candidates.'),
      N(13, 'Checks whether i should replace the current pick.', 'The first waiting person is taken; a later one wins only if they go the favoured way and the current pick does not.', 'Scanning by index means the earliest person of each direction is met first.', 'Sorting candidates by (direction, index) does the same with more work.', 'Choosing by priority, then by index.'),
      N(14, 'Makes person i the pick.', 'They are the best choice seen so far.', 'A plain assignment of the index.', 'Storing the direction too would save a lookup later.', 'Updating the best candidate.'),
      N(18, 'Checks whether nobody was waiting this second.', 'An idle second changes the rule for the next one.', 'pick is still -1 when no candidate was found.', 'Checking a separate counter of waiting people works too.', 'Handling an empty round.'),
      N(19, 'Resets the priority to leaving.', 'After an unused second, people leaving go first again.', 'last becomes 1, the code for leaving.', 'Leaving last unchanged would wrongly keep a stale priority.', 'Resetting state after an idle tick.'),
      N(21, 'Records that the pick crosses at second t.', 'This is the answer for that person.', 'ans[pick] changes from -1 to t, which also marks them done.', 'Pushing to a list of events would need sorting back by person.', 'Recording a scheduled event.'),
      N(22, 'Remembers the direction just used as the new priority.', 'The next second favours the same direction as this one.', 'state[pick] is 0 or 1.', 'Storing the person instead of the direction needs one more lookup.', 'Carrying state into the next round.'),
      N(23, 'One fewer person still has to cross.', 'The loop must stop when nobody is left.', 'left drops by one.', 'Counting ans entries that are -1 each time costs O(n).', 'Counting down work remaining.'),
      N(25, 'Moves the clock on by one second.', 'The door serves one person per second.', 't grows by one at the end of every pass.', 'Jumping straight to the next arrival would skip idle seconds faster.', 'Advancing a simulation clock.'),
      N(27, 'Returns the crossing second of every person.', 'Everyone has crossed, so every slot is filled.', 'ans is in person order, as asked.', 'Returning the crossing order instead would answer another question.', 'The end of a simulation.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'The clock runs at most about 2n seconds (arrivals are at most n, and one person crosses per busy second); each second scans all n people.' },
  },
  optimal: {
    name: 'Two queues and one clock',
    idea: 'Keep one queue of people waiting to enter and one of people waiting to leave, each in index order. Each second, first add everyone who has just arrived to their queue, then serve the front of the favoured queue if both have people, or the only non-empty queue, or note an idle second. Every person is queued and served once, and the clock runs at most about 2n seconds: O(n).',
    watch: ['n', 'ans', 'q', 'head', 't', 'last', 'i', 'w0', 'w1'],
    listing: `function solve({ arrival, state }) {
  const n = arrival.length;
  const ans = new Array(n).fill(-1);
  const q = [[], []];
  const head = [0, 0];
  let t = 0;
  let last = 1;
  let i = 0;
  let w0 = false;
  let w1 = false;
  while (i < n || head[0] < q[0].length || head[1] < q[1].length) {
    while (i < n && arrival[i] <= t) {
      q[state[i]].push(i);
      i++;
    }
    w0 = head[0] < q[0].length;
    w1 = head[1] < q[1].length;
    if (w0 && w1) {
      ans[q[last][head[last]]] = t;
      head[last]++;
    } else if (w0 || w1) {
      last = w0 ? 0 : 1;
      ans[q[last][head[last]]] = t;
      head[last]++;
    } else {
      last = 1;
    }
    t++;
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Stores the number of people, n.', 'The arrival pointer i stops at n.', 'arrival has one entry per person.', 'Reading arrival.length each time works but repeats itself.', 'Naming the input size once.'),
      N(3, 'Makes ans, one crossing second per person, all -1 for "not yet".', 'Each person gets their second exactly once, when served.', 'new Array(n).fill(-1) gives n slots.', 'Filling with 0 would also work here, since every slot gets written.', 'A result array indexed by person.'),
      N(4, 'Makes two queues: q[0] for entering, q[1] for leaving.', 'Within one direction people go in index order, which is arrival order, so a queue fits.', 'Indexing by state means q[state[i]] picks the right queue with no if.', 'Two separately named arrays need a branch every time.', 'One queue per class of request.'),
      N(5, 'Makes head, the front position of each queue.', 'Moving a front pointer is O(1), while shift() on an array is O(n).', 'head[d] is the index of the next person to serve in q[d].', 'A real deque class would hide the pointer.', 'An array-backed queue with a head index.'),
      N(6, 'Starts the clock t at second 0.', 'The earliest possible arrival is second 0.', 't grows by one per pass.', 'Skipping idle seconds is possible but must still reset the priority.', 'A discrete clock for a simulation.'),
      N(7, 'Sets last, the favoured direction, to 1 (leaving).', 'An unused door favours leaving, and the door starts unused.', '0 = entering, 1 = leaving.', 'A three-state value (idle / in / out) works too; idle and out behave the same.', 'Encoding a tie rule as remembered state.'),
      N(8, 'Starts i, the next person not yet queued, at 0.', 'arrival is sorted, so people join the queues in index order.', 'i only moves forward.', 'Scanning every person each second is the brute force.', 'A pointer over sorted events.'),
      N(9, 'Declares w0, "someone waits to enter", before the loop.', 'It is set every second and stays visible on every step.', 'A boolean, false until the first check.', 'Declaring it inside the loop works but hides it between seconds.', 'A per-round flag.'),
      N(10, 'Declares w1, "someone waits to leave".', 'Together with w0 it picks one of three cases each second.', 'A boolean, false until the first check.', 'Computing the lengths inside each if repeats work.', 'A per-round flag.'),
      N(11, 'Runs while someone has not arrived yet or someone still waits.', 'When both queues are empty and everyone has arrived, every person has crossed.', 'head[d] < q[d].length means queue d is not empty.', 'Counting served people up to n is another stop test.', 'The main loop of a clock simulation.'),
      N(12, 'Checks whether person i has arrived by second t.', 'Everyone who has arrived must be in a queue before anyone is served.', 'arrival is sorted, so the first not-yet-arrived person stops the loop.', 'Queuing people at the moment of serving would mix up the order.', 'Draining due events from a sorted list.'),
      N(13, 'Puts person i at the back of their direction\'s queue.', 'They wait behind everyone of the same direction with a smaller index.', 'state[i] (0 or 1) chooses the queue.', 'A single queue would need a search for the first person of the favoured direction.', 'Enqueueing an arrival.'),
      N(14, 'Moves i on to the next person.', 'Each person is queued exactly once.', 'i grows by one after each queued person.', 'Removing people from arrival would change the input.', 'Advancing an event pointer.'),
      N(16, 'Sets w0: is anyone waiting to enter?', 'Which case applies depends on which queues are non-empty.', 'The queue is non-empty while its head is before its end.', 'q[0].length > 0 would be wrong, as served people stay in the array.', 'Testing a head-index queue for emptiness.'),
      N(17, 'Sets w1: is anyone waiting to leave?', 'Same test for the leaving queue.', 'Compares head[1] with q[1].length.', 'Checking inside each if would repeat it.', 'Testing a head-index queue for emptiness.'),
      N(18, 'Checks whether people wait in both directions.', 'Then the rule decides: the direction used last second goes first (leaving if the door was idle).', 'Both flags must be true.', 'Testing w0 and w1 separately in nested ifs reads worse.', 'Resolving a conflict by a remembered priority.'),
      N(19, 'Gives the front person of the favoured queue second t.', 'last already holds the favoured direction.', 'q[last][head[last]] is that queue\'s front person.', 'shift() would remove them but costs O(n).', 'Serving the front of a queue.'),
      N(20, 'Moves that queue\'s front past the person just served.', 'They have crossed and must not be served again.', 'head[last] grows by one.', 'Deleting from the array would shift the others.', 'Dequeuing with a head index.'),
      N(21, 'Checks whether exactly one direction has people waiting.', 'Then there is no conflict: that direction goes.', 'At least one flag is true here (both cannot be, as the first case caught that).', 'Writing (w0 && !w1) and (w1 && !w0) as two cases repeats the serving code.', 'The no-conflict case.'),
      N(22, 'Sets last to the direction that has people.', 'This direction is used now, so it is favoured next second.', 'w0 true means entering (0), otherwise leaving (1).', 'Keeping the old last would serve from an empty queue.', 'Updating the priority to the direction used.'),
      N(23, 'Gives that queue\'s front person second t.', 'They are the earliest waiting person in that direction.', 'Same lookup as in the conflict case.', 'A helper function would remove the repeated line but add a call.', 'Serving the front of a queue.'),
      N(24, 'Moves that queue\'s front on by one.', 'The served person must not be served again.', 'head[last] grows by one.', 'shift() would cost O(n).', 'Dequeuing with a head index.'),
      N(26, 'Resets the favoured direction to leaving.', 'The door was idle this second, and an idle door favours leaving next time.', 'last becomes 1, the code for leaving.', 'Forgetting this keeps an old "entering" priority across a gap, which is wrong.', 'Resetting state after an idle tick.'),
      N(28, 'Moves the clock on by one second.', 'One person at most crosses per second.', 't grows by one at the end of every pass.', 'Jumping t to arrival[i] when idle is fine as long as last is reset.', 'Advancing a simulation clock.'),
      N(30, 'Returns every person\'s crossing second.', 'Both queues are empty and everyone has arrived, so all are served.', 'ans is in person order.', 'Returning the order of crossing would answer a different question.', 'The end of a simulation.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each person is queued once and served once; the clock runs at most max(arrival) + n ≤ 2n seconds. The two queues and ans hold n entries.' },
  },
  teaching: {
    statement: 'n people, numbered 0 to n - 1, come to a single door. Person i arrives at second arrival[i] (the list never goes down) and wants to enter (state 0) or leave (state 1). The door lets one person through per second. When several people are waiting: if the door was idle the second before, a leaver goes first; if it was used to enter, an enterer goes first; if it was used to leave, a leaver goes first. Within one direction the smaller index goes first. Return the second at which each person passes.',
    inputFormat: 'arrival: n whole numbers from 0 to n, never going down. state: n values, each 0 (enter) or 1 (leave).',
    outputFormat: 'n whole numbers separated by commas: the second at which person 0, 1, … passes the door.',
    intuition: 'People of one direction always leave in index order, so each direction is just a queue. The only real decision is which queue to serve, and that depends on one remembered value: the direction used last second (reset to "leave" after an idle second).',
    bruteForce: 'Each second, scan all n people for waiting ones and pick by the rules: O(n) per second, about 2n seconds, O(n²) total.',
    optimal: 'Two queues fed by a pointer over the sorted arrivals, one served per second: O(n) time and memory.',
    edgeCases: ['A single person: they pass at their arrival second.', 'Nobody waiting for a second resets the priority to leaving, even if the last person entered.', 'Everyone arrives at second 0: they are served one per second with the tie rules.', 'arrival is sorted, so a simple pointer can feed the queues.'],
    mistakes: ['Forgetting to reset the priority to leaving after an idle second.', 'Serving before queuing everyone who arrived at this same second.', 'Using shift() on large arrays, which makes each dequeue O(n).'],
    hints: ['Within one direction, who goes first? Does that order ever change?', 'What is the smallest piece of history you need to remember from the previous second?'],
    interview: 'Restate the three tie rules and confirm that an idle second counts as "not used". Simulate with two queues and a clock; mention that idle stretches can be skipped by jumping t to the next arrival, as long as the priority is reset.',
  },
  examples: [
    { name: 'Leaving wins at the start, then entering keeps the door', raw: { arrival: '0, 0, 1, 1, 3', state: '0, 1, 0, 1, 0' }, why: 'At second 0 the door counts as idle, so person 1 leaves first; leavers keep the door at second 1; then the enterers go in index order. Answer: 2, 0, 3, 1, 4.' },
    { name: 'An idle second resets the priority', raw: { arrival: '0, 0, 3, 3', state: '0, 0, 0, 1' }, why: 'Two enterers use seconds 0 and 1; second 2 is idle, so at second 3 the leaver beats the enterer. Answer: 0, 1, 4, 3.' },
    { name: 'One person who arrives late', raw: { arrival: '1', state: '1' }, why: 'The smallest case: second 0 is idle and the person passes at second 1.' },
    { name: 'Entering keeps its priority', raw: { arrival: '0, 1, 1', state: '0, 1, 0' }, why: 'The door was used to enter at second 0, so at second 1 the enterer (person 2) beats the leaver. Answer: 0, 2, 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const arrival = Array.from({ length: n }, () => randInt(rand, 0, n)).sort((a, b) => a - b);
    const state = Array.from({ length: n }, () => randInt(rand, 0, 1));
    return { arrival: arrival.join(', '), state: state.join(', ') };
  },
});
