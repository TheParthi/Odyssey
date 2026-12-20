import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

type Op = ['join', number, number] | ['add', number, number] | ['get', number];

interface In {
  readonly n: number;
  readonly ops: Op[];
}

const TITLE = 'Design Team Experience System';
const MAX_N = 6;
const MAX_OPS = 9;
const MAX_V = 100;

const header = solveNote(
  'plays the part of the Experience class: it replays every join, add and get in order and returns what each get reports',
  'n, the number of players, and ops, the list of operations',
  'solve stands in for the judge: it builds the state once and makes one method call per operation.',
  'Union-find questions where a whole group receives an update and single members are read later.',
);

function parseOps(raw: string | undefined, n: number): Parsed<Op[]> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation, separated by ; or new lines, such as "join 1 2", "add 1 30" or "get 2".');
  if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} operations is over the limit of ${S(MAX_OPS)}.`);
  const out: Op[] = [];
  for (const [k, line] of lines.entries()) {
    const p = line.toLowerCase().split(/[\s,]+/).filter((x) => x.length > 0);
    const at = `Operation ${S(k + 1)} ("${line}")`;
    const nums = p.slice(1);
    if (!nums.every((x) => /^\d+$/.test(x))) return err('ops', `${at}: the numbers must be whole numbers.`);
    const v = nums.map(Number);
    const player = (x: number | undefined): boolean => x !== undefined && x >= 1 && x <= n;
    if (p[0] === 'join' && v.length === 2) {
      if (!player(v[0]) || !player(v[1])) return err('ops', `${at}: players must be from 1 to ${S(n)}.`);
      out.push(['join', v[0] ?? 1, v[1] ?? 1]);
    } else if (p[0] === 'add' && v.length === 2) {
      if (!player(v[0])) return err('ops', `${at}: the player must be from 1 to ${S(n)}.`);
      if ((v[1] ?? 0) < 1 || (v[1] ?? 0) > MAX_V) return err('ops', `${at}: the XP added must be from 1 to ${S(MAX_V)}.`);
      out.push(['add', v[0] ?? 1, v[1] ?? 1]);
    } else if (p[0] === 'get' && v.length === 1) {
      if (!player(v[0])) return err('ops', `${at}: the player must be from 1 to ${S(n)}.`);
      out.push(['get', v[0] ?? 1]);
    } else {
      return err('ops', `${at}: write "join x y", "add x v" or "get x".`);
    }
  }
  return { ok: true, input: out };
}

/** XP of every player 0..n, from the brute's xp array or from the optimal's parent and bonus arrays. */
function xpNow(v: Readonly<Record<string, unknown>>, n: number): number[] {
  if (Array.isArray(v['xp'])) return (v['xp'] as number[]).slice();
  const parent = Array.isArray(v['parent']) ? (v['parent'] as number[]) : [];
  const bonus = Array.isArray(v['bonus']) ? (v['bonus'] as number[]) : [];
  return Array.from({ length: n + 1 }, (_, p): number => {
    let x = p;
    let total = bonus[x] ?? 0;
    for (let guard = 0; guard <= n && parent[x] !== undefined && parent[x] !== x; guard++) {
      x = parent[x] ?? x;
      total += bonus[x] ?? 0;
    }
    return total;
  });
}

function picture(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const fallback = Array.from({ length: input.n + 1 }, (_, p): number => p);
  const parent = Array.isArray(v['team']) ? (v['team'] as number[]).slice() : Array.isArray(v['parent']) ? (v['parent'] as number[]).slice() : fallback;
  const root = (x: number): number => {
    let y = x;
    for (let g = 0; g <= parent.length && parent[y] !== y; g++) y = parent[y] ?? y;
    return y;
  };
  const size = parent.map((_, k): number => (k > 0 && root(k) === k ? parent.filter((__, z) => z > 0 && root(z) === k).length : 0));
  const op = Array.isArray(v['op']) ? (v['op'] as unknown[]) : [];
  const a = typeof op[1] === 'number' ? op[1] : null;
  const b = op[0] === 'join' && typeof op[2] === 'number' ? op[2] : null;
  const xp = xpNow(v, input.n);
  const got = Array.isArray(v['out']) ? (v['out'] as number[]) : [];
  return {
    kind: 'dsu',
    parent,
    size,
    highlight: [a, b].filter((x): x is number => x !== null),
    edge: a !== null && b !== null ? [a, b] : null,
    components: parent.filter((p, k) => k > 0 && p === k).length,
    answers: [`XP: ${xp.slice(1).map((x, k) => `${S(k + 1)}→${S(x)}`).join(', ')}`, `get results so far: [${got.join(', ')}]`, 'node 0 is unused (players are 1 to n)'],
  };
}

export const designTeamExperienceSystem = problem<In, number[]>({
  id: 'design-team-experience-system',
  title: TITLE,
  source: restCredit(1276, TITLE, [page(`TakeUForward practice page: "${TITLE}"`, 'https://takeuforward.org/practice/dsa/design-team-experience-system')]),
  family: 'dsu',
  catalogueIds: ['t1276'],
  fields: [
    { name: 'n', label: 'Players n', hint: `A whole number from 1 to ${S(MAX_N)}. Players are numbered 1 to n.` },
    { name: 'ops', label: 'Operations', hint: `1 to ${S(MAX_OPS)} operations separated by ;: "join x y", "add x v" (v from 1 to ${S(MAX_V)}) or "get x".` },
  ],
  limits: `1–${S(MAX_N)} players, 1–${S(MAX_OPS)} operations, XP per add 1–${S(MAX_V)}. (The original allows 200,000 players and 200,000 operations.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const ops = parseOps(raw['ops'], n.input);
    if (!ops.ok) return ops;
    return { ok: true, input: { n: n.input, ops: ops.input } };
  },
  oracle({ n, ops }) {
    const teamOf = new Map<number, Set<number>>();
    for (let p = 1; p <= n; p++) teamOf.set(p, new Set([p]));
    const xp: number[] = new Array<number>(n + 1).fill(0);
    const res: number[] = [];
    for (const op of ops) {
      if (op[0] === 'join') {
        const s1 = teamOf.get(op[1]) ?? new Set<number>();
        const s2 = teamOf.get(op[2]) ?? new Set<number>();
        if (s1 === s2) continue;
        const merged = new Set<number>([...s1, ...s2]);
        for (const m of merged) teamOf.set(m, merged);
      } else if (op[0] === 'add') {
        for (const m of teamOf.get(op[1]) ?? []) xp[m] = (xp[m] ?? 0) + op[2];
      } else {
        res.push(xp[op[1]] ?? 0);
      }
    }
    return res;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: picture,
  brute: {
    name: 'Team labels and per-player XP',
    idea: 'Give every player a team label and an XP counter. A join relabels every player of one team; an add walks all players and raises the XP of those with the same label. Each join or add costs O(n).',
    watch: ['team', 'xp', 'out', 'op', 'from', 'to', 'p'],
    listing: `function solve({ n, ops }) {
  const team = Array.from({ length: n + 1 }, (_, p) => p);
  const xp = new Array(n + 1).fill(0);
  const out = [];
  for (const op of ops) {
    if (op[0] === 'join') {
      const from = team[op[1]];
      const to = team[op[2]];
      for (let p = 1; p <= n; p++) {
        if (team[p] === from) {
          team[p] = to;
        }
      }
    } else if (op[0] === 'add') {
      for (let p = 1; p <= n; p++) {
        if (team[p] === team[op[1]]) {
          xp[p] += op[2];
        }
      }
    } else {
      out.push(xp[op[1]]);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Gives every player their own team label, equal to their number.', 'At the start each player is alone in a team.', 'Array.from builds [0, 1, …, n]; slot 0 is unused so players can use their own numbers.', 'Labels starting at 0 would force a - 1 on every lookup.', 'Initialising one group per element.'),
      N(3, 'Gives every player 0 XP.', 'Nobody has earned anything yet.', 'An array of n + 1 zeros, slot 0 unused.', 'A Map would also work; an array is direct for numbered players.', 'Per-element counters.'),
      N(4, 'Starts the list of get results.', 'Each get adds one number in order.', 'An empty array filled by push.', 'Nothing smarter is needed for the output.', 'Collecting answers of read operations.'),
      N(5, 'Takes the operations one by one.', 'Each get must see exactly the joins and adds before it.', 'for...of over ops.', 'Reordering operations would change the answers.', 'Replaying a design-question script.'),
      N(6, 'Checks whether this operation is a join.', 'join merges two teams.', "op[0] is the operation's name.", 'A lookup table of handlers would hide the three cases.', 'Dispatching on an operation name.'),
      N(7, 'Reads the label of x\'s team.', 'Every player carrying this label must move.', 'team[op[1]], the label of x.', 'Reading it inside the loop would change as labels are rewritten.', 'Saving a value before mutating the array it came from.'),
      N(8, 'Reads the label of y\'s team.', 'Players of x\'s team take this label.', 'team[op[2]], the label of y.', 'Picking the smaller label would also do; any fixed choice works.', 'Choosing the surviving group name.'),
      N(9, 'Walks every player.', 'Members of x\'s team can be anywhere in the numbering.', 'p runs from 1 to n.', 'Keeping member lists would avoid scanning everyone.', 'A full scan to find a group\'s members.'),
      N(10, 'Checks whether player p is in x\'s team.', 'Only that team is being relabelled.', 'Compares p\'s label with the saved from label.', 'Comparing with team[op[1]] directly breaks once op[1] is relabelled.', 'Filtering members of one group.'),
      N(11, 'Moves player p to y\'s team.', 'After the join both teams share one label.', 'team[p] becomes to; if x and y were already together nothing changes.', 'A separate "same team" check first would only save a scan.', 'Relabelling during a merge.'),
      N(14, 'Checks whether this operation is an add.', 'add gives XP to the whole current team of x.', "op[0] === 'add'.", 'Testing the length of op cannot tell add from join.', 'The second case of the dispatch.'),
      N(15, 'Walks every player.', 'Each member of x\'s team must receive the XP now.', 'p runs from 1 to n.', 'With member lists this loop would visit only the team.', 'A full scan to update a group.'),
      N(16, 'Checks whether player p is in x\'s team right now.', 'XP goes only to current members; later joiners do not receive it.', 'Labels match exactly when they are in the same team.', 'Storing team XP instead would hand it to later joiners, which is wrong.', 'Filtering members of one group.'),
      N(17, 'Adds v XP to player p.', 'p is a current team member.', 'xp[p] grows by op[2].', 'A team-level counter is the lazy idea the optimal uses.', 'Applying an update to each member.'),
      N(21, 'Records player x\'s XP for this get.', 'get reports one player\'s current XP.', 'xp[op[1]] is read and pushed to out.', 'Nothing has to be summed: the array is always up to date.', 'Answering a point read.'),
      N(24, 'Returns the results of every get, in order.', 'All operations have been replayed.', 'out holds one number per get.', 'Returning xp would answer a different question.', 'The end of a design-question replay.'),
    ],
    complexity: { time: 'O(q · n)', space: 'O(n)', reason: 'Every join and every add scans all n players, for q operations; the label and XP arrays hold n + 1 slots each.' },
  },
  optimal: {
    name: 'Union-find with a lazy bonus on each root',
    idea: 'Keep the teams as union-find trees and store XP on the nodes: a player\'s XP is the sum of the bonus values on the path from them to their root. add puts v on the root only. When one root is hung under another, subtract the new root\'s bonus from the old root so its members do not inherit XP given before they joined.',
    watch: ['parent', 'size', 'bonus', 'out', 'op', 'x', 'total', 'a', 'b'],
    listing: `function solve({ n, ops }) {
  const parent = Array.from({ length: n + 1 }, (_, p) => p);
  const size = new Array(n + 1).fill(1);
  const bonus = new Array(n + 1).fill(0);
  const out = [];
  function root(x) {
    while (parent[x] !== x) {
      x = parent[x];
    }
    return x;
  }
  function value(x) {
    let total = bonus[x];
    while (parent[x] !== x) {
      x = parent[x];
      total += bonus[x];
    }
    return total;
  }
  for (const op of ops) {
    if (op[0] === 'join') {
      let a = root(op[1]);
      let b = root(op[2]);
      if (a === b) {
        continue;
      }
      if (size[a] > size[b]) {
        [a, b] = [b, a];
      }
      parent[a] = b;
      size[b] += size[a];
      bonus[a] -= bonus[b];
    } else if (op[0] === 'add') {
      bonus[root(op[1])] += op[2];
    } else {
      out.push(value(op[1]));
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Makes every player the root of their own tree.', 'Each player starts alone in a team.', 'parent[p] = p marks p as a root; slot 0 is unused.', 'Using -1 for roots is another common convention.', 'Initialising a union-find forest.'),
      N(3, 'Sets every tree size to 1.', 'Hanging the smaller tree under the larger keeps paths short.', 'An array of ones, read only at roots.', 'Union by rank (height) works just as well.', 'Union by size in union-find.'),
      N(4, 'Sets every bonus to 0.', 'A player\'s XP will be the sum of bonuses on the way to the root, which is 0 at first.', 'An array of zeros, one per node.', 'Storing XP per player would make add cost a whole team.', 'Lazy values kept on tree nodes.'),
      N(5, 'Starts the list of get results.', 'Each get adds one number in order.', 'An empty array filled by push.', 'Nothing smarter is needed for the output.', 'Collecting answers of read operations.'),
      N(6, 'Defines root(x), which finds the root of x\'s team.', 'join and add act on whole teams, which the root stands for.', 'Follows parent links upward.', 'Path compression would break the path sums unless bonuses are folded in as it goes.', 'Finding a set representative.'),
      N(7, 'Keeps climbing while x is not a root.', 'Only a root is its own parent.', 'Compares parent[x] with x.', 'Recursion does the same but can be deep in other languages.', 'The find loop of union-find.'),
      N(8, 'Moves x to its parent.', 'One step closer to the root.', 'x = parent[x], changing only the local copy.', 'Nothing simpler climbs a tree.', 'Climbing a parent-pointer tree.'),
      N(10, 'Returns the root found.', 'It names x\'s team.', 'x is now a root.', 'Returning the depth as well would help a different question.', 'The end of a find.'),
      N(12, 'Defines value(x), which adds up x\'s XP.', 'get needs the sum of bonuses from x to its root.', 'Same climb as root, with a running total.', 'Storing a total per player would bring back the O(n) add.', 'Summing values along a path.'),
      N(13, 'Starts the total with x\'s own bonus.', 'x\'s own node may carry a correction from when its tree was hung.', 'total = bonus[x].', 'Starting at 0 and adding inside the loop would skip x itself.', 'Initialising a path sum.'),
      N(14, 'Keeps climbing while x is not a root.', 'Every ancestor\'s bonus applies to x.', 'Same condition as in root.', 'A recursive sum is equivalent.', 'Walking a path to the root.'),
      N(15, 'Moves x to its parent.', 'The next bonus to add belongs to the parent.', 'x = parent[x], one level up.', 'Nothing simpler climbs a tree.', 'Climbing a parent-pointer tree.'),
      N(16, 'Adds the parent\'s bonus to the total.', 'XP given to that subtree\'s team reaches x too.', 'total += bonus[x].', 'Adding before moving would count x twice.', 'Accumulating a path sum.'),
      N(18, 'Returns the player\'s XP.', 'The full path has been summed.', 'total holds the answer.', 'Nothing more is needed for a get.', 'The end of a path-sum query.'),
      N(20, 'Takes the operations one by one.', 'Each get must see exactly the joins and adds before it.', 'for...of over ops.', 'Reordering operations would change the answers.', 'Replaying a design-question script.'),
      N(21, 'Checks whether this operation is a join.', 'join merges two teams.', "op[0] is the operation's name.", 'A lookup table of handlers would hide the three cases.', 'Dispatching on an operation name.'),
      N(22, 'Finds the root of x\'s team.', 'Trees are merged at their roots.', 'a = root(op[1]); let, because it may be swapped.', 'Merging x directly would break the tree shape.', 'Union step one: find both roots.'),
      N(23, 'Finds the root of y\'s team.', 'The other tree in the merge.', 'b = root(op[2]).', 'Nothing simpler finds the other team.', 'Union step one: find both roots.'),
      N(24, 'Checks whether x and y are already teammates.', 'Merging a tree with itself would make a loop.', 'Same root means same team.', 'Skipping this check corrupts parent links.', 'Guarding a union against same-set merges.'),
      N(25, 'Skips this join.', 'Nothing changes for players already together.', 'continue moves on to the next operation.', 'An else block around the merge does the same.', 'Doing nothing for a redundant union.'),
      N(27, 'Checks whether a\'s tree is bigger than b\'s.', 'The smaller tree should go under the larger to keep paths short.', 'Compares the stored sizes at the two roots.', 'Ignoring sizes still gives right answers but paths can grow to n.', 'Union by size in union-find.'),
      N(28, 'Swaps a and b so a is the smaller tree.', 'The next lines always hang a under b.', 'Array destructuring swaps the two names.', 'A temporary variable does the same in three lines.', 'Normalising roles before a merge.'),
      N(30, 'Hangs root a under root b.', 'The two teams become one tree.', 'parent[a] = b links the roots.', 'Hanging b under a is fine too, as long as the bonus fix matches.', 'Linking two trees.'),
      N(31, 'Adds a\'s size to b\'s.', 'b now roots the merged team.', 'size[b] grows by size[a].', 'Not updating size makes later union-by-size choices wrong.', 'Keeping sizes right at roots.'),
      N(32, 'Subtracts b\'s bonus from a.', 'a\'s members now also add b\'s bonus on their path, but that XP was given before they joined, so it must cancel.', 'bonus[a] -= bonus[b].', 'Forgetting this hands old XP to newcomers.', 'Rebasing a lazy value when re-parenting.'),
      N(33, 'Checks whether this operation is an add.', 'add gives XP to the whole current team of x.', "op[0] === 'add'.", 'Testing the length of op cannot tell add from join.', 'The second case of the dispatch.'),
      N(34, 'Adds v to the bonus of x\'s root.', 'Every current member sums the root\'s bonus, so they all gain v in one step.', 'root(op[1]) finds the team; += op[2] adds the XP.', 'Visiting every member would cost the whole team.', 'Lazy group update at a representative.'),
      N(36, 'Records player x\'s XP for this get.', 'get reports one player\'s current XP.', 'value(op[1]) sums bonuses to the root.', 'Caching values would go stale after the next add.', 'Answering a point read.'),
      N(39, 'Returns the results of every get, in order.', 'All operations have been replayed.', 'out holds one number per get.', 'Returning the trees would expose internals.', 'The end of a design-question replay.'),
    ],
    complexity: { time: 'O(q log n)', space: 'O(n)', reason: 'Union by size keeps every path at most log n long, so each find and each XP sum climbs O(log n) nodes; three arrays of n + 1 slots.' },
  },
  teaching: {
    statement: 'There are n players, each starting alone in a team with 0 XP. Support three operations: join(x, y) merges the teams of x and y (nothing happens if they are already together); add(x, v) gives v XP to every player who is in x\'s team at that moment; get(x) reports player x\'s XP. Teams only ever merge. Return the results of the get calls in order. In this version XP from an add goes only to the members present at the time: someone who joins later does not receive it.',
    inputFormat: 'n: the number of players (numbered 1 to n). ops: a list of operations, each "join x y", "add x v" or "get x".',
    outputFormat: 'A list with the XP reported by each get, in order.',
    intuition: 'Giving XP to a whole team should touch one place, the team\'s root. A player\'s XP is then the sum of bonuses on their way up. The catch is merging: hanging a tree under a new root would hand its members the new root\'s past XP, so subtract that amount on the old root when linking.',
    bruteForce: 'Team labels per player: a join relabels every member of one team and an add scans all players. O(n) per join or add.',
    optimal: 'Union-find with union by size and a bonus on every node; add touches the root, get sums the path, join subtracts the new root\'s bonus from the old root. O(log n) per operation.',
    edgeCases: ['A player who joins after an add does not get that XP.', 'join of two players already in the same team changes nothing.', 'n = 1: only add and get on one player.', 'With 200,000 adds of 100 XP a total reaches 2·10^7, which fits a 32-bit int (up to 2,147,483,647), so the class returns int.'],
    mistakes: ['Using path compression without carrying the bonuses along, which breaks the path sums.', 'Forgetting to subtract the new root\'s bonus when linking, so newcomers receive old XP.', 'Merging x and y themselves instead of their roots.'],
    hints: ['Can an add touch just one node and still reach every current member?', 'If XP is a sum along the path to the root, what goes wrong when a tree gets a new root?', 'What correction on the old root cancels that?'],
    interview: 'Clarify first whether later joiners receive earlier XP: it changes the design. Then describe the bonus-on-root trick and the subtraction on link. Mention union by size for O(log n) paths and why plain path compression needs extra care here.',
  },
  examples: [
    { name: 'Later joiner misses earlier XP', raw: { n: '3', ops: 'add 1 40; join 1 3; add 3 5; get 1; get 2; get 3' }, why: 'Player 1 keeps the 40 from before the join and gets 5 more; player 3 only gets the 5 given after joining; player 2 never joined: [45, 0, 5].' },
    { name: 'Repeated join, size swap and bonus fix', raw: { n: '4', ops: 'join 1 2; join 1 2; add 1 10; join 2 3; add 3 4; join 4 3; get 1; get 3; get 4' }, why: 'The second join is skipped, the bigger tree becomes the root, and the bonus fix keeps the 10 away from player 3 and everything away from player 4: [14, 4, 0].' },
    { name: 'One player', raw: { n: '1', ops: 'add 1 7; get 1; add 1 3; get 1' }, why: 'The smallest case: a team of one collects every add: [7, 10].' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const k = randInt(rand, 1, MAX_OPS);
    const ops = Array.from({ length: k }, (): string => {
      const r = rand();
      if (r < 0.35) return `join ${S(randInt(rand, 1, n))} ${S(randInt(rand, 1, n))}`;
      if (r < 0.65) return `add ${S(randInt(rand, 1, n))} ${S(randInt(rand, 1, MAX_V))}`;
      return `get ${S(randInt(rand, 1, n))}`;
    });
    return { n: S(n), ops: ops.join('; ') };
  },
});
