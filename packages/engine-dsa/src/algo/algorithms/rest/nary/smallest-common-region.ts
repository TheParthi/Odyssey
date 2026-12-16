import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly regions: string[][];
  readonly region1: string;
  readonly region2: string;
}

const MAX_LINES = 6;
const MAX_NAMES = 12;
const NAME = /^[A-Za-z]{1,12}$/;

const header = solveNote(
  'returns the smallest region that contains both region1 and region2',
  'regions (each list: a region, then the regions directly inside it), region1 and region2',
  'A plain function; the containment lists are turned into a child-to-parent map inside it.',
  'Finding the closest shared manager, folder or administrative area of two items in a hierarchy.',
);

const str = (v: unknown): string | null => (typeof v === 'string' ? v : null);

function pic(v: Readonly<Record<string, unknown>>): Viz {
  const parent = v['parent'];
  const seen = v['seen'] instanceof Set ? (v['seen'] as Set<string>) : null;
  const rows: Array<readonly [string, string]> =
    parent instanceof Map ? [...(parent as Map<string, string>)].map(([c, p]) => [c, seen !== null && seen.has(c) ? `inside ${p} · on region1's chain` : `inside ${p}`] as const) : [];
  if (seen !== null) for (const s of seen) if (!(parent instanceof Map && parent.has(s))) rows.push([s, 'the outermost region · on region1\'s chain']);
  const b = str(v['b']);
  const a = str(v['a']);
  const answer = str(v['answer']);
  const found = answer !== null && answer !== '' ? true : null;
  return hashViz([], rows, null, b ?? a, found);
}

/** Independent answer: list both chains to the outermost region, then compare them from the top. */
function chainsFromTop({ regions, region1, region2 }: In): string {
  const up = new Map<string, string>();
  for (const r of regions) for (const c of r.slice(1)) up.set(c, r[0] ?? '');
  const chain = (x: string): string[] => {
    const out = [x];
    let c = x;
    while (up.has(c)) {
      c = up.get(c) ?? '';
      out.push(c);
    }
    return out.reverse();
  };
  const p = chain(region1);
  const q = chain(region2);
  let k = 0;
  while (k + 1 < p.length && k + 1 < q.length && p[k + 1] === q[k + 1]) k++;
  return p[k] ?? '';
}

export const smallestCommonRegion = problem<In, string>({
  id: 'smallest-common-region',
  title: 'Smallest Common Region',
  source: restCredit(489, 'Smallest Common Region', [
    tufPage('smallest-common-region', 'Smallest Common Region'),
    doocs(1257, 'Smallest Common Region'),
    leetcode('smallest-common-region', 1257, 'Smallest Common Region'),
  ]),
  family: 'tree',
  catalogueIds: ['t0489'],
  fields: [
    {
      name: 'regions',
      label: 'Regions',
      hint: `One list per line: a region, a colon, then the regions directly inside it, like Terra: Norland, Sudmar. Names are letters only (up to 12). Up to ${S(MAX_LINES)} lines and ${S(MAX_NAMES)} names.`,
      multiline: true,
    },
    { name: 'region1', label: 'Region 1', hint: 'A name that appears in the lists.' },
    { name: 'region2', label: 'Region 2', hint: 'Another name from the lists, different from region 1.' },
  ],
  limits: `1–${S(MAX_LINES)} lists, ${S(MAX_NAMES)} names at most, each 1–12 letters; one outermost region containing all others; each region directly inside at most one other. (The original allows 10⁴ lists of up to 20 names.)`,
  parse(raw): Parsed<In> {
    const lines = (raw['regions'] ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('regions', 'Enter at least one list, like Terra: Norland, Sudmar.');
    if (lines.length > MAX_LINES) return err('regions', `${S(lines.length)} lists is over the limit of ${S(MAX_LINES)}.`);
    const regions: string[][] = [];
    const up = new Map<string, string>();
    const heads = new Set<string>();
    const names = new Set<string>();
    for (const line of lines) {
      const m = /^([A-Za-z]+)\s*:\s*(.+)$/.exec(line);
      if (m === null) return err('regions', `"${line}" should be a region, a colon and the regions inside it, like Terra: Norland, Sudmar.`);
      const head = m[1] as string;
      const kids = (m[2] as string).split(/[\s,]+/).filter((p) => p.length > 0);
      for (const x of [head, ...kids]) if (!NAME.test(x)) return err('regions', `"${x}" should be 1 to 12 letters.`);
      if (heads.has(head)) return err('regions', `${head} has two lists; put all the regions directly inside it on one line.`);
      heads.add(head);
      for (const k of kids) {
        if (k === head) return err('regions', `${head} cannot be listed inside itself.`);
        if (up.has(k)) return err('regions', `${k} is listed inside two regions; a region is directly inside at most one other.`);
        up.set(k, head);
      }
      for (const x of [head, ...kids]) names.add(x);
      regions.push([head, ...kids]);
    }
    if (names.size > MAX_NAMES) return err('regions', `${S(names.size)} different names is over the limit of ${S(MAX_NAMES)}.`);
    const tops = [...names].filter((x) => !up.has(x));
    if (tops.length !== 1) return err('regions', `Exactly one region must contain all the others; here ${S(tops.length)} regions are inside nothing.`);
    for (const x of names) {
      let c = x;
      let steps = 0;
      while (up.has(c) && steps <= names.size) {
        c = up.get(c) ?? '';
        steps++;
      }
      if (up.has(c)) return err('regions', `Going outward from ${x} loops round; containment must form one tree.`);
    }
    const r1 = (raw['region1'] ?? '').trim();
    if (r1 === '') return err('region1', 'Enter the first region\'s name.');
    if (!names.has(r1)) return err('region1', `"${r1}" is not in the lists (names are case-sensitive).`);
    const r2 = (raw['region2'] ?? '').trim();
    if (r2 === '') return err('region2', 'Enter the second region\'s name.');
    if (!names.has(r2)) return err('region2', `"${r2}" is not in the lists (names are case-sensitive).`);
    if (r1 === r2) return err('region2', 'region2 must be different from region1.');
    return { ok: true, input: { regions, region1: r1, region2: r2 } };
  },
  oracle: chainsFromTop,
  format: (o) => o,
  pic,
  brute: {
    name: 'For each region around region1, climb from region2 to look for it',
    idea: 'Build the "directly inside" map. Then take region1, its container, its container\'s container, and so on; for each, climb all the way out from region2 to see whether that region is on region2\'s way out. The first one that is, is the smallest common region. Each try repeats the climb.',
    watch: ['row', 'k', 'parent', 'a', 'b', 'answer'],
    listing: `function solve({ regions, region1, region2 }) {
  const parent = new Map();
  let row = [];
  let k = 0;
  let a = region1;
  let b = region2;
  let answer = '';
  for (row of regions) {
    for (k = 1; k < row.length; k++) {
      parent.set(row[k], row[0]);
    }
  }
  while (answer === '') {
    b = region2;
    while (b !== undefined && b !== a) {
      b = parent.get(b);
    }
    if (b === a) answer = a;
    a = parent.get(a);
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Creates parent, a map from each region to the region directly around it.', 'Answering "what contains x?" is the only move both climbs need.', 'A Map from name to name, filled from the lists below.', 'Searching the lists for x every time would cost a full scan per step.', 'Turning containment lists into parent links.'),
      N(3, 'Declares row, the list being read.', 'Declared before the loop so the panel shows which list is being read.', 'A plain let; the for…of assigns each list to it.', 'for (const row of regions) hides it from the panel.', 'Reading a list of lists.'),
      N(4, 'Declares k, the position inside the current list.', 'Position 0 is the container; positions from 1 are the regions inside it.', 'A plain let; the inner for loop sets it.', 'Slicing off the first name and looping over the rest also works.', 'Index loops that skip a header element.'),
      N(5, 'Starts a at region1.', 'a walks outward from region1, one container at a time.', 'A plain let holding a name.', 'Recursion on the parent would do the same walk.', 'Climbing a tree by parent links.'),
      N(6, 'Starts b at region2.', 'b climbs outward from region2.', 'A plain let holding a name.', 'Recursion on the parent would do the same walk.', 'Climbing a tree by parent links.'),
      N(7, 'Starts answer empty, meaning "not found yet".', 'Names have at least one letter, so the empty string cannot be a real answer.', 'A plain string set once a common region is found.', 'Returning from inside the loop also works.', 'A result variable with a sentinel.'),
      N(8, 'Reads each containment list in turn.', 'Every list says which regions sit directly inside its first name.', 'for…of assigns each list to row.', 'An index loop over regions does the same.', 'Building a lookup from input lists.'),
      N(9, 'Takes each region listed after the first.', 'Those are the regions directly inside row[0].', 'k runs from 1 to the end of the list.', 'Starting at 0 would make a region its own container.', 'Skipping the header of a list.'),
      N(10, 'Records that row[k] sits directly inside row[0].', 'This is the link both climbs follow outward.', 'set stores row[0] under the key row[k].', 'Storing children lists instead would suit a downward search, not a climb.', 'Recording parent links.'),
      N(13, 'Keeps trying containers of region1 until a common one is found.', 'The outermost region contains everything, so the loop always ends.', 'answer stays empty until a match.', 'A loop bounded by the depth would need the depth computed first.', 'Searching candidates from smallest to largest.'),
      N(14, 'Restarts b at region2 for this candidate a.', 'Each candidate needs a fresh climb from region2.', 'Overwrites b with region2.', 'Remembering region2\'s chain once avoids this repetition; that is the optimal idea.', 'Resetting an inner search.'),
      N(15, 'Climbs while b exists and has not reached a.', 'If a contains region2, the climb from region2 passes through a.', 'b becomes undefined after the outermost region.', 'Comparing against a stored chain would make this one lookup.', 'Walking up to a target or the top.'),
      N(16, 'Moves b one step outward.', 'The next container might be a.', 'parent.get returns the container, or undefined at the top.', 'A depth table would let us jump instead of step.', 'Following a parent link.'),
      N(18, 'Takes a as the answer if region2\'s climb reached it.', 'a contains region1 by construction and now region2 as well; trying the smallest a first makes it the smallest common region.', 'b === a only when the climb stopped at a.', 'Returning a here directly is equally correct.', 'Accepting the first candidate that works.'),
      N(19, 'Moves a one step outward to the next candidate.', 'The current a does not contain region2, so a larger region is needed.', 'parent.get returns a\'s container.', 'Climbing from region2 first and testing region1\'s chain is symmetric.', 'Advancing to the next candidate.'),
      N(21, 'Returns the smallest region containing both.', 'Candidates were tried from region1 outward, so the first match is the smallest.', 'answer holds that region\'s name.', 'Returning the whole shared chain would answer a different question.', 'Returning a search result.'),
    ],
    complexity: { time: 'O(n + h²)', space: 'O(n)', reason: 'Building the map reads every name once (n). Then each of up to h regions around region1 (h = depth) triggers a climb of up to h steps from region2. The map holds n entries.' },
  },
  optimal: {
    name: 'Mark region1\'s way out, then climb from region2 to the first mark',
    idea: 'Build the "directly inside" map. Climb from region1 to the outermost region, marking every region passed (each one contains region1). Then climb from region2: the first marked region reached contains both, and it is the smallest one. This is the lowest common ancestor found with parent links.',
    watch: ['row', 'k', 'parent', 'seen', 'a', 'b'],
    listing: `function solve({ regions, region1, region2 }) {
  const parent = new Map();
  const seen = new Set();
  let row = [];
  let k = 0;
  let a = region1;
  let b = region2;
  for (row of regions) {
    for (k = 1; k < row.length; k++) {
      parent.set(row[k], row[0]);
    }
  }
  while (a !== undefined) {
    seen.add(a);
    a = parent.get(a);
  }
  while (!seen.has(b)) {
    b = parent.get(b);
  }
  return b;
}`,
    notes: [
      header,
      N(2, 'Creates parent, a map from each region to the region directly around it.', 'Answering "what contains x?" is the only move both climbs need.', 'A Map from name to name, filled from the lists below.', 'Searching the lists for x every time would cost a full scan per step.', 'Turning containment lists into parent links.'),
      N(3, 'Creates seen, the set of regions on region1\'s way out.', 'After marking them, any region on region2\'s way out can be checked instantly.', 'A Set of names, empty for now.', 'An array with includes works but costs a scan per check.', 'Marking one path to compare with another.'),
      N(4, 'Declares row, the list being read.', 'Declared before the loop so the panel shows which list is being read.', 'A plain let; the for…of assigns each list to it.', 'for (const row of regions) hides it from the panel.', 'Reading a list of lists.'),
      N(5, 'Declares k, the position inside the current list.', 'Position 0 is the container; positions from 1 are the regions inside it.', 'A plain let; the inner for loop sets it.', 'Slicing off the first name and looping over the rest also works.', 'Index loops that skip a header element.'),
      N(6, 'Starts a at region1.', 'a walks outward from region1, marking as it goes.', 'A plain let holding a name.', 'Recursion on the parent would do the same walk.', 'Climbing a tree by parent links.'),
      N(7, 'Starts b at region2.', 'b climbs outward from region2 until it meets a mark.', 'A plain let holding a name.', 'Climbing both at equal depth needs depths computed first.', 'Climbing a tree by parent links.'),
      N(8, 'Reads each containment list in turn.', 'Every list says which regions sit directly inside its first name.', 'for…of assigns each list to row.', 'An index loop over regions does the same.', 'Building a lookup from input lists.'),
      N(9, 'Takes each region listed after the first.', 'Those are the regions directly inside row[0].', 'k runs from 1 to the end of the list.', 'Starting at 0 would make a region its own container.', 'Skipping the header of a list.'),
      N(10, 'Records that row[k] sits directly inside row[0].', 'This is the link both climbs follow outward.', 'set stores row[0] under the key row[k].', 'Children lists would suit a downward search instead.', 'Recording parent links.'),
      N(13, 'Climbs from region1 until past the outermost region.', 'Every region on this way out contains region1 (a region contains itself).', 'parent.get gives undefined after the top, ending the loop.', 'Stopping early is impossible: we do not yet know where region2 joins.', 'Walking a path to the root.'),
      N(14, 'Marks a as containing region1.', 'region2\'s climb will stop at the first marked region.', 'add puts the name into the set.', 'Storing the depth too would allow the equal-depth method.', 'Marking one root path to meet another.'),
      N(15, 'Moves a one step outward.', 'The next container also contains region1.', 'parent.get returns the container, or undefined at the top.', 'A recursive helper would do the same.', 'Following a parent link.'),
      N(17, 'Climbs from region2 while b is not marked.', 'The first marked region on region2\'s way out contains both and is the smallest such.', 'has checks the set in O(1).', 'Comparing two full chains from the top (the oracle\'s way) also works.', 'Walking up to the first shared ancestor.'),
      N(18, 'Moves b one step outward.', 'b contains region2 but not region1, so a larger region is needed.', 'parent.get returns b\'s container.', 'Climbing both chains in step needs their depths equalised first.', 'Following a parent link.'),
      N(20, 'Returns the first marked region on region2\'s way out.', 'It contains both, and every smaller region around region2 lacked region1.', 'b is the meeting point of the two climbs.', 'Returning seen would list every region around region1, not the answer.', 'Returning the lowest common ancestor.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Building the map reads each name once; each climb takes at most one step per level. The map and the marked set hold at most n names.' },
  },
  teaching: {
    statement: 'Regions nest inside each other. Each list names a region first, followed by the regions directly inside it. A region counts as containing itself, and containment carries through (if A holds B and B holds C, A holds C). One region contains all the others, and each region sits directly inside at most one other. Given two different regions, return the smallest region that contains both.',
    inputFormat: 'regions: one list per line, "Region: Inner, Inner". region1 and region2: two different names from the lists (letters only, case-sensitive).',
    outputFormat: 'The name of the smallest region containing both region1 and region2 (it may be one of them).',
    intuition: 'The lists describe a tree with the outermost region at the top. Everything containing region1 lies on its way up to the top, and the same for region2. The answer is where the two ways up first meet: their lowest common ancestor.',
    bruteForce: 'For each region on region1\'s way up, from the smallest, climb all the way from region2 to see whether that region is on its way up. With depth h this is O(h²) after the O(n) map, and O(n) memory for the map.',
    optimal: 'Mark every region on region1\'s way up in a set, then climb from region2 until reaching a marked region: O(n) time to build the map plus O(h) for the climbs, O(n) memory.',
    edgeCases: ['One region contains the other: the answer is the outer one of the two.', 'The two meet only at the outermost region.', 'Single-letter names are allowed.', 'region1 and region2 are siblings: the answer is their shared parent.'],
    mistakes: ['Forgetting that a region contains itself, so missing the case where region2 is inside region1.', 'Searching downward from the top instead of climbing with parent links.', 'Starting k at 0 and mapping a region to itself.', 'Returning the outermost region whenever both are found, instead of the smallest.'],
    hints: ['Which regions contain region1? List them from region1 outward.', 'Climbing from region2, which of those regions do you meet first?'],
    interview: 'Recognise it as lowest common ancestor in a tree given as parent links. Build the parent map, mark one path, climb the other. Mention the alternative of equalising depths and climbing both together, which uses O(1) extra memory beyond the map.',
  },
  examples: [
    { name: 'Meet one level up', raw: { regions: 'Terra: Norland, Sudmar\nNorland: Frost, Pines\nSudmar: Dunes\nPines: Cedar, Birch', region1: 'Cedar', region2: 'Frost' }, why: 'Cedar is inside Pines inside Norland; Frost is directly inside Norland, so the two ways up meet at Norland.' },
    { name: 'Meet only at the top', raw: { regions: 'Terra: Norland, Sudmar\nNorland: Frost, Pines\nSudmar: Dunes\nPines: Cedar, Birch', region1: 'Birch', region2: 'Dunes' }, why: 'The two are on different sides of Terra, so only the outermost region contains both.' },
    { name: 'One contains the other', raw: { regions: 'Terra: Norland, Sudmar\nNorland: Frost, Pines\nSudmar: Dunes\nPines: Cedar, Birch', region1: 'Pines', region2: 'Birch' }, why: 'Pines holds Birch and contains itself, so Pines is the answer.' },
    { name: 'Smallest input, one-letter names', raw: { regions: 'A: B, C', region1: 'B', region2: 'C' }, why: 'Two regions directly inside one outer region: the answer is the outer one.' },
  ],
  generate(rand) {
    const pool = ['Arden', 'Brill', 'Corva', 'Dune', 'Elm', 'Fenn', 'Gale', 'Holt', 'Isle', 'Jura', 'Kest', 'Lorn', 'Mire', 'Nook', 'Oaks', 'Pike', 'Q', 'Rye'];
    for (let k = pool.length - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      const t = pool[k] as string;
      pool[k] = pool[j] as string;
      pool[j] = t;
    }
    const n = randInt(rand, 2, MAX_NAMES);
    const names = pool.slice(0, n);
    const chain = n <= MAX_LINES + 1 && rand() < 0.3;
    const kids: string[][] = names.map(() => []);
    for (let k = 1; k < n; k++) kids[chain ? k - 1 : randInt(rand, 0, Math.min(k - 1, MAX_LINES - 1))]?.push(names[k] as string);
    const heads = names.map((_, k) => k).filter((k) => (kids[k] ?? []).length > 0);
    for (let k = heads.length - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      const t = heads[k] as number;
      heads[k] = heads[j] as number;
      heads[j] = t;
    }
    const i1 = randInt(rand, 0, n - 1);
    let i2 = randInt(rand, 0, n - 2);
    if (i2 >= i1) i2++;
    return {
      regions: heads.map((k) => `${names[k] ?? ''}: ${(kids[k] ?? []).join(', ')}`).join('\n'),
      region1: names[i1] ?? '',
      region2: names[i2] ?? '',
    };
  },
});
