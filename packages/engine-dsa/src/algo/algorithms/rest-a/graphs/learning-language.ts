import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly m: number;
  readonly languages: number[][];
}

const header = solveNote(
  'returns the fewest single lessons (one employee learns one language) after which every employee can reach every other, directly or through translators',
  'n (employees), m (languages) and languages, the list each employee already speaks',
  'A plain function with an inner helper keeps the grouping visible; no class is needed.',
  'Connecting teams, networks or systems that can only talk through a shared protocol, at least cost.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** Employees as rows, languages as columns; visited employees are done, the one being explored is hot. */
function table(v: Vars, input: In): Viz {
  const visited = Array.isArray(v['visited']) ? (v['visited'] as boolean[]) : [];
  const a = num(v['a']);
  const b = num(v['b']);
  const start = num(v['start']);
  const cells = input.languages.map((known) => Array.from({ length: input.m }, (_, c): string => (known.includes(c + 1) ? `L${S(c + 1)}` : '')));
  const tones = input.languages.map((known, r) =>
    Array.from({ length: input.m }, () => (r === a || (a === null && r === start) ? ('on' as const) : r === b ? ('muted' as const) : visited[r] === true ? ('done' as const) : known.length === 0 ? ('off' as const) : ('plain' as const))),
  );
  return gridViz(cells, {
    tones,
    rowLabels: input.languages.map((_, r) => `employee ${S(r)}`),
    colLabels: Array.from({ length: input.m }, (_, c) => `L${S(c + 1)}`),
    depsLabel: 'who speaks what (hot: being explored, dimmed: being compared, done: reached)',
  });
}

/** The language forest: parent[x] for each language 1..m (slot 0 unused). */
function forest(v: Vars): Viz {
  const parent = Array.isArray(v['parent']) ? (v['parent'] as number[]) : [];
  const marks: Record<string, number> = {};
  const lang = num(v['lang']);
  const x = num(v['x']);
  if (lang !== null && lang < parent.length) marks['lang'] = lang;
  if (x !== null && x < parent.length) marks['x'] = x;
  return arrayViz(parent, { marks, highlight: Object.values(marks), settled: parent.flatMap((p, i): number[] => (i > 0 && p === i ? [i] : [])) });
}

export const learningLanguage = problem<In, number>({
  id: 'learning-language',
  title: 'Learning language',
  source: restCredit(1204, 'Learning language', [tufPage('learning-language', 'Learning language')]),
  family: 'dsu',
  catalogueIds: ['t1204'],
  fields: [
    { name: 'm', label: 'Languages m', hint: 'A whole number from 2 to 6. Languages are numbered 1 to m.' },
    {
      name: 'languages',
      label: 'Who speaks what',
      hint: 'One line per employee (2 to 6 lines): the language numbers that employee speaks, separated by commas, or - for none.',
      multiline: true,
    },
  ],
  limits: '2–6 employees, 2–6 languages; each employee lists distinct languages from 1 to m, or none. (The original allows 100 of each; six keeps the table readable.) n is the number of lines.',
  parse(raw): Parsed<In> {
    const m = intValue(raw['m'], 'm', 2, 6);
    if (!m.ok) return m;
    const lines = (raw['languages'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length < 2) return err('languages', 'Enter at least 2 employees, one per line (use - for an employee who speaks none).');
    if (lines.length > 6) return err('languages', `${S(lines.length)} employees is over the limit of 6.`);
    const languages: number[][] = [];
    for (const [r, line] of lines.entries()) {
      if (line === '-') {
        languages.push([]);
        continue;
      }
      const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
      const known: number[] = [];
      for (const p of parts) {
        if (!/^\d+$/.test(p)) return err('languages', `Line ${S(r + 1)}: "${p}" is not a language number (use - for none).`);
        const x = Number(p);
        if (x < 1 || x > m.input) return err('languages', `Line ${S(r + 1)}: language ${p} is outside 1 to ${S(m.input)}.`);
        if (known.includes(x)) return err('languages', `Line ${S(r + 1)}: language ${p} is listed twice.`);
        known.push(x);
      }
      languages.push(known);
    }
    return { ok: true, input: { n: languages.length, m: m.input, languages } };
  },
  oracle({ n, languages }) {
    let groups: Array<Set<number>> = languages.filter((k) => k.length > 0).map((k) => new Set(k));
    let merged = true;
    while (merged) {
      merged = false;
      const next: Array<Set<number>> = [];
      for (const g of groups) {
        const hit = next.find((h) => [...g].some((x) => h.has(x)));
        if (hit === undefined) next.push(new Set(g));
        else {
          g.forEach((x) => hit.add(x));
          merged = true;
        }
      }
      groups = next;
    }
    const silent = languages.filter((k) => k.length === 0).length;
    return groups.length === 0 ? n : silent + groups.length - 1;
  },
  format: (o) => S(o),
  pic: table,
  brute: {
    name: 'Group employees by searching who can talk',
    idea: 'Treat employees as points, joined when two of them share a language. A depth-first search from each unreached speaker marks one whole group. Each silent employee needs one lesson, and the groups need one lesson fewer than their number to be joined; if nobody speaks anything, everyone needs a lesson.',
    watch: ['silent', 'groups', 'start', 'visited', 'stack', 'a', 'b'],
    listing: `function solve({ n, languages }) {
  const visited = new Array(n).fill(false);
  let groups = 0;
  let silent = 0;
  for (let start = 0; start < n; start++) {
    if (languages[start].length === 0) {
      silent++;
    } else if (!visited[start]) {
      groups++;
      visited[start] = true;
      const stack = [start];
      while (stack.length > 0) {
        const a = stack.pop();
        for (let b = 0; b < n; b++) {
          if (!visited[b] && languages[a].some((x) => languages[b].includes(x))) {
            visited[b] = true;
            stack.push(b);
          }
        }
      }
    }
  }
  if (groups === 0) {
    return n;
  }
  return silent + groups - 1;
}`,
    notes: [
      header,
      N(2, 'Marks every employee as not yet reached, visited.', 'Each employee must be counted in exactly one group.', 'An array of n false values, one per employee.', 'A Set of reached employees would work the same way.', 'The visited marks of any graph search.'),
      N(3, 'Starts the count of talking groups at 0.', 'The number of groups decides how many lessons join them.', 'groups goes up once per new search.', 'Counting with union-find roots is the other common way.', 'Counting connected components.'),
      N(4, 'Starts the count of silent employees at 0.', 'Someone who speaks nothing must take at least one lesson, whatever else happens.', 'silent goes up once per employee with an empty list.', 'Filtering the lists first would give the same number.', 'Handling a special case separately from the graph.'),
      N(5, 'Walks over every employee, start.', 'Each one is either silent, already in a group, or the first of a new group.', 'start runs from 0 to n - 1.', 'Starting only from speakers would need a separate list.', 'The outer loop of component counting.'),
      N(6, 'Checks whether this employee speaks no language.', 'A silent employee cannot be joined to anybody without a lesson.', 'An empty list has length 0.', 'Treating them as a group of one would overcount by giving them a free link.', 'Separating isolated points before the search.'),
      N(7, 'Counts one more silent employee.', 'Each one will need exactly one lesson.', 'silent grows by one.', 'Adding to the answer directly would mix two different counts.', 'Tallying a special case.'),
      N(8, 'Takes the branch when this speaker is not in any group yet.', 'An unreached speaker starts a group nobody has explored.', 'The else if runs only when the speaker check above was false.', 'Checking visited before the silence test would give the same result.', 'Starting a new component search.'),
      N(9, 'Counts a new group of employees who can talk.', 'This search will reach everyone connected to start.', 'groups grows by one per search.', 'Labelling each employee with a group number would show the groups too.', 'Counting connected components.'),
      N(10, 'Marks start as reached.', 'It must not be pushed again by a neighbour.', 'Set before the search so it is never revisited.', 'Marking on pop would allow duplicates on the stack.', 'Marking a node when it enters the frontier.'),
      N(11, 'Puts start on the stack of employees to explore.', 'The search grows outward from here.', 'An array used as a stack: push and pop at the end.', 'A queue (breadth-first) finds the same group in a different order.', 'Seeding a depth-first search.'),
      N(12, 'Keeps exploring while someone is waiting on the stack.', 'An empty stack means the whole group has been found.', 'Each employee is pushed at most once, so the loop ends.', 'Recursion would use the call stack instead.', 'The main loop of an iterative search.'),
      N(13, 'Takes the next employee to explore, a.', 'Its talking partners join the same group.', 'pop removes the last pushed employee.', 'shift would make this breadth-first.', 'Visiting the next node of a search.'),
      N(14, 'Tries every employee b as a partner of a.', 'There is no list of partners, so every pair is tested.', 'b runs over all n employees.', 'Building a language-to-employees index would avoid testing every pair.', 'Scanning neighbours in an implicit graph.'),
      N(15, 'Checks that b is unreached and shares a language with a.', 'A shared language means a and b talk directly, so b is in this group.', 'some stops at the first language of a that b also speaks.', 'Precomputing a shares-a-language table would cost O(n² · m) up front.', 'Testing an edge that is defined by a rule, not stored.'),
      N(16, 'Marks b as reached.', 'b belongs to this group and must not start or join another.', 'Marked as it is pushed, so it is pushed once.', 'Marking later could push b twice.', 'Marking a node when it enters the frontier.'),
      N(17, 'Adds b to the stack to explore its partners too.', 'People b can talk to are also in this group.', 'push adds b at the end of the stack.', 'Recursing into b would do the same with the call stack.', 'Growing the search frontier.'),
      N(23, 'Checks whether nobody speaks any language.', 'With no group at all there is nothing to join; everyone must learn the same language.', 'groups is 0 only when every list was empty.', 'The general formula would give n - 1 here, one too few.', 'Guarding the degenerate case.'),
      N(24, 'Returns n: one lesson for every employee.', 'Each needs a language, and one shared language then links them all.', 'n lessons, all of the same language.', 'Teaching two languages would only add lessons.', 'Returning the degenerate answer.'),
      N(26, 'Returns one lesson per silent employee plus one per extra group.', 'Joining g groups needs g - 1 lessons, and each silent employee needs one.', 'silent + groups - 1.', 'Teaching every speaker a common language would cost more.', 'Turning a component count into a cost.'),
    ],
    complexity: { time: 'O(n² · m²)', space: 'O(n)', reason: 'Each explored employee tests all n others, and each test compares up to m by m languages; the marks and stack take O(n).' },
  },
  optimal: {
    name: 'Join languages with union-find',
    idea: 'Group languages instead of employees: an employee who speaks several languages ties them together. Union-find keeps those ties. Speakers in the same language group can talk, so the groups needing joining are the distinct roots among the languages anyone speaks; silent employees still need one lesson each.',
    watch: ['parent', 'silent', 'used', 'known', 'lang', 'roots', 'x'],
    pic: (v) => forest(v),
    listing: `function solve({ n, m, languages }) {
  const parent = Array.from({ length: m + 1 }, (_, i) => i);
  function find(x) {
    while (parent[x] !== x) {
      x = parent[x];
    }
    return x;
  }
  let silent = 0;
  const used = new Set();
  for (const known of languages) {
    if (known.length === 0) {
      silent++;
      continue;
    }
    for (const lang of known) {
      used.add(lang);
      parent[find(lang)] = find(known[0]);
    }
  }
  const roots = new Set();
  for (const lang of used) {
    roots.add(find(lang));
  }
  if (roots.size === 0) {
    return n;
  }
  return silent + roots.size - 1;
}`,
    notes: [
      header,
      N(2, 'Gives every language its own group: parent[x] = x.', 'At the start no employee has tied any languages together.', 'Slots 1 to m are the languages; slot 0 is unused so numbers match indices.', 'Joining employees instead would need n slots and a language-to-employee index.', 'Initialising a union-find structure.'),
      N(3, 'Defines find, which follows parent links to a group\'s root.', 'Two languages are in one group exactly when they lead to the same root.', 'A loop that climbs until a language is its own parent.', 'Path compression would make later finds faster; at this size it is not needed.', 'The lookup half of union-find.'),
      N(4, 'Keeps climbing while x is not the root of its group.', 'Only the root speaks for the whole group.', 'parent[x] === x marks a root.', 'A recursive find reads the same but uses the call stack.', 'Walking up a union-find tree.'),
      N(5, 'Moves x up to its parent.', 'Each step gets closer to the root.', 'x takes the value stored in parent[x].', 'Setting parent[x] to its grandparent here would halve the path as it goes.', 'One step up a union-find tree.'),
      N(7, 'Returns the root of x\'s group.', 'Callers compare roots to see whether two languages are already joined.', 'x is now a language that is its own parent.', 'Returning the depth as well would allow union by height.', 'Ending a union-find lookup.'),
      N(9, 'Starts the count of silent employees at 0.', 'They are not tied to any language, so union-find cannot see them.', 'Incremented once per empty list.', 'Counting them afterwards with a filter is equally clear.', 'Handling the special case outside the structure.'),
      N(10, 'Creates the set of languages somebody speaks, used.', 'Languages no one speaks are not groups that need joining.', 'A Set holds each language number once.', 'A boolean array of size m + 1 would do the same.', 'Restricting a count to the items that matter.'),
      N(11, 'Walks over each employee\'s list, known.', 'Every employee ties together all the languages they speak.', 'for … of gives the lists in order.', 'An index loop would also give the employee number, which is not needed.', 'Feeding relations into union-find.'),
      N(12, 'Checks whether this employee speaks nothing.', 'A silent employee ties no languages and needs a lesson.', 'An empty list has length 0.', 'Skipping the test lets the inner loop do nothing, but the count would be lost.', 'Catching the special case early.'),
      N(13, 'Counts one more silent employee.', 'Each will need exactly one lesson.', 'silent grows by one.', 'Adding n - speakers at the end is the same count.', 'Tallying the special case.'),
      N(14, 'Skips to the next employee.', 'There are no languages to tie for this one.', 'continue jumps to the next list.', 'An else block around the inner loop would do the same.', 'Leaving a loop pass early.'),
      N(16, 'Walks over the languages this employee speaks, lang.', 'All of them become one group, since this person can translate between them.', 'for … of over the list.', 'Joining each to the next one in the list also ties them all.', 'Applying one relation to several items.'),
      N(17, 'Records lang as spoken by somebody.', 'Only spoken languages form groups that must be joined.', 'used.add ignores a language already present.', 'Checking parent links later cannot tell unused languages apart.', 'Marking items that take part.'),
      N(18, 'Joins lang\'s group to the group of the employee\'s first language.', 'This employee speaks both, so their speakers can talk through them.', 'The root of lang\'s group is pointed at the root of known[0]\'s group.', 'Union by size would keep trees shallow on large inputs.', 'The union half of union-find.'),
      N(21, 'Creates a set of distinct group roots, roots.', 'Each distinct root is one group of speakers who can already talk.', 'A Set keeps each root once.', 'Counting languages that are their own parent would also count unspoken ones.', 'Counting components after all unions.'),
      N(22, 'Walks over every spoken language, lang.', 'Each one belongs to exactly one group.', 'Iterates the used set.', 'Iterating 1 to m and testing used is the same work.', 'Collecting component roots.'),
      N(23, 'Adds the root of lang\'s group.', 'Languages in the same group give the same root, so it is counted once.', 'find climbs to the root; the Set ignores repeats.', 'A counter increased only when parent[lang] === lang gives the same number.', 'Counting distinct components.'),
      N(25, 'Checks whether nobody speaks any language.', 'With no group at all, everyone must learn one shared language.', 'roots.size is 0 only when used is empty.', 'The general formula would give n - 1 here, one too few.', 'Guarding the degenerate case.'),
      N(26, 'Returns n: one lesson for every employee.', 'Everyone learns the same language and is then linked.', 'n is the number of employees.', 'Any other plan costs at least as much.', 'Returning the degenerate answer.'),
      N(28, 'Returns one lesson per silent employee plus one per extra group.', 'g groups need g - 1 lessons to join; each lesson can merge at most two groups.', 'silent + roots.size - 1.', 'Counting groups of employees instead of languages gives the same number.', 'Turning a component count into a cost.'),
    ],
    complexity: { time: 'O(L · m)', space: 'O(m)', reason: 'L is the total length of all lists; each language costs two finds of at most m steps without path compression. The forest and sets take O(m).' },
  },
  teaching: {
    statement: 'A company has n employees and m official languages numbered 1 to m. Each employee speaks some of them, possibly none. Two employees can talk if they share a language, and messages may pass through any chain of colleagues. A lesson teaches one employee one language and costs 1. Find the least number of lessons after which every employee can reach every other.',
    inputFormat: 'n and m: the numbers of employees and languages. languages: for each employee, the distinct language numbers they speak (possibly an empty list).',
    outputFormat: 'One whole number: the fewest lessons needed.',
    intuition: 'Speakers fall into groups that can already talk. One lesson (someone learns a language of another group) joins two groups, so g groups need g - 1 lessons. Silent employees each need one lesson. If no one speaks anything, all n must learn the same language.',
    bruteForce: 'Search the "shares a language" graph between employees to count groups: O(n² · m²) time.',
    optimal: 'Union-find over languages, tying together each employee\'s languages, then count distinct roots among spoken languages: about O(L · m), near-linear with path compression.',
    edgeCases: ['Nobody speaks anything: the answer is n, not n - 1.', 'Everyone already linked: the answer is 0.', 'A language that no one speaks is not a group and must not be counted.', 'One silent employee among linked speakers: the answer is 1.'],
    mistakes: ['Returning silent + groups - 1 when there are no groups, which gives n - 1.', 'Counting every language as a group, including unspoken ones.', 'Treating silent employees as their own groups that are already "connected" to nobody but costing nothing.'],
    hints: ['How many groups can one lesson join together at most?', 'Is it easier to group employees, or to group the languages they bridge?'],
    interview: 'Say the formula (silent + groups - 1, or n when there are no groups) and why one lesson merges at most two groups. Then pick union-find, over employees or over languages, and mention path compression.',
  },
  examples: [
    { name: 'A chain already linked', raw: { m: '4', languages: '1\n1, 2\n2, 3\n3, 4' }, why: 'Each neighbour shares one language, so everyone is linked through the chain: 0 lessons.' },
    { name: 'Nobody speaks anything', raw: { m: '2', languages: '-\n-\n-\n-' }, why: 'The degenerate case: all four must learn a language, so 4, not 3.' },
    { name: 'Two groups and a silent employee', raw: { m: '5', languages: '1, 2\n2\n4, 5\n-\n5' }, why: 'Groups {0, 1} and {2, 4} need 1 lesson to join, and employee 3 needs 1: total 2.' },
    { name: 'Separate speakers', raw: { m: '3', languages: '1\n2\n3' }, why: 'Three groups of one, so two lessons join them.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 6);
    const m = randInt(rand, 2, 6);
    const empty = rand() < 0.15;
    const lines = Array.from({ length: n }, (): string => {
      if (empty || rand() < 0.2) return '-';
      const pool = Array.from({ length: m }, (_, i): number => i + 1).filter(() => rand() < 0.35);
      return pool.length === 0 ? '-' : pool.join(', ');
    });
    return { m: S(m), languages: lines.join('\n') };
  },
});
