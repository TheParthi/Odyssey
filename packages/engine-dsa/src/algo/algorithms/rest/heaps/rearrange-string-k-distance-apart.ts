import { word } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
  readonly k: number;
}

const header = solveNote(
  'rearranges the letters of s so equal letters stand at least k places apart, or returns an empty string when that cannot be done',
  's and k',
  'A plain function; the letter counts live in a 26-slot array indexed by letter.',
  'Spacing out repeated items: tasks that need a cool-down, ads that must not repeat too soon, songs by the same artist.',
);

const letter = (i: number): string => String.fromCharCode(97 + i);
const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);

function bruteTally(v: Vars, input: In): Viz {
  const cnt = nums(v['cnt']);
  const row = cnt.length === 26 ? cnt : new Array<number>(26).fill(0);
  const marks: Record<string, number> = {};
  if (typeof v['c'] === 'number' && v['c'] < 26) marks['c'] = v['c'];
  if (typeof v['pick'] === 'number' && v['pick'] >= 0) marks['pick'] = v['pick'];
  void input;
  return arrayViz(row, { marks, highlight: Object.values(marks) });
}

function heapPic(v: Vars, input: In): Viz {
  if (!Array.isArray(v['heap'])) return bruteTally(v, input);
  const heap = nums(v['heap']);
  const cnt = nums(v['cnt']);
  const highlight: number[] = [];
  for (const key of ['c', 'p']) {
    const at = v[key];
    if (typeof at === 'number' && at >= 0 && at < heap.length && !highlight.includes(at)) highlight.push(at);
  }
  const pending = [
    `heap letters: ${heap.map((i) => `${letter(i)}×${S(cnt[i] ?? 0)}`).join(', ') || '(none)'}`,
    `cooling down: ${nums(v['wait']).map(letter).join(', ') || '(none)'}`,
    `built so far: "${typeof v['out'] === 'string' ? v['out'] : ''}"`,
  ];
  return { kind: 'heap', values: heap.map((i) => cnt[i] ?? 0), highlight, pending, output: [] };
}

/**
 * Independent answer: decide possibility by the counting rule (the most frequent letter, f times,
 * needs (f - 1)·k + (number of letters with count f) places), then build the arrangement by
 * sorting the available letters at every position; the result is checked before it is returned.
 */
function oracleOf({ s, k }: In): string {
  const count = new Map<string, number>();
  for (const ch of s) count.set(ch, (count.get(ch) ?? 0) + 1);
  const top = Math.max(...count.values());
  const ties = [...count.values()].filter((f) => f === top).length;
  if ((top - 1) * k + ties > s.length) return '';
  const lastAt = new Map<string, number>();
  let out = '';
  for (let pos = 0; pos < s.length; pos++) {
    const ready = [...count.entries()]
      .filter(([ch, f]) => f > 0 && (lastAt.get(ch) === undefined || pos - (lastAt.get(ch) ?? 0) >= k))
      .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    const first = ready[0];
    if (first === undefined) throw new Error('oracle: the counting rule said possible, but no letter was ready');
    out += first[0];
    count.set(first[0], first[1] - 1);
    lastAt.set(first[0], pos);
  }
  const seen = new Map<string, number>();
  for (let i = 0; i < out.length; i++) {
    const ch = out[i] ?? '';
    const prev = seen.get(ch);
    if (prev !== undefined && i - prev < k) throw new Error('oracle: built an arrangement that breaks the distance rule');
    seen.set(ch, i);
  }
  if ([...out].sort().join('') !== [...s].sort().join('')) throw new Error('oracle: the arrangement does not use the same letters');
  return out;
}

export const rearrangeStringKDistanceApart = problem<In, string>({
  id: 'rearrange-string-k-distance-apart',
  title: 'Rearrange String k Distance Apart',
  source: restCredit(374, 'Rearrange String k Distance Apart', [
    tufPage('rearrange-string-k-distance-apart', 'Rearrange String k Distance Apart'),
    doocs(358, 'Rearrange String k Distance Apart'),
    leetcode('rearrange-string-k-distance-apart', 358, 'Rearrange String k Distance Apart'),
  ]),
  family: 'heap',
  catalogueIds: ['t0374'],
  fields: [
    { name: 's', label: 'Letters', hint: 'Lowercase letters a–z, 1 to 10 of them, e.g. aaabbc.' },
    { name: 'k', label: 'Distance k', hint: 'A whole number from 0 up to the length of the text: equal letters must be at least this many places apart.' },
  ],
  limits: '1–10 lowercase letters; k from 0 to the length of s. (The original allows 300,000 letters; ten keeps every heap step readable.) Many arrangements can be valid, so Odyssey fixes one: at each position take the ready letter with the most copies left, and the earlier letter of the alphabet on a tie.',
  parse(raw): Parsed<In> {
    const s = word(raw['s'], 's', { min: 1, max: 10, alphabet: /^[a-z]+$/, describe: 'lowercase letters a–z' });
    if (!s.ok) return s;
    const k = intValue(raw['k'], 'k', 0, s.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { s: s.input, k: k.input } };
  },
  oracle: oracleOf,
  format: (o) => (o === '' ? '"" (impossible)' : o),
  pic: heapPic,
  brute: {
    name: 'Scan all 26 letters for every position',
    idea: 'Fill the answer one position at a time. For each position look at all 26 letters, keep only those with copies left whose last use is at least k places back, and take the one with the most copies left (the earlier letter on a tie). If no letter is ready, the arrangement is impossible.',
    watch: ['ch', 'cnt', 'last', 'pos', 'c', 'pick', 'out'],
    listing: `function solve({ s, k }) {
  const cnt = new Array(26).fill(0);
  const last = new Array(26).fill(-Infinity);
  let ch = '';
  let out = '';
  let pick = -1;
  let pos = 0;
  let c = 0;
  for (ch of s) {
    cnt[ch.charCodeAt(0) - 97]++;
  }
  for (pos = 0; pos < s.length; pos++) {
    pick = -1;
    for (c = 0; c < 26; c++) {
      if (cnt[c] > 0 && pos - last[c] >= k && (pick === -1 || cnt[c] > cnt[pick])) {
        pick = c;
      }
    }
    if (pick === -1) {
      return '';
    }
    out += String.fromCharCode(97 + pick);
    cnt[pick]--;
    last[pick] = pos;
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates a count for each of the 26 letters, all zero.', 'The choice at every position depends on how many copies of each letter are still unplaced.', 'Index 0 is a, index 25 is z.', 'A Map from letter to count works too; a fixed array is simpler for 26 letters.', 'Counting characters from a small alphabet.'),
      N(3, 'Creates the position where each letter was last placed, -Infinity for never.', 'A letter is ready only if its last use is at least k places back.', '-Infinity makes pos - last[c] infinite, so an unused letter is always ready.', 'Using -k as the start value would also work but is easier to get wrong.', 'Tracking the last time each item was used.'),
      N(4, 'Declares ch, the letter being counted.', 'Declaring every loop variable up front keeps it readable on every step of the trace.', 'Starts as an empty string; the counting loop fills it.', 'for (const ch of s) is the usual style; it hides ch before and after the loop.', 'Declaring loop variables before a traced loop.'),
      N(5, 'Starts the answer as an empty string.', 'Letters are appended one position at a time.', 'out grows by one letter per pass of the position loop.', 'An array of letters joined at the end works the same.', 'Building a result left to right.'),
      N(6, 'Declares pick, the letter chosen for the current position.', 'Declaring it outside the loop keeps it visible after the scan and on every trace step.', '-1 means "no letter chosen yet".', 'null works as the marker too, at the cost of a different type.', 'A sentinel for "nothing found yet".'),
      N(7, 'Declares pos, the position being filled.', 'Declared up front so the trace can show it on every step.', 'Starts at 0; the position loop moves it along.', 'A let inside the for header is the usual style and works the same.', 'Declaring loop variables before a traced loop.'),
      N(8, 'Declares c, the letter being examined in the scan.', 'Declared up front so the trace can show it on every step.', 'Starts at 0; the scan runs it from 0 to 25.', 'A let inside the for header is the usual style and works the same.', 'Declaring loop variables before a traced loop.'),
      N(9, 'Reads each letter of s.', 'Every letter has to be counted before any placement is decided.', 'for...of walks the characters of the string.', 'An index loop works the same; the index is not needed.', 'Building a frequency table.'),
      N(10, 'Adds one to that letter\'s count.', 'The count says how many copies still need a place.', 'charCodeAt(0) - 97 turns a into 0, b into 1, and so on.', 'cnt[ch] on a plain object would need string keys.', 'Building a frequency table.'),
      N(12, 'Moves to the next position of the answer.', 'Every one of the s.length positions needs exactly one letter.', 'pos runs from 0 to s.length - 1.', 'Stopping early when counts run out works too, but every letter must be placed anyway.', 'Filling a sequence slot by slot.'),
      N(13, 'Clears the choice for this position.', 'The scan below starts with no candidate.', 'pick goes back to -1.', 'Forgetting this would carry the last position\'s choice forward.', 'Resetting a running best before a scan.'),
      N(14, 'Looks at each of the 26 letters in alphabet order.', 'Any of them might be the best ready letter for this position.', 'c runs from 0 (a) to 25 (z).', 'Scanning only the letters that occur would save time but not change the result.', 'A full scan over a small alphabet.'),
      N(15, 'Checks whether letter c is ready and better than the current pick.', 'Ready means copies are left and its last use is at least k places back; better means more copies left.', 'A strict > keeps the earlier letter on a tie, because the scan meets it first.', 'Using >= would prefer the later letter on ties and give a different, also valid, answer.', 'Filtering candidates and keeping the best in one test.'),
      N(16, 'Makes c the chosen letter so far.', 'It is ready and has the most copies left among the letters seen in this scan.', 'pick takes the value of c.', 'Storing the count too would save a lookup but adds a variable.', 'Updating a running best.'),
      N(19, 'Checks whether no letter was ready at all.', 'Then this position cannot be filled without breaking the distance rule.', 'pick is still -1 after the scan.', 'Placing any letter anyway would produce an invalid answer.', 'Detecting a dead end in a greedy build.'),
      N(20, 'Returns the empty string to say the arrangement is impossible.', 'Taking the most plentiful ready letter first is never worse, so failing here means no arrangement exists.', 'An empty string is the agreed "impossible" answer.', 'Returning null would need a different output type.', 'Reporting failure from a greedy construction.'),
      N(22, 'Appends the chosen letter to the answer.', 'This position is now filled.', 'String.fromCharCode(97 + pick) turns 0 into a, 1 into b, and so on.', 'Building an array and joining at the end avoids repeated string copies.', 'Building a result left to right.'),
      N(23, 'Uses up one copy of the chosen letter.', 'One fewer copy now waits for a place.', 'cnt[pick] goes down by one.', 'Recounting from s each time would be much slower.', 'Consuming an item from a tally.'),
      N(24, 'Remembers where the letter was just placed.', 'The next copy must be at least k places after this position.', 'last[pick] becomes pos.', 'Storing the position when it is next allowed (pos + k) is an equivalent choice.', 'Recording the last use for a cool-down rule.'),
      N(26, 'Returns the finished arrangement.', 'Every position was filled with a ready letter, so equal letters are at least k apart.', 'out holds all the letters of s.', 'Returning the list of positions would need a different output.', 'Ending a greedy construction.'),
    ],
    complexity: { time: 'O(n · σ)', space: 'O(σ)', reason: 'Each of the n positions scans all σ = 26 letters; the count and last-use arrays have one slot per letter of the alphabet.' },
  },
  optimal: {
    name: 'Max-heap of ready letters plus a cool-down queue',
    idea: 'Keep the ready letters in a max-heap ordered by copies left (earlier letter first on a tie), so the best ready letter is always on top. A letter just placed goes into a queue; once k letters have been placed after it joined, it leaves the queue and, if copies remain, goes back into the heap. If the heap empties before the string is built, the arrangement is impossible.',
    watch: ['ch', 'cnt', 'heap', 'c', 'p', 'top', 'last', 'i', 'wait', 'out', 'x', 'back'],
    listing: `function solve({ s, k }) {
  const cnt = new Array(26).fill(0);
  const heap = [];
  const wait = [];
  let out = '';
  let ch = '';
  let i = 0;
  let c = 0;
  let p = 0;
  let top = -1;
  let last = -1;
  let x = -1;
  let back = -1;
  for (ch of s) {
    cnt[ch.charCodeAt(0) - 97]++;
  }
  function push(x) {
    heap.push(x);
    c = heap.length - 1;
    p = (c - 1) >> 1;
    while (c > 0 && cnt[heap[c]] * 26 - heap[c] > cnt[heap[p]] * 26 - heap[p]) {
      [heap[c], heap[p]] = [heap[p], heap[c]];
      c = p;
      p = (c - 1) >> 1;
    }
  }
  function pop() {
    top = heap[0];
    last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      p = 0;
      c = 1;
      while (c < heap.length) {
        if (c + 1 < heap.length && cnt[heap[c + 1]] * 26 - heap[c + 1] > cnt[heap[c]] * 26 - heap[c]) {
          c = c + 1;
        }
        if (cnt[heap[p]] * 26 - heap[p] > cnt[heap[c]] * 26 - heap[c]) {
          break;
        }
        [heap[c], heap[p]] = [heap[p], heap[c]];
        p = c;
        c = 2 * p + 1;
      }
    }
    return top;
  }
  for (i = 0; i < 26; i++) {
    if (cnt[i] > 0) {
      push(i);
    }
  }
  while (heap.length > 0) {
    x = pop();
    out += String.fromCharCode(97 + x);
    cnt[x]--;
    wait.push(x);
    if (wait.length >= k) {
      back = wait.shift();
      if (cnt[back] > 0) {
        push(back);
      }
    }
  }
  return out.length === s.length ? out : '';
}`,
    notes: [
      header,
      N(2, 'Creates a count for each of the 26 letters, all zero.', 'The heap orders letters by how many copies are still unplaced.', 'Index 0 is a, index 25 is z.', 'A Map works too; a fixed array is simpler for 26 letters.', 'Counting characters from a small alphabet.'),
      N(3, 'Creates the heap of ready letters (stored as numbers 0–25).', 'The best ready letter must be found in O(log σ) instead of scanning all 26.', 'An array laid out as a binary heap: children of index i sit at 2i + 1 and 2i + 2.', 'Storing [count, letter] pairs would copy counts that cnt already holds.', 'Keeping the best of a changing group on top.'),
      N(4, 'Creates the cool-down queue of letters placed recently.', 'A placed letter must wait until k letters have been placed after it joined the queue.', 'Letters join at the back and leave from the front, in placement order.', 'Storing a "ready at position" number per letter would need a scan to release them.', 'A FIFO queue for cool-downs.'),
      N(5, 'Starts the answer as an empty string.', 'Letters are appended one position at a time.', 'out grows by one letter per pass.', 'An array of letters joined at the end works the same.', 'Building a result left to right.'),
      N(6, 'Declares ch, the letter being counted.', 'Declaring every loop variable up front keeps it readable on every step of the trace.', 'Starts as an empty string; the counting loop fills it.', 'for (const ch of s) is the usual style; it hides ch before and after the loop.', 'Declaring loop variables before a traced loop.'),
      N(7, 'Declares i, the letter number used while seeding the heap.', 'Declared up front so the trace can show it on every step.', 'Starts at 0; the seeding loop runs it from 0 to 25.', 'A let inside the for header is the usual style and works the same.', 'Declaring loop variables before a traced loop.'),
      N(8, 'Declares c, the child index used by the heap repairs.', 'push and pop share it, so the trace shows the index being moved in either one.', 'Starts at 0; push and pop set it before using it.', 'A local let inside each function is the usual style; it would be hidden from the main loop\'s steps.', 'Sharing scratch variables between helper functions.'),
      N(9, 'Declares p, the parent index used by the heap repairs.', 'push and pop share it, so the trace shows the index being moved in either one.', 'Starts at 0; push and pop set it before using it.', 'A local let inside each function is the usual style; it would be hidden from the main loop\'s steps.', 'Sharing scratch variables between helper functions.'),
      N(10, 'Declares top, the letter pop is about to return.', 'Kept outside pop so the trace can show the removed letter.', 'Starts at -1, meaning "nothing removed yet".', 'A const inside pop is the usual style and works the same.', 'Declaring a helper\'s result where the trace can see it.'),
      N(11, 'Declares last, the letter taken from the end of the heap array.', 'Kept outside pop so the trace can show it moving to the top.', 'Starts at -1, meaning "nothing taken yet".', 'A const inside pop is the usual style and works the same.', 'Declaring a helper\'s scratch value where the trace can see it.'),
      N(12, 'Declares x, the letter placed at the current position.', 'Declaring it before the loop keeps it readable on every step of the trace.', 'Starts at -1, meaning "nothing placed yet".', 'A const inside the loop works too in plain code.', 'Holding a per-pass value in a named variable.'),
      N(13, 'Declares back, the letter whose cool-down has just ended.', 'It is needed outside the inner test, and naming it keeps the trace readable.', 'Starts at -1, meaning "no letter released yet".', 'Using wait.shift() inside push(...) directly would hide the released letter.', 'Holding a per-pass value in a named variable.'),
      N(14, 'Reads each letter of s.', 'All counts must be known before the heap is built.', 'for...of walks the characters of the string.', 'An index loop works the same; the index is not needed.', 'Building a frequency table.'),
      N(15, 'Adds one to that letter\'s count.', 'The count is the letter\'s priority in the heap.', 'charCodeAt(0) - 97 turns a into 0, b into 1, and so on.', 'A plain object keyed by letter would also work.', 'Building a frequency table.'),
      N(17, 'Declares push, which adds letter x and restores heap order.', 'Letters enter the heap at the start and again when their cool-down ends.', 'x is a letter number; its priority is read from cnt when comparing.', 'A library priority queue would hide the steps this listing shows.', 'Writing a heap insert by hand.'),
      N(18, 'Puts the letter in the first free slot at the bottom.', 'The tree shape stays complete; only the order may be broken.', 'push appends x at the end of the array.', 'Inserting at the front would shift every index and break the shape.', 'The first half of a heap insert.'),
      N(19, 'Sets c to the index of the letter that just arrived.', 'This letter may outrank its parent, so it is followed as it climbs.', 'c is the last index of the array.', 'Tracking the letter instead of its index would not tell where to swap.', 'Starting a sift-up.'),
      N(20, 'Sets p to the index of c\'s parent.', 'During sift-up a node is compared only with its parent.', '(c - 1) >> 1 halves c - 1 and drops the remainder.', 'Math.floor((c - 1) / 2) is the same index.', 'Finding a parent in an array-based heap.'),
      N(21, 'Checks whether the new letter outranks its parent.', 'A letter with more copies left (or the same count and an earlier letter) must be above.', 'rank = count × 26 − letter: one extra copy is worth 26, more than any letter difference, so counts decide first and the earlier letter wins ties.', 'Comparing counts and letters in two separate tests is equivalent but longer.', 'The test of every sift-up step, with a tie-break built in.'),
      N(22, 'Swaps the letter with its parent.', 'It outranks the parent, so it moves up one level.', 'Destructuring swaps both cells at once.', 'A temporary variable would do the same in three lines.', 'Moving an element one level up in a heap.'),
      N(23, 'Follows the letter to its new index.', 'It may still outrank its new parent.', 'c takes the value of p.', 'Restarting from the bottom would repeat settled comparisons.', 'Climbing a heap path.'),
      N(24, 'Recomputes the parent of the new position.', 'The next comparison is one level higher.', 'Same formula; at the root it gives -1, but c > 0 ends the loop first.', 'Computing it in the condition would hide it from the trace.', 'Climbing a heap path.'),
      N(27, 'Declares pop, which removes and returns the top letter.', 'Each position of the answer takes the best ready letter.', 'Works on the shared heap and cnt arrays.', 'Sorting the ready letters each time would cost O(σ log σ) per position.', 'Writing a heap removal by hand.'),
      N(28, 'Saves the top letter, the one being removed.', 'It is the answer of pop and must be kept before the array changes.', 'heap[0] is the ready letter with the highest rank.', 'Shifting from the front would break the array\'s tree shape.', 'The first step of a heap removal.'),
      N(29, 'Removes the last letter from the array.', 'Only the last slot can go without breaking the tree shape.', 'pop() shortens the array and returns the old last value.', 'Removing index 0 directly would shift every other index.', 'Taking the bottom-right leaf of a heap.'),
      N(30, 'Checks whether anything is left in the heap.', 'With nothing left there is no order to repair.', 'Compares heap.length with 0.', 'Skipping this would put undefined at the top of an empty heap.', 'Guarding a heap repair.'),
      N(31, 'Moves the old last letter into the empty top slot.', 'The shape is complete again; the order at the top may be wrong.', 'heap[0] is overwritten with last.', 'Leaving a hole would break the tree shape.', 'The second step of a heap removal.'),
      N(32, 'Starts p at the root, where the moved letter now sits.', 'The moved letter sinks until it outranks both children.', 'p is set to index 0, the root.', 'Rebuilding the whole heap would cost O(σ) instead of O(log σ).', 'Starting a sift-down.'),
      N(33, 'Sets c to the root\'s left child.', 'During sift-down a node is compared with its children.', 'The left child of index p is 2p + 1, so 1 for the root.', 'Computing it in the loop condition would hide it from the trace.', 'Finding a child in an array-based heap.'),
      N(34, 'Keeps sinking while the node has at least a left child.', 'A leaf has no children and is always in order.', 'Compares c with the heap length.', 'An endless loop with a break at the leaves would hide the stop rule.', 'The loop of a sift-down.'),
      N(35, 'Checks whether the right child exists and outranks the left one.', 'The node must be compared with the better of its two children.', 'Uses the same rank formula, count × 26 − letter, for both children.', 'Always taking the left child could leave a better letter below a worse one.', 'Choosing a child during sift-down.'),
      N(36, 'Picks the right child as the one to compare with.', 'It has the higher rank of the two children.', 'c becomes c + 1.', 'Keeping the left child would let the swap break order between siblings.', 'Choosing a child during sift-down.'),
      N(38, 'Checks whether the node already outranks its better child.', 'Then heap order holds below this node and the repair is done.', 'Ranks of different letters are never equal, so > is enough.', 'Swapping anyway would push a better letter below a worse one.', 'The stop test of a sift-down.'),
      N(39, 'Stops sinking the moved letter.', 'Order is already correct from here down.', 'break leaves the while loop.', 'Continuing would only make useless comparisons.', 'Ending a sift-down early.'),
      N(41, 'Swaps the node with its better child.', 'The child outranks it, so the moved letter sinks one level.', 'Destructuring swaps both cells at once.', 'A temporary variable would do the same in three lines.', 'Moving an element one level down in a heap.'),
      N(42, 'Follows the sinking letter to its new index.', 'It may still be outranked by its new children.', 'p takes the value of c.', 'Restarting from the root would repeat settled comparisons.', 'Descending a heap path.'),
      N(43, 'Sets c to the left child of the new position.', 'The next comparison is one level lower.', '2p + 1 is the left child.', 'Starting with the right child would need the same pick-the-better test.', 'Descending a heap path.'),
      N(46, 'Returns the letter that was on top.', 'The main loop places it next in the answer.', 'top was saved before the array changed.', 'Returning heap[0] now would give the new top instead.', 'Finishing a heap removal.'),
      N(48, 'Looks at each letter of the alphabet once.', 'Every letter that occurs starts out ready, so it must enter the heap.', 'i runs from 0 (a) to 25 (z).', 'Building the heap in one O(σ) pass (heapify) is faster but harder to follow.', 'Seeding a priority queue.'),
      N(49, 'Checks whether letter i occurs in s at all.', 'Letters with no copies must never be chosen.', 'Compares cnt[i] with 0.', 'Pushing every letter and skipping zeros later would clutter the heap.', 'Filtering before inserting.'),
      N(50, 'Adds letter i to the heap of ready letters.', 'At the start nothing has been placed, so every present letter is ready.', 'Calls push, which sifts the letter up by rank.', 'Pushing in a different order gives the same heap top, as ranks decide.', 'Seeding a priority queue.'),
      N(53, 'Keeps placing letters while some letter is ready.', 'An empty heap means no letter can go in the next position right now.', 'Compares heap.length with 0.', 'Looping exactly s.length times would need a separate dead-end test inside.', 'The main loop of a greedy build with a priority queue.'),
      N(54, 'Takes the best ready letter.', 'Using the letter with the most copies left first keeps the hardest letter from being stranded at the end.', 'pop returns the top of the heap and repairs it.', 'Taking the smallest letter first can fail on inputs that are actually possible.', 'Greedy choice from a priority queue.'),
      N(55, 'Appends that letter to the answer.', 'The next position is now filled.', 'String.fromCharCode(97 + x) turns 0 into a, 1 into b, and so on.', 'An array of letters joined at the end avoids repeated string copies.', 'Building a result left to right.'),
      N(56, 'Uses up one copy of the letter.', 'Its rank when it returns to the heap depends on the copies left.', 'cnt[x] goes down by one.', 'Changing the count while the letter is in the heap would break the heap order; here it is outside.', 'Consuming an item from a tally.'),
      N(57, 'Puts the letter into the cool-down queue.', 'It may not be used again until enough other positions are filled.', 'push adds x at the back of wait.', 'Leaving it out of the heap without a queue would lose track of when it is ready.', 'Starting a cool-down.'),
      N(58, 'Checks whether the oldest waiting letter has waited long enough.', 'After k letters have joined the queue since it was placed, the next position is k places away from it.', 'Compares wait.length with k; for k = 0 or 1 the letter is released at once.', 'Releasing at k - 1 would let equal letters stand only k - 1 places apart.', 'Ending a cool-down at the right time.'),
      N(59, 'Takes the oldest letter out of the queue.', 'Its cool-down is over.', 'shift removes the front of wait.', 'A moving index into wait would avoid shifting, at the cost of one more variable.', 'Releasing from a FIFO queue.'),
      N(60, 'Checks whether that letter still has copies left.', 'A letter with no copies left must not become ready again.', 'Compares cnt[back] with 0.', 'Pushing it anyway would let pop return a letter that is used up.', 'Filtering before re-inserting.'),
      N(61, 'Returns the letter to the heap of ready letters.', 'It may now be placed again, with its updated count as priority.', 'Calls push, which sifts it up by rank.', 'Keeping it in the queue longer would only delay it without need.', 'Re-inserting into a priority queue.'),
      N(65, 'Returns the arrangement, or the empty string if it is incomplete.', 'If the heap emptied early, some letters were still cooling down and no arrangement exists.', 'Compares the length of out with the length of s.', 'Returning a partial string would hide the failure.', 'Reporting success or failure of a greedy build.'),
    ],
    complexity: { time: 'O(n log σ)', space: 'O(σ)', reason: 'Each of the n placements does one pop and at most one push on a heap of at most σ = 26 letters; the counts, heap and queue hold at most one entry per letter.' },
  },
  teaching: {
    statement: 'Given a string of lowercase letters and a number k, reorder its letters so that any two equal letters are at least k positions apart. If no such order exists, return an empty string. Odyssey asks for one specific order: fill positions left to right, each time using the ready letter with the most copies left, and the earlier letter of the alphabet when two are tied.',
    inputFormat: 's: lowercase letters a–z. k: a whole number from 0 to the length of s.',
    outputFormat: 'The rearranged letters, or "" (impossible) when equal letters cannot be kept k apart.',
    intuition: 'The letter with the most copies is the hard one: it needs the most gaps. So at every position, place the ready letter with the most copies left. A letter that has just been placed cools down for k positions before it may be chosen again; a queue tracks the cool-downs and a heap picks the best ready letter.',
    bruteForce: 'For every position, scan all 26 letters, keep the ready ones, and take the one with most copies left: O(n · 26) time, O(26) memory.',
    optimal: 'Max-heap of ready letters by copies left, plus a FIFO cool-down queue that releases a letter after k placements: O(n log 26) time, O(26) memory.',
    edgeCases: ['A single letter → it is its own answer.', 'k = 0 or k = 1 → every order is valid; the greedy still fixes one.', 'One letter far more common than the rest → (most − 1) · k + ties > length means impossible.', 'All letters different → always possible.'],
    mistakes: ['Putting a placed letter straight back into the heap, so it can be chosen again too soon.', 'Releasing from the queue after k − 1 placements, which allows equal letters only k − 1 apart.', 'Returning the partial string instead of "" when the heap runs dry early.'],
    hints: ['Which letter is most at risk of having no room at the end?', 'After you place a letter, when exactly may it be used again, and how can you remember that without scanning?'],
    interview: 'Clarify what to return when it is impossible and whether any valid order is accepted (here a tie rule makes the answer unique). Present the heap + queue greedy, and mention the counting check: with f copies of the most frequent letter and t letters tied at f, the answer exists exactly when (f − 1) · k + t ≤ n.',
  },
  examples: [
    { name: 'Three of one letter', raw: { s: 'mmmpqrr', k: '3' }, why: 'm must go at positions 0, 3 and 6; the queue holds each letter for three placements.' },
    { name: 'Impossible', raw: { s: 'ddddee', k: '3' }, why: 'Four d need (4 − 1) · 3 + 1 = 10 places but only 6 exist, so the heap runs dry early.' },
    { name: 'Distance 0 still reorders', raw: { s: 'baab', k: '0' }, why: 'Any order is valid; the tie rule picks a first, then the letter with more copies left.' },
    { name: 'Single letter', raw: { s: 'z', k: '1' }, why: 'The smallest input: one letter is already a valid arrangement.' },
    { name: 'Many letters in the heap', raw: { s: 'hgfeddcba', k: '2' }, why: 'Eight different letters fill the heap, so taking the top makes the moved letter sink several levels.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const width = randInt(rand, 1, 5);
    const from = randInt(rand, 0, 26 - width);
    let s = '';
    for (let i = 0; i < n; i++) s += letter(from + randInt(rand, 0, width - 1));
    return { s, k: S(randInt(rand, 0, n)) };
  },
});
