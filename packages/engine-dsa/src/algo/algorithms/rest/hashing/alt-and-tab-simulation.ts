import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly windows: number[];
  readonly queries: number[];
}

const MAX_N = 8;
const MAX_Q = 10;

const header = solveNote(
  'returns the order of the windows, top first, after each queried window has been brought to the top in turn',
  'windows (the starting order, top first) and queries (the windows to bring forward, in time order)',
  'A plain function fits: two lists go in and the final order comes out.',
  'Recency orderings: recently used files, the browser\'s tab history, an LRU list replayed after the fact.',
);

export const altAndTabSimulation = problem<In, number[]>({
  id: 'alt-and-tab-simulation',
  title: 'Alt and Tab Simulation',
  source: restCredit(694, 'Alt and Tab Simulation', [
    tufPage('alt-and-tab-simulation', 'Alt and Tab Simulation'),
    doocs(3237, 'Alt and Tab Simulation'),
    leetcode('alt-and-tab-simulation', 3237, 'Alt and Tab Simulation'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0694'],
  fields: [
    { name: 'windows', label: 'Windows (top first)', hint: `Each of the numbers 1 to n exactly once, in any order, separated by commas. n from 1 to ${S(MAX_N)}.` },
    { name: 'queries', label: 'Queries', hint: `Windows to bring to the top, in order: numbers from 1 to n separated by commas. 1 to ${S(MAX_Q)} of them.` },
  ],
  limits: `1–${S(MAX_N)} windows forming a permutation of 1..n; 1–${S(MAX_Q)} queries, each from 1 to n. (The original allows 10⁵ windows and 10⁵ queries.)`,
  parse(raw): Parsed<In> {
    const w = intList(raw['windows'], 'windows', { min: 1, max: MAX_N, lo: 1, hi: MAX_N });
    if (!w.ok) return w;
    const n = w.input.length;
    const seen = new Set<number>();
    for (const x of w.input) {
      if (x > n) return err('windows', `${S(x)} is larger than the number of windows (${S(n)}); the windows must be 1 to ${S(n)}, each once.`);
      if (seen.has(x)) return err('windows', `Window ${S(x)} appears twice; each of 1 to ${S(n)} must appear exactly once.`);
      seen.add(x);
    }
    const q = intList(raw['queries'], 'queries', { min: 1, max: MAX_Q, lo: 1, hi: MAX_N });
    if (!q.ok) return q;
    const bad = q.input.find((x) => x > n);
    if (bad !== undefined) return err('queries', `Window ${S(bad)} does not exist; there are only ${S(n)} windows.`);
    return { ok: true, input: { windows: w.input, queries: q.input } };
  },
  oracle({ windows, queries }) {
    const lastAsked = new Map<number, number>();
    queries.forEach((q, t) => lastAsked.set(q, t));
    const rank = (x: number): [number, number] => [lastAsked.has(x) ? -(lastAsked.get(x) ?? 0) : 1, windows.indexOf(x)];
    return [...windows].sort((a, b) => {
      const [a1, a2] = rank(a);
      const [b1, b2] = rank(b);
      return a1 !== b1 ? a1 - b1 : a2 - b2;
    });
  },
  format: (o) => o.join(', '),
  pic(v, input) {
    const order = Array.isArray(v['order']) ? (v['order'] as number[]) : Array.isArray(v['out']) ? (v['out'] as number[]) : input.windows;
    const marks: Record<string, number> = {};
    const q = typeof v['q'] === 'number' ? v['q'] : typeof v['k'] === 'number' && v['k'] >= 0 ? (input.queries[v['k']] ?? null) : typeof v['w'] === 'number' ? v['w'] : null;
    if (typeof v['at'] === 'number' && v['at'] < order.length) marks['at'] = v['at'];
    else if (q !== null && order.includes(q)) marks['top'] = order.indexOf(q);
    return arrayViz(order, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Simulate every Alt+Tab on the list',
    idea: 'Keep the window order as an array. For each query, find the window\'s position, cut it out and put it back at the front. Exactly what the screen does, but each query may scan and shift the whole list, so the cost is about n per query.',
    watch: ['q', 'at', 'order'],
    listing: `function solve({ windows, queries }) {
  const order = windows.slice();
  for (const q of queries) {
    const at = order.indexOf(q);
    order.splice(at, 1);
    order.unshift(q);
  }
  return order;
}`,
    notes: [
      header,
      N(2, 'Copies the starting order into order.', 'The simulation moves windows around, and the input must stay untouched.', 'slice() makes a shallow copy of the array.', 'Changing windows directly would alter the caller\'s data.', 'Working on a copy before simulating.'),
      N(3, 'Takes the next queried window q.', 'Queries happen one after another, so they are replayed in order.', 'for…of walks the queries from first to last.', 'Walking them backwards is the optimal idea, not a simulation.', 'Replaying a sequence of events.'),
      N(4, 'Finds at, the current position of window q.', 'It has to be cut out from wherever it is now.', 'indexOf scans from the top until it finds q; it always does, because q is a real window.', 'A map from window to position would need fixing after every move.', 'Linear search in a list.'),
      N(5, 'Removes window q from its position.', 'It is about to move to the top.', 'splice(at, 1) deletes one element and shifts the later ones up.', 'Swapping it with its neighbours one by one does the same work.', 'Deleting from the middle of an array.'),
      N(6, 'Puts window q at the top.', 'Alt+Tab brings the chosen window to the front.', 'unshift inserts at index 0, shifting every other window down.', 'Keeping the list reversed and pushing to the end would avoid that shift.', 'Move-to-front on an array.'),
      N(8, 'Returns the final order, top first.', 'Every query has been applied.', 'order is the list after the last move.', 'Returning only the top window answers a smaller question.', 'The end of a simulation.'),
    ],
    complexity: { time: 'O(n·m)', space: 'O(n)', reason: 'Each of the m queries may scan and shift the n windows; only the copied order list is kept.' },
  },
  optimal: {
    name: 'Walk the queries backwards with a seen set',
    idea: 'The last query ends on top, the latest different one under it, and so on: the final order starts with the distinct queried windows in order of their last query, newest first. Walk the queries from the end, keeping each window the first time it appears. Windows never queried keep their original relative order underneath.',
    watch: ['k', 'w', 'seen', 'out'],
    listing: `function solve({ windows, queries }) {
  const seen = new Set();
  const out = [];
  for (let k = queries.length - 1; k >= 0; k--) {
    if (!seen.has(queries[k])) {
      seen.add(queries[k]);
      out.push(queries[k]);
    }
  }
  for (const w of windows) {
    if (!seen.has(w)) {
      out.push(w);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts seen, the windows already placed.', 'A window queried several times is placed by its last query only.', 'A Set answers "already placed?" in O(1).', 'A boolean array of size n + 1 works too since windows are 1..n.', 'Deduplicating while scanning.'),
      N(3, 'Starts out, the final order built from the top down.', 'Windows are placed top first, so pushing keeps them in order.', 'A plain array that only ever grows at its end.', 'Building it bottom up and reversing at the end works too.', 'Building a result in output order.'),
      N(4, 'Walks the queries from the last one back to the first.', 'The latest query decides a window\'s place; earlier ones are overruled.', 'k starts at the last index and goes down to 0.', 'Recording each window\'s last query time in a forward pass and sorting by it costs O(m log m).', 'Reverse traversal for "last occurrence wins".'),
      N(5, 'Checks whether window queries[k] has not been placed yet.', 'Only its latest query counts; an older one must be ignored.', 'has is an O(1) set test.', 'Checking out.includes would cost O(n) per query.', 'First-time test during a reverse scan.'),
      N(6, 'Marks window queries[k] as placed.', 'Its earlier queries must now be skipped.', 'add puts it into the set.', 'Using the set alone, then rebuilding order from it, would lose the order.', 'Recording that an item is handled.'),
      N(7, 'Places window queries[k] next, below the windows placed before it.', 'Walking backwards, each new window was brought up earlier than the ones already placed, so it sits lower.', 'push appends to the end of out.', 'unshift with a forward scan would cost O(n) per query.', 'Emitting items in final order.'),
      N(10, 'Takes each window w in its starting order.', 'Windows never queried stay in their original relative order beneath the queried ones.', 'for…of walks the starting order top first.', 'Sorting the leftovers would break their original order.', 'Appending the untouched items.'),
      N(11, 'Checks whether window w was never queried.', 'Queried windows are already placed above.', 'has is an O(1) set test.', 'A boolean array indexed by window works the same.', 'Filtering out items already handled.'),
      N(12, 'Places window w below everything so far.', 'Untouched windows keep their order under all queried ones.', 'push appends to out.', 'filter + concat does the same in one expression.', 'Emitting the remaining items in order.'),
      N(15, 'Returns the final order, top first.', 'Every window is placed exactly once.', 'out has all n windows: queried ones first, the rest after.', 'Returning only the queried part would drop windows.', 'The end of a reverse-scan construction.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(m)', reason: 'One backward pass over the m queries and one pass over the n windows, with O(1) set operations; the set holds at most m distinct queried windows (plus the n-long output).' },
  },
  teaching: {
    statement: 'Your screen shows n windows, numbered 1 to n, stacked in the order given by windows (top first). Each query names a window that you switch to with Alt+Tab: it jumps to the top and the others keep their order beneath it. Process every query in order and return the final stacking, top first.',
    inputFormat: 'windows: a permutation of 1..n, top first. queries: window numbers in the order they are switched to.',
    outputFormat: 'The window numbers in their final order, top first, separated by commas.',
    intuition: 'After all the switches, the window queried last is on top, then the most recent different one, and so on: only each window\'s last query matters. Reading the queries backwards and keeping first sightings gives exactly that order; the windows nobody touched follow in their original order.',
    bruteForce: 'Simulate: find the window, cut it out, put it in front: O(n) per query, O(n·m) in all.',
    optimal: 'Scan the queries backwards with a set of placed windows, then append the untouched windows: O(n + m).',
    edgeCases: ['One window and one query: the answer is just [1].', 'Querying the window already on top changes nothing.', 'The same window queried many times is placed by its last query only.', 'Windows never queried keep their original relative order at the bottom.'],
    mistakes: ['Scanning the queries forwards and keeping the first sighting, which uses the oldest query instead of the newest.', 'Sorting the untouched windows by number instead of keeping their original order.', 'Placing a repeated window twice.'],
    hints: ['After the last query, which window is on top? Which one is directly under it?', 'Does a window\'s earlier query matter once it has been queried again later?'],
    interview: 'Show the simulation first and point out its O(n·m) cost. Then observe that only the last query of each window matters, so a reverse scan with a set builds the top of the stack in O(m), and the rest is the original order.',
  },
  examples: [
    { name: 'Repeats and untouched windows', raw: { windows: '3, 1, 5, 2, 4', queries: '2, 4, 2, 5' }, why: 'Window 2 is queried twice and only its later query counts; windows 3 and 1 are never queried and stay at the bottom in their order.' },
    { name: 'Smallest case', raw: { windows: '1', queries: '1' }, why: 'One window and one query: nothing can move.' },
    { name: 'Top window queried', raw: { windows: '2, 3, 1', queries: '2, 2' }, why: 'Switching to the window already on top leaves the order unchanged.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const w = Array.from({ length: n }, (_, k) => k + 1);
    for (let k = n - 1; k > 0; k--) {
      const r = randInt(rand, 0, k);
      const t = w[k] ?? 1;
      w[k] = w[r] ?? 1;
      w[r] = t;
    }
    const m = randInt(rand, 1, MAX_Q);
    const q = Array.from({ length: m }, () => randInt(rand, 1, n));
    return { windows: w.join(', '), queries: q.join(', ') };
  },
});
