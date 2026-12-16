import type { Parsed, Viz } from '../../../types.js';
import { textViz, wordList } from '../../basics/kit.js';
import { N, S, arrayViz, err, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly names: string[];
}

const MAX_NAMES = 6;
const MAX_LEN = 6;
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

const header = solveNote(
  'returns the alphabetically smallest 26-letter order under which the names are sorted, or an empty string if none exists',
  'names',
  'A plain function is enough: a 26-letter graph and an in-degree table.',
  'Recovering an unknown ordering from sorted data: dictionaries, version tags, build steps.',
);

/** While comparing two names: both as rows of letters. Otherwise: the rules still waiting on each letter (index 0 = a … 25 = z), placed letters settled. */
function picture(v: Vars): Viz {
  const a = v['a'];
  const b = v['b'];
  const p = v['p'];
  if (typeof a === 'string' && typeof b === 'string' && !Array.isArray(v['left']) && !Array.isArray(v['ready'])) {
    const hot = typeof p === 'number' ? [p] : [];
    return textViz([
      { label: 'earlier name', text: a, hot, done: Array.from({ length: typeof p === 'number' ? p : 0 }, (_, k) => k) },
      { label: 'later name', text: b, hot, done: Array.from({ length: typeof p === 'number' ? p : 0 }, (_, k) => k) },
    ], 'letters compared; the first difference gives a rule');
  }
  const indeg = Array.isArray(v['indeg']) ? (v['indeg'] as unknown[]) : [];
  const order = typeof v['order'] === 'string' ? v['order'] : '';
  const left = Array.isArray(v['left']) ? (v['left'] as unknown[]) : [];
  const kk = v['k'];
  const atK = typeof kk === 'number' ? left[kk] : undefined;
  const cur = typeof v['pick'] === 'number' ? v['pick'] : typeof atK === 'number' ? atK : typeof v['c'] === 'number' ? v['c'] : null;
  const values = Array.from({ length: 26 }, (_, c): number => (typeof indeg[c] === 'number' ? indeg[c] : 0));
  const settled: number[] = [];
  for (let k = 0; k < order.length; k++) settled.push(order.charCodeAt(k) - 97);
  return arrayViz(values, { marks: cur !== null && cur < 26 ? { [LETTERS[cur] ?? 'c']: cur } : {}, highlight: cur !== null && cur < 26 ? [cur] : [], settled });
}

/** Ranks letters by the given order and checks the names are sorted under it. */
function sortedUnder(names: string[], order: string): boolean {
  const rank = (ch: string): number => order.indexOf(ch);
  for (let i = 0; i + 1 < names.length; i++) {
    const x = names[i] ?? '';
    const y = names[i + 1] ?? '';
    let p = 0;
    while (p < x.length && p < y.length && x[p] === y[p]) p++;
    if (p === y.length) return false;
    if (p < x.length && rank(x[p] ?? '') > rank(y[p] ?? '')) return false;
  }
  return true;
}

export const designingACustomAlphabet = problem<In, string>({
  id: 'designing-a-custom-alphabet',
  title: 'Designing a Custom Alphabet',
  source: restCredit(1231, 'Designing a Custom Alphabet', [tufPage('designing-a-custom-alphabet', 'Designing a Custom Alphabet')]),
  family: 'graph',
  catalogueIds: ['t1231'],
  fields: [{ name: 'names', label: 'Names, in their sorted order', hint: `1 to ${S(MAX_NAMES)} different names of 1 to ${S(MAX_LEN)} lowercase letters, separated by spaces or commas.` }],
  limits: `1–${S(MAX_NAMES)} different names of 1–${S(MAX_LEN)} lowercase letters. (The original allows 100 names of up to 100 letters; a handful keeps every comparison visible.)`,
  parse(raw): Parsed<In> {
    const w = wordList(raw['names'], 'names', { min: 1, max: MAX_NAMES, maxLen: MAX_LEN });
    if (!w.ok) return w;
    if (new Set(w.input).size !== w.input.length) return err('names', 'The names must all be different.');
    return { ok: true, input: { names: w.input } };
  },
  oracle({ names }) {
    const before: boolean[][] = Array.from({ length: 26 }, (): boolean[] => Array.from({ length: 26 }, (): boolean => false));
    for (let i = 0; i + 1 < names.length; i++) {
      const x = names[i] ?? '';
      const y = names[i + 1] ?? '';
      let p = 0;
      while (p < x.length && p < y.length && x[p] === y[p]) p++;
      if (p === y.length) return '';
      if (p < x.length) (before[LETTERS.indexOf(x[p] ?? 'a')] ?? [])[LETTERS.indexOf(y[p] ?? 'a')] = true;
    }
    for (let m = 0; m < 26; m++) for (let i = 0; i < 26; i++) for (let j = 0; j < 26; j++) if (before[i]?.[m] === true && before[m]?.[j] === true) (before[i] ?? [])[j] = true;
    for (let c = 0; c < 26; c++) if (before[c]?.[c] === true) return '';
    let order = '';
    const placed: boolean[] = Array.from({ length: 26 }, (): boolean => false);
    for (let pos = 0; pos < 26; pos++) {
      let pickc = -1;
      for (let c = 0; c < 26 && pickc === -1; c++) {
        if (placed[c]) continue;
        let blocked = false;
        for (let u = 0; u < 26; u++) if (!placed[u] && before[u]?.[c] === true) blocked = true;
        if (!blocked) pickc = c;
      }
      if (pickc === -1) return '';
      placed[pickc] = true;
      order += LETTERS[pickc] ?? '';
    }
    return sortedUnder(names, order) ? order : '';
  },
  format: (o) => (o === '' ? '(no valid order)' : o),
  pic: picture,
  brute: {
    name: 'Compare every pair, rescan for the smallest free letter',
    idea: 'Compare every pair of names (not only neighbours): the first differing letter says which letter comes first, and a longer name before its own prefix makes the task impossible. Then build the order one place at a time by scanning the unplaced letters from a to z for the first one that no rule still holds back.',
    watch: ['adj', 'indeg', 'i', 'j', 'a', 'b', 'p', 'x', 'y', 'left', 'order', 'at', 'k', 'pick'],
    listing: `function solve({ names }) {
  const adj = Array.from({ length: 26 }, () => []);
  const indeg = new Array(26).fill(0);
  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      const a = names[i];
      const b = names[j];
      let p = 0;
      while (p < a.length && p < b.length && a[p] === b[p]) {
        p++;
      }
      if (p === b.length) {
        return '';
      }
      if (p < a.length) {
        const x = a.charCodeAt(p) - 97;
        const y = b.charCodeAt(p) - 97;
        adj[x].push(y);
        indeg[y]++;
      }
    }
  }
  const left = Array.from({ length: 26 }, (_, c) => c);
  let order = '';
  while (left.length > 0) {
    let at = -1;
    for (let k = 0; k < left.length; k++) {
      if (indeg[left[k]] === 0) {
        at = k;
        break;
      }
    }
    if (at === -1) {
      return '';
    }
    const pick = left[at];
    left.splice(at, 1);
    order += String.fromCharCode(97 + pick);
    for (const y of adj[pick]) {
      indeg[y]--;
    }
  }
  return order;
}`,
    notes: [
      header,
      N(2, 'Makes an empty list of "comes before" rules for each letter.', 'adj[x] will list every letter that must come after x.', '26 lists, index 0 for a up to 25 for z.', 'A 26 × 26 table of flags also works and avoids repeated rules.', 'Building a directed graph over a small fixed alphabet.'),
      N(3, 'Counts, for each letter, the rules still pointing at it.', 'A letter can be placed only when no unplaced letter must come before it.', '26 counters starting at 0.', 'Rescanning every rule each time would also work, more slowly.', 'In-degree bookkeeping for a topological order.'),
      N(4, 'Takes each name i as the earlier of a pair.', 'This version compares every pair, not just neighbours.', 'i runs over all positions.', 'Neighbours alone are enough, which is what the faster version uses.', 'Enumerating ordered pairs of a list.'),
      N(5, 'Takes each later name j.', 'In a sorted list every earlier name must come before every later one.', 'j runs from i + 1 to the end.', 'Starting at 0 would also compare names in the wrong direction.', 'Enumerating pairs with i < j.'),
      N(6, 'Names the earlier name a.', 'It is read letter by letter below.', 'names[i] saved in a constant.', 'Indexing names[i][p] everywhere is noisier.', 'Naming the two sides of a comparison.'),
      N(7, 'Names the later name b.', 'It is compared with a letter by letter.', 'names[j] saved in a constant.', 'Indexing names[j][p] everywhere is noisier.', 'Naming the two sides of a comparison.'),
      N(8, 'Starts comparing at the first letter.', 'Only the first difference between two names says anything.', 'p is the position being compared.', 'Comparing whole strings with < would use the normal alphabet, not the unknown one.', 'Scanning two strings in step.'),
      N(9, 'Moves on while both names have a letter here and the letters match.', 'Equal letters say nothing about the order.', 'Stops at the end of either name or at the first difference.', 'A for loop with a break inside does the same.', 'Finding the longest common prefix.'),
      N(10, 'Steps to the next position.', 'The letters at p were equal.', 'A plain increment.', 'Nothing simpler moves the cursor.', 'Advancing a shared cursor.'),
      N(12, 'Checks whether the later name ran out first.', 'Then b is a prefix of a and b is shorter, yet comes later: no order can allow that.', 'p reached b’s length (names are different, so a is longer).', 'Checking p === a.length instead is the harmless case, a before its extension.', 'Detecting the impossible prefix case.'),
      N(13, 'Gives up: no alphabet can sort these names.', 'A shorter prefix always sorts before its extensions.', 'Returns the empty string.', 'Throwing an error would not match the required output.', 'Failing fast on contradictory input.'),
      N(15, 'Checks whether the earlier name still has a letter at p.', 'If a ran out, a is a prefix of b, which is fine and gives no rule.', 'p is inside a, so the letters differ here.', 'Skipping this test would read past the end of a.', 'Separating the prefix case from a real difference.'),
      N(16, 'Turns a’s letter at p into an index x.', 'Arrays are indexed 0 to 25.', 'charCodeAt minus 97, the code of a.', 'indexOf in an alphabet string also works, more slowly.', 'Mapping letters to array slots.'),
      N(17, 'Turns b’s letter at p into an index y.', 'x must come before y.', 'charCodeAt minus 97.', 'Keeping letters as strings would need a Map instead of arrays.', 'Mapping letters to array slots.'),
      N(18, 'Records the rule "x comes before y".', 'Placing x will release one wait on y.', 'push y onto x’s list (repeats are kept and counted).', 'Deduplicating with a flag table keeps the lists shorter.', 'Adding a directed edge.'),
      N(19, 'Counts one more rule waiting on y.', 'y cannot be placed until x is.', 'A plain increment.', 'Recounting from adj later would repeat work.', 'Maintaining in-degrees as edges are added.'),
      N(23, 'Lists the letters not yet placed, a to z, as indices 0 to 25.', 'Each letter must appear exactly once, and scanning this list in order finds the smallest free one.', 'Array.from builds [0, 1, …, 25].', 'Rescanning all 26 letters with a placed flag also works but repeats work on placed letters.', 'Keeping the remaining candidates in sorted order.'),
      N(24, 'Starts the answer empty.', 'Letters are appended in their final order.', 'An empty string that grows to 26 letters.', 'An array joined at the end works equally well.', 'Building output incrementally.'),
      N(25, 'Keeps placing letters while any remain.', 'Every one of the 26 letters must be placed.', 'Stops when the remaining list is empty.', 'Counting 26 rounds with a for loop does the same.', 'A fixed-size greedy construction.'),
      N(26, 'Starts with no free letter found for this place.', '-1 means "nothing free was found".', 'A sentinel position in the remaining list.', 'A boolean flag plus a position is clumsier.', 'Searching with a "not found" marker.'),
      N(27, 'Scans the remaining letters from smallest to largest.', 'The first free one is the alphabetically smallest choice.', 'k walks along the remaining list.', 'A sorted ready list avoids rescanning blocked letters; that is the faster version.', 'Linear search for the smallest eligible item.'),
      N(28, 'Checks that no rule still waits on this letter.', 'Only such a letter can go next without breaking a rule.', 'Its waiting count must be 0.', 'Recounting the rules from adj for every check would be slower.', 'Testing eligibility in a topological order.'),
      N(29, 'Remembers the position of this free letter.', 'It is the smallest letter that may go next.', 'A plain assignment of k to at.', 'Choosing a later free letter gives a valid but not smallest answer.', 'Greedy choice for the smallest order.'),
      N(30, 'Stops scanning the remaining letters.', 'Later letters are larger, so they cannot beat this one.', 'break leaves the inner loop.', 'Scanning on would only waste time.', 'Stopping a search at the first hit.'),
      N(33, 'Checks whether no remaining letter is free.', 'Every remaining letter waits on another: the rules form a loop.', 'at is still the sentinel -1.', 'Detecting loops separately with a depth-first search also works.', 'Detecting a cycle during a topological order.'),
      N(34, 'Gives up: the rules contradict each other.', 'A loop such as a before b before a cannot be satisfied.', 'Returns the empty string.', 'Returning a partial order would not be a valid alphabet.', 'Failing on a cyclic graph.'),
      N(36, 'Names the chosen letter pick.', 'It is appended and its dependants released below.', 'Reads the letter index at position at.', 'Reading left[at] everywhere is noisier and breaks after the splice.', 'Naming the item chosen by a search.'),
      N(37, 'Removes the chosen letter from the remaining list.', 'It must not be placed twice.', 'splice deletes one entry at position at, keeping the rest in order.', 'Marking it placed instead would leave it in every later scan.', 'Removing a chosen candidate.'),
      N(38, 'Appends the chosen letter to the answer.', 'Places are filled left to right.', 'fromCharCode turns the index back into a letter.', 'Indexing an alphabet string does the same.', 'Building output incrementally.'),
      N(39, 'Looks at every letter that had to wait for the chosen one.', 'Those rules are now satisfied.', 'for…of over adj[pick].', 'Scanning all 26 letters for rules is slower.', 'Releasing dependants after placing an item.'),
      N(40, 'Removes one wait from that letter.', 'When its count reaches 0 it becomes free.', 'A plain decrement of its count.', 'Recounting waits from scratch would be slower.', 'Decrementing in-degrees in a topological order.'),
      N(43, 'Returns the 26-letter order.', 'Every place was filled without breaking a rule.', 'order holds all 26 letters.', 'Nothing else is asked.', 'The end of a greedy construction.'),
    ],
    complexity: { time: 'O(n² · L + 26²)', space: 'O(n² + 26)', reason: 'Every pair of the n names is compared over up to L letters, giving up to n² rules; filling 26 places rescans up to 26 letters each.' },
  },
  optimal: {
    name: 'Neighbouring pairs and a sorted ready list',
    idea: 'A list is sorted exactly when every neighbouring pair is, so only n - 1 comparisons are needed. Then run Kahn’s topological sort, always taking the smallest letter that is ready: keep the ready letters in a sorted list, take the front, and insert letters as their last rule is satisfied.',
    watch: ['adj', 'indeg', 'i', 'a', 'b', 'p', 'x', 'y', 'ready', 'order', 'c'],
    listing: `function solve({ names }) {
  const adj = Array.from({ length: 26 }, () => []);
  const indeg = new Array(26).fill(0);
  for (let i = 0; i + 1 < names.length; i++) {
    const a = names[i];
    const b = names[i + 1];
    let p = 0;
    while (p < a.length && p < b.length && a[p] === b[p]) {
      p++;
    }
    if (p === b.length) {
      return '';
    }
    if (p < a.length) {
      const x = a.charCodeAt(p) - 97;
      const y = b.charCodeAt(p) - 97;
      adj[x].push(y);
      indeg[y]++;
    }
  }
  const ready = [];
  for (let c = 0; c < 26; c++) {
    if (indeg[c] === 0) ready.push(c);
  }
  let order = '';
  while (ready.length > 0) {
    const c = ready.shift();
    order += String.fromCharCode(97 + c);
    for (const y of adj[c]) {
      indeg[y]--;
      if (indeg[y] === 0) {
        ready.push(y);
        ready.sort((s, t) => s - t);
      }
    }
  }
  if (order.length < 26) {
    return '';
  }
  return order;
}`,
    notes: [
      header,
      N(2, 'Makes an empty list of "comes before" rules for each letter.', 'adj[x] lists every letter that must come after x.', '26 lists, index 0 for a up to 25 for z.', 'A 26 × 26 table of flags also works.', 'Building a directed graph over a small fixed alphabet.'),
      N(3, 'Counts, for each letter, the rules pointing at it.', 'A letter is ready when its count is 0.', '26 counters starting at 0.', 'Rescanning the rules each time would be slower.', 'In-degree bookkeeping for Kahn’s algorithm.'),
      N(4, 'Takes each name i together with the next one.', 'Sortedness of every neighbouring pair implies sortedness of the whole list.', 'i runs while i + 1 is still a name.', 'Comparing all pairs, as the brute force does, adds only implied rules.', 'Checking a sorted list through adjacent pairs.'),
      N(5, 'Names the earlier name a.', 'It is read letter by letter below.', 'names[i] saved in a constant.', 'Indexing names[i][p] everywhere is noisier.', 'Naming the two sides of a comparison.'),
      N(6, 'Names the next name b.', 'It is compared with a letter by letter.', 'names[i + 1] saved in a constant.', 'Indexing names[i + 1][p] everywhere is noisier.', 'Naming the two sides of a comparison.'),
      N(7, 'Starts comparing at the first letter.', 'Only the first difference says anything about the order.', 'p is the position being compared.', 'Comparing whole strings with < uses the normal alphabet, which is wrong here.', 'Scanning two strings in step.'),
      N(8, 'Moves on while both names have a letter here and the letters match.', 'Equal letters say nothing about the order.', 'Stops at the end of either name or the first difference.', 'A for loop with a break does the same.', 'Finding the longest common prefix.'),
      N(9, 'Steps to the next position.', 'The letters at p were equal.', 'A plain increment.', 'Nothing simpler moves the cursor.', 'Advancing a shared cursor.'),
      N(11, 'Checks whether the later name ran out first.', 'A longer name before its own prefix can never be sorted.', 'p reached b’s length while a still has letters.', 'Checking only for differing letters would miss this case.', 'Detecting the impossible prefix case.'),
      N(12, 'Gives up: no alphabet can sort these names.', 'A shorter prefix always sorts first.', 'Returns the empty string.', 'Throwing would not match the required output.', 'Failing fast on contradictory input.'),
      N(14, 'Checks whether the earlier name still has a letter at p.', 'If a ran out, a is a prefix of b: fine, and no rule.', 'p is inside a, so the letters differ here.', 'Skipping this test would read past the end of a.', 'Separating the prefix case from a real difference.'),
      N(15, 'Turns a’s letter at p into an index x.', 'Arrays are indexed 0 to 25.', 'charCodeAt minus 97, the code of a.', 'indexOf in an alphabet string also works, more slowly.', 'Mapping letters to array slots.'),
      N(16, 'Turns b’s letter at p into an index y.', 'x must come before y.', 'charCodeAt minus 97.', 'A Map keyed by letters would also work.', 'Mapping letters to array slots.'),
      N(17, 'Records the rule "x comes before y".', 'Placing x will release one wait on y.', 'push y onto x’s list.', 'A flag table would drop repeated rules.', 'Adding a directed edge.'),
      N(18, 'Counts one more rule waiting on y.', 'y cannot be placed until x is.', 'A plain increment.', 'Recounting from adj later repeats work.', 'Maintaining in-degrees as edges are added.'),
      N(21, 'Starts the list of letters ready to be placed.', 'Ready letters have no unplaced letter required before them.', 'An array kept in increasing order.', 'A binary min-heap does the same in O(log 26) per operation.', 'The frontier of Kahn’s algorithm.'),
      N(22, 'Looks at every letter from a to z.', 'Letters with no rules on them are ready at the start.', 'c runs from 0 to 25.', 'Only letters in the names could be checked, but all 26 must be placed.', 'Seeding Kahn’s queue.'),
      N(23, 'Adds c to the ready list if nothing waits before it.', 'Scanning a to z keeps the list sorted for free.', 'push when indeg[c] is 0.', 'Sorting afterwards would also work.', 'Seeding a priority queue in order.'),
      N(25, 'Starts the answer empty.', 'Letters are appended in their final order.', 'An empty string.', 'An array joined at the end works equally well.', 'Building output incrementally.'),
      N(26, 'Keeps going while some letter is ready.', 'An empty ready list means either all letters are placed or a loop blocks the rest.', 'Compares the list’s length with 0.', 'Looping exactly 26 times needs a separate empty check.', 'The main loop of Kahn’s algorithm.'),
      N(27, 'Takes the smallest ready letter c.', 'Choosing the smallest free letter at each place gives the alphabetically smallest order.', 'shift removes the front of the sorted list.', 'Taking any ready letter gives a valid but not smallest order.', 'Greedy smallest choice in a topological sort.'),
      N(28, 'Appends c to the answer.', 'Places are filled left to right.', 'fromCharCode turns the index back into a letter.', 'Indexing an alphabet string does the same.', 'Building output incrementally.'),
      N(29, 'Looks at every letter that had to wait for c.', 'Those rules are now satisfied.', 'for…of over adj[c].', 'Scanning all 26 letters would be slower.', 'Releasing dependants after placing an item.'),
      N(30, 'Removes one wait from that letter.', 'At 0 it becomes ready.', 'A plain decrement.', 'Recounting waits from scratch is slower.', 'Decrementing in-degrees in Kahn’s algorithm.'),
      N(31, 'Checks whether that letter has no waits left.', 'Then it may be placed.', 'Compares its count with 0.', 'Checking before decrementing would be off by one.', 'Detecting a newly ready node.'),
      N(32, 'Adds the letter to the ready list.', 'It competes with the other ready letters for the next place.', 'push at the end, then the list is re-sorted.', 'Inserting at its sorted position directly avoids the sort.', 'Enqueuing a ready node.'),
      N(33, 'Re-sorts the ready list into increasing order.', 'The next shift must return the smallest ready letter.', 'Numeric sort with s - t; at most 26 items.', 'A min-heap keeps order in O(log k) per insert.', 'Maintaining a small priority queue.'),
      N(37, 'Checks whether some letters were never placed.', 'They are blocked by a loop of rules.', 'Fewer than 26 letters in the answer.', 'A separate depth-first cycle check gives the same verdict.', 'Cycle detection in Kahn’s algorithm.'),
      N(38, 'Gives up: the rules contradict each other.', 'No alphabet satisfies a loop such as a before b before a.', 'Returns the empty string.', 'Returning the partial order would not be a full alphabet.', 'Failing on a cyclic graph.'),
      N(40, 'Returns the 26-letter order.', 'Every letter was placed without breaking a rule.', 'order holds all 26 letters.', 'Nothing else is asked.', 'The end of Kahn’s algorithm.'),
    ],
    complexity: { time: 'O(n · L + 26² log 26)', space: 'O(n + 26)', reason: 'Neighbouring pairs cost O(L) each and give at most n - 1 rules; each of the 26 letters is taken once, with a re-sort of at most 26 ready letters per release.' },
  },
  teaching: {
    statement: 'You are given a list of different lowercase names that is claimed to be sorted under some unknown ordering of the 26 letters (compared the usual way: first differing letter decides, and a shorter name comes before any longer name it is a prefix of). Return an ordering of all 26 letters that makes the list sorted. If several work, return the alphabetically smallest one; if none works, return an empty string.',
    inputFormat: 'names: the names in their given order, lowercase letters only, all different.',
    outputFormat: 'A 26-letter string, or an empty string (shown as "(no valid order)") when no ordering works.',
    intuition: 'Each neighbouring pair of names gives at most one rule: at their first differing position, the earlier name’s letter comes first. The rules form a directed graph on 26 letters; any topological order works, and always taking the smallest letter that is free makes it the alphabetically smallest. A loop in the rules, or a longer name listed before its own prefix, makes it impossible.',
    bruteForce: 'Compare every pair of names (O(n² · L)) and fill the 26 places by rescanning a to z for a free letter each time (O(26²)).',
    optimal: 'Compare only neighbouring names (O(n · L)) and run Kahn’s algorithm with a sorted ready list (a priority queue), taking the smallest ready letter each time.',
    edgeCases: ['A single name → no rules, so the answer is the normal alphabet.', 'One-letter names still give rules (for example "c" then "a" puts c before a).', 'A longer name before its own prefix (such as "dog" before "do") → impossible.', 'Rules that form a loop → impossible, even if each pair alone looked fine.', 'Letters never mentioned keep their normal relative order, slotted in as early as the rules allow.'],
    mistakes: ['Forgetting the prefix case and returning an alphabet for impossible input.', 'Taking any ready letter instead of the smallest, which gives a valid but not the smallest answer.', 'Only placing letters that appear in the names: the answer must have all 26.', 'Comparing beyond the first differing letter: later letters say nothing.'],
    hints: ['Two neighbouring names: which single position tells you something about the alphabet?', 'Once you have "x before y" rules, which classic algorithm orders the letters? How do you make it pick the smallest?'],
    interview: 'This is the "alien dictionary" pattern plus a lexicographic tie-break. Explain why neighbouring pairs suffice, handle the prefix trap explicitly, and swap Kahn’s plain queue for a min-heap to get the smallest order.',
  },
  examples: [
    { name: 'Two rules from three names', raw: { names: 'bad, bab, ca' }, why: '"bad" before "bab" puts d before b, and "bab" before "ca" puts b before c, so the order starts a, d, b, c.' },
    { name: 'A single name', raw: { names: 'q' }, why: 'The smallest input: no rules at all, so the normal alphabet is the answer.' },
    { name: 'Rules that loop', raw: { names: 'ab, ba, aa' }, why: 'a before b, then b before a: no letter is ever free and the answer is empty.' },
    { name: 'Longer name before its prefix', raw: { names: 'dog, do' }, why: 'No alphabet puts "dog" before "do", so the answer is empty.' },
    { name: 'One-letter names reverse the alphabet tail', raw: { names: 'z, y, x' }, why: 'Rules z before y before x push z ahead: the order ends …w, z, y, x.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? 1 : randInt(rand, 1, MAX_NAMES);
    const pool = rand() < 0.5 ? 'abc' : 'abcdef';
    const set = new Set<string>();
    let guard = 0;
    while (set.size < n && guard < 100) {
      guard++;
      const len = randInt(rand, 1, 4);
      let w = '';
      for (let k = 0; k < len; k++) w += pool[randInt(rand, 0, pool.length - 1)] ?? 'a';
      set.add(w);
    }
    let names = [...set];
    if (rand() < 0.6) {
      const perm = pool.split('');
      for (let i = perm.length - 1; i > 0; i--) {
        const j = randInt(rand, 0, i);
        const t = perm[i] ?? 'a';
        perm[i] = perm[j] ?? 'a';
        perm[j] = t;
      }
      const rank = (ch: string): number => perm.indexOf(ch);
      names = names.sort((x, y) => {
        for (let p = 0; p < Math.min(x.length, y.length); p++) if (x[p] !== y[p]) return rank(x[p] ?? 'a') - rank(y[p] ?? 'a');
        return x.length - y.length;
      });
    }
    return { names: names.join(', ') };
  },
});
