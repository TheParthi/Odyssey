import type { Parsed, Viz } from '../../../types.js';
import { N, S, intList, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly values: number[];
}

const header = solveNote(
  'regroups a singly linked list by node position modulo 3 (positions 3, 6, … first, then 1, 4, …, then 2, 5, …) and returns the values in the new order',
  'values (node i holds values[i]; the listing links them in that order)',
  'Nodes live in an array and a link is the index of the next node, so every pointer is a small number you can watch.',
  'Interleaved data that must be split into round-robin lanes: three workers, three channels, three columns.',
);

/** The real nodes (0..n-1) with their current links; links to the helper heads are drawn as null. */
function listPic(values: ReadonlyArray<number>, next: unknown, head: number | null, marks: Record<string, unknown>): Viz {
  const n = values.length;
  const links = Array.isArray(next) ? (next as Array<number | null>) : values.map((_, i) => (i + 1 < n ? i + 1 : null));
  const m: Record<string, number | null> = {};
  for (const [k, x] of Object.entries(marks)) if (typeof x === 'number' && x < n) m[k] = x;
  return {
    kind: 'list',
    nodes: values.map((value, id) => {
      const to = links[id];
      return { id, value, next: typeof to === 'number' && to < n ? to : null };
    }),
    head,
    marks: m,
  };
}

/** The positions' group order: remainder 0, then 1, then 2 (positions counted from 1). */
function regroup(values: ReadonlyArray<number>): number[] {
  const out: number[] = [];
  for (const r of [0, 1, 2]) values.forEach((x, i) => (i + 1) % 3 === r && out.push(x));
  return out;
}

export const segregateNodesInto3PartsInLl = problem<In, number[]>({
  id: 'segregate-nodes-into-3-parts-in-ll',
  title: 'Segregate Nodes into 3 parts in LL',
  source: restCredit(1061, 'Segregate Nodes into 3 parts in LL', [tufPage('segregate-nodes-into-3-parts-in-ll', 'Segregate Nodes into 3 parts in LL')]),
  family: 'linked-list',
  catalogueIds: ['t1061'],
  fields: [{ name: 'values', label: 'Node values (head first)', hint: 'Whole numbers from -10000 to 10000, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 nodes, values -10000 to 10000. (The original has 3 to 100,000 nodes; ten keeps every link visible, and 1–2 nodes are allowed to show the tiny cases.)',
  parse(raw): Parsed<In> {
    const v = intList(raw['values'], 'values', { min: 1, max: 10, lo: -10000, hi: 10000 });
    if (!v.ok) return v;
    return { ok: true, input: { values: v.input } };
  },
  oracle({ values }) {
    return regroup(values);
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    const n = input.values.length;
    const next = v['next'];
    const head = Array.isArray(next) && typeof next[n] === 'number' && v['out'] !== undefined ? (next[n] as number) : 0;
    return listPic(input.values, next, head, { p: v['p'], q: v['q'], after: v['after'] });
  },
  brute: {
    name: 'Copy the values into three buckets',
    idea: 'Walk the list once with a position counter and drop each value into bucket 0, 1 or 2 by position % 3. Then read bucket 0, bucket 1 and bucket 2 one after another. Simple and linear, but it copies every value into new storage instead of re-linking the nodes.',
    watch: ['next', 'buckets', 'pos', 'p', 'out'],
    pic(v, input) {
      return listPic(input.values, v['next'], 0, { p: v['p'] });
    },
    listing: `function solve({ values }) {
  const next = values.map((_, i) => (i + 1 < values.length ? i + 1 : null));
  const buckets = [[], [], []];
  let pos = 1;
  for (let p = 0; p !== null; p = next[p]) {
    buckets[pos % 3].push(values[p]);
    pos++;
  }
  const out = [...buckets[0], ...buckets[1], ...buckets[2]];
  return out;
}`,
    notes: [
      header,
      N(2, 'Builds the list: next[i] is the node after node i, and the last node points to null.', 'This is the singly linked list the problem hands over; the walk below follows only next.', 'Each index points to the one after it; the last index gets null.', 'Objects with a .next reference are the usual form; indices make each pointer printable.', 'Setting up a linked list stored in an array (a cursor list).'),
      N(3, 'Makes three empty buckets, one per remainder 0, 1 and 2.', 'Each node belongs to exactly one group, picked by its position modulo 3.', 'An array of three empty arrays; bucket r collects positions with remainder r.', 'Three separate variables would need an if chain to pick the right one.', 'Grouping items by a small key known in advance.'),
      N(4, 'Starts the position counter at 1 for the head.', 'Positions are counted from 1, so the head is position 1 and lands in bucket 1.', 'A plain counter that grows by one per node.', 'Counting from 0 would shift every node into the wrong group.', 'Numbering nodes while walking a list.'),
      N(5, 'Walks the list from the head until the link runs out.', 'Every node must be visited once to be placed in its group.', 'p starts at 0, follows next[p] and stops at null.', 'Looping over the values array directly works here but ignores the links.', 'Traversing a singly linked list.'),
      N(6, 'Drops this node\'s value into the bucket for its remainder.', 'pos % 3 says which of the three groups the node belongs to.', 'push appends to buckets[pos % 3], so each bucket keeps the original order.', 'Inserting at the front would reverse each group, which the task forbids.', 'Stable grouping: order inside a group is kept.'),
      N(7, 'Moves the position counter on to the next node.', 'The next node has the next position number.', 'pos grows by one.', 'Deriving the position from p only works because nodes are stored in order.', 'Keeping a counter in step with a traversal.'),
      N(9, 'Joins the buckets: remainder 0 first, then 1, then 2.', 'That is the order the problem asks for.', 'Spread syntax copies each bucket into one new array in turn.', 'concat does the same; a loop over the three buckets also works.', 'Concatenating groups after a bucket pass.'),
      N(10, 'Returns the values in their new order.', 'This is the regrouped list read from head to tail.', 'out is already in the final order.', 'Returning the buckets separately would leave the joining to the caller.', 'The end of a two-pass bucket method.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One walk over the n nodes plus one join; the buckets hold a copy of every value.' },
  },
  optimal: {
    name: 'Three tails, re-link in one pass',
    idea: 'Keep three helper heads with a tail pointer each. Walking the list, unhook each node and hang it after the tail of its group (position % 3). At the end chain group 0 to group 1 to group 2 and cut the last link. Only links change: no values are copied.',
    watch: ['next', 'tails', 'pos', 'p', 'after', 'g', 'out', 'q'],
    listing: `function solve({ values }) {
  const n = values.length;
  const next = values.map((_, i) => (i + 1 < n ? i + 1 : null));
  next.push(null, null, null);
  const tails = [n, n + 1, n + 2];
  let pos = 1;
  let p = 0;
  while (p !== null) {
    const after = next[p];
    const g = pos % 3;
    next[tails[g]] = p;
    tails[g] = p;
    p = after;
    pos++;
  }
  next[tails[2]] = null;
  next[tails[1]] = next[n + 2];
  next[tails[0]] = next[n + 1];
  const out = [];
  for (let q = next[n]; q !== null; q = next[q]) {
    out.push(values[q]);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Remembers how many nodes there are, n.', 'The three helper heads get the indices n, n + 1 and n + 2, just past the real nodes.', 'values.length read once.', 'Counting the nodes by walking the list would cost an extra pass.', 'Reserving slots after the data for helper nodes.'),
      N(3, 'Builds the list: next[i] is the node after node i, and the last node points to null.', 'This is the singly linked list the problem hands over; only next is changed from here on.', 'Each index points to the one after it; the last index gets null.', 'Objects with a .next reference are the usual form; indices make each pointer printable.', 'Setting up a linked list stored in an array (a cursor list).'),
      N(4, 'Adds three helper heads (dummy nodes) with empty links.', 'A dummy head means hanging the first node of a group needs no special case.', 'push adds slots n, n + 1 and n + 2, each pointing to null.', 'Tracking a real head per group needs an "is it empty?" check on every append.', 'Building several lists at once with dummy heads.'),
      N(5, 'Points each group\'s tail at its dummy head.', 'All three groups start empty, so the tail is the dummy itself.', 'tails[r] is the last node of group r; it starts as n + r.', 'Separate tail variables would need an if chain to pick one.', 'Starting an append-only list.'),
      N(6, 'Starts the position counter at 1 for the head.', 'Positions are counted from 1, so the head goes to group 1.', 'A plain counter, one step per node.', 'Counting from 0 would put every node in the wrong group.', 'Numbering nodes while walking a list.'),
      N(7, 'Puts p on the head, node 0.', 'p is the node being moved on each pass.', 'The real head is index 0.', 'A for loop would hide the save-the-next-link step.', 'Starting a re-linking walk.'),
      N(8, 'Keeps going while there is a node left to move.', 'Every node must be hung onto one of the groups.', 'Stops when p becomes null after the last node.', 'Counting n passes works too but ignores the links.', 'Traversing a list while changing its links.'),
      N(9, 'Saves the link to the following node in after.', 'Hanging p onto a group can overwrite where its link leads, so the way on must be saved first.', 'after = next[p] before anything is changed.', 'Reading next[p] after re-linking could follow a group link instead.', 'Saving a link before rewiring a node.'),
      N(10, 'Works out the node\'s group, g = pos % 3.', 'Positions 3, 6, … give 0, positions 1, 4, … give 1, positions 2, 5, … give 2.', 'The remainder of the position divided by 3.', 'Cycling a counter 1, 2, 0 avoids the division; the result is the same.', 'Choosing a lane in a round-robin split.'),
      N(11, 'Hangs node p after the current tail of group g.', 'Appending at the tail keeps each group in its original order.', 'The tail node\'s link is set to p.', 'Inserting after the dummy head would reverse the group.', 'Appending to a singly linked list by its tail.'),
      N(12, 'Makes p the new tail of group g.', 'The next node of this group must go after p.', 'tails[g] now holds p.', 'Walking to the end of the group each time would cost O(n) per node.', 'Keeping a tail pointer for O(1) appends.'),
      N(13, 'Steps p to the saved next node.', 'The walk continues along the original order.', 'p takes the index saved in after.', 'next[p] may already point elsewhere, which is why after was saved.', 'Advancing a walk while re-linking.'),
      N(14, 'Moves the position counter on.', 'The next node has the next position number.', 'pos grows by one.', 'Nothing simpler keeps the position in step.', 'Keeping a counter in step with a traversal.'),
      N(16, 'Cuts the list after the last node of group 2.', 'That node may still point at an old neighbour; the new list must end here.', 'The link of tails[2] is set to null.', 'Leaving it could make the list loop back into itself.', 'Terminating a list built by re-linking.'),
      N(17, 'Chains the end of group 1 to the first node of group 2.', 'Group 2 comes right after group 1.', 'The link of tails[1] gets next[n + 2], group 2\'s first node (null if empty).', 'Doing this before cutting group 2 would be fine too; the first two chain steps are independent.', 'Joining lists through their dummy heads.'),
      N(18, 'Chains the end of group 0 to the first node of group 1.', 'Group 1 comes right after group 0; if group 1 is empty, its dummy already leads to group 2.', 'The link of tails[0] gets next[n + 1].', 'This must come after the line above, so an empty group 1 passes group 2 through.', 'Joining lists through their dummy heads.'),
      N(19, 'Starts an empty list to read the answer into.', 'The answer is shown as the values from the new head to the end.', 'A new empty array, filled by the walk below.', 'Returning the head index would be the linked-list answer; values are easier to check.', 'Reading a list back into an array.'),
      N(20, 'Walks the new list from the first node after group 0\'s dummy.', 'next[n] is the real head of the regrouped list.', 'q follows next from there until null.', 'Starting at node 0 would start in the middle of the new order.', 'Traversing a list from a dummy head.'),
      N(21, 'Adds this node\'s value to the answer.', 'Every node is read once, in the new order.', 'push appends values[q].', 'Building a string would make comparing harder.', 'Collecting values during a traversal.'),
      N(23, 'Returns the values in their new order.', 'The list now runs group 0, group 1, group 2.', 'out was filled by the walk above.', 'Returning next[n] alone would be the head of the re-linked list.', 'The end of a one-pass re-linking method.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each node is unhooked and re-hung once; only three dummy heads and three tails are added (the answer array is just for display).' },
  },
  teaching: {
    statement: 'A singly linked list is given. Number its nodes 1, 2, 3, … from the head. Rearrange the list so that the nodes whose number is a multiple of 3 come first, then the nodes whose number leaves remainder 1 when divided by 3, then those leaving remainder 2. Inside each group keep the original order. Return the new list.',
    inputFormat: 'values: the node values from head to tail, as whole numbers separated by commas.',
    outputFormat: 'The values of the rearranged list from head to tail, in brackets.',
    intuition: 'This is three lists woven together. Keep a tail for each of the three groups, hang every node after the tail of its group as you meet it, then join the three groups end to end.',
    bruteForce: 'Copy the values into three arrays by position % 3 and read them back group by group: O(n) time, O(n) extra memory.',
    optimal: 'Re-link the nodes into three dummy-headed lists in one pass, then chain them: O(n) time, O(1) extra memory.',
    edgeCases: ['A single node (position 1) stays as it is: group 0 and group 2 are empty.', 'Two nodes: group 0 is empty, so the list starts with the head (group 1).', 'Negative values change nothing: grouping uses positions, never values.', 'With up to 100,000 nodes, an approach that rescans the list per group is still linear, but moving nodes one at a time with searches would be too slow.'],
    mistakes: ['Grouping by value % 3 instead of position % 3.', 'Counting positions from 0, which shifts every group.', 'Forgetting to set the last node\'s link to null, leaving a cycle.', 'Losing the rest of the list by changing next[p] before saving it.'],
    hints: ['Which group does position 1 go to, and which does position 3?', 'If each group had its own dummy head and tail, how would you add a node in O(1)?'],
    interview: 'Clarify that positions start at 1 and that order inside a group must be kept. Mention the copy-into-buckets version first, then re-link with three dummy heads for O(1) extra memory; point out the save-next-before-rewiring step and the null at the end.',
  },
  examples: [
    { name: 'Seven nodes, all three groups', raw: { values: '4, -2, 9, 0, 7, 5, 11' }, why: 'Positions 3 and 6 (9, 5) come first, then 1, 4, 7 (4, 0, 11), then 2 and 5 (-2, 7).' },
    { name: 'Exactly three nodes', raw: { values: '10, 20, 30' }, why: 'The smallest list the original allows: the last node moves to the front.' },
    { name: 'Single node', raw: { values: '-5' }, why: 'Only group 1 has a node; the empty groups must not break the chaining.' },
    { name: 'Two nodes', raw: { values: '8, 3' }, why: 'Group 0 is empty, so the head stays first.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 20 : 10000;
    return { values: Array.from({ length: n }, () => randInt(rand, -hi, hi)).join(', ') };
  },
});
