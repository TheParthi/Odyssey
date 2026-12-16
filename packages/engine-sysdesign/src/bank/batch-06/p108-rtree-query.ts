import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface Box { readonly minX: number; readonly minY: number; readonly maxX: number; readonly maxY: number }

export interface RNode {
  readonly name: string;
  readonly mbr: Box;
  readonly children?: ReadonlyArray<RNode>;
  readonly entries?: ReadonlyArray<{ readonly id: string; readonly box: Box }>;
}

export interface RQueryInput {
  readonly root: RNode;
  readonly query: Box;
}

export interface RQueryOutput {
  readonly matches: ReadonlyArray<string>;
  readonly visited: ReadonlyArray<string>;
}

function valid(b: Box): boolean {
  return b.minX <= b.maxX && b.minY <= b.maxY;
}

export function solve(input: RQueryInput, rec: Recorder): RQueryOutput {
  if (!valid(input.query)) throw new Error('A box needs min ≤ max on both axes');
  const q = input.query;
  const hits = (b: Box): boolean => b.minX <= q.maxX && q.minX <= b.maxX && b.minY <= q.maxY && q.minY <= b.maxY;
  const matches: string[] = [];
  const visited: string[] = [];
  const visit = (n: RNode): void => {
    visited.push(n.name);
    for (const e of n.entries ?? []) if (hits(e.box)) matches.push(e.id);
    rec.step(`Visit ${n.name}: matches so far [${matches.join(', ')}]`, { visited: [...visited], matches: [...matches] });
    for (const c of n.children ?? []) {
      if (!valid(c.mbr)) throw new Error(`Node ${c.name} has an invalid box`);
      if (hits(c.mbr)) visit(c);
      else rec.step(`Skip ${c.name}: its bounding box misses the query`, { skipped: c.name });
    }
  };
  visit(input.root);
  return { matches: [...matches].sort(), visited };
}

const box = (minX: number, minY: number, maxX: number, maxY: number): Box => ({ minX, minY, maxX, maxY });
const tree: RNode = {
  name: 'root',
  mbr: box(0, 0, 10, 5),
  children: [
    { name: 'N1', mbr: box(0, 0, 5, 5), entries: [{ id: 'a', box: box(1, 1, 2, 2) }, { id: 'b', box: box(3, 3, 5, 5) }] },
    { name: 'N2', mbr: box(6, 0, 10, 4), entries: [{ id: 'c', box: box(6, 0, 7, 1) }, { id: 'd', box: box(9, 3, 10, 4) }] },
  ],
};

export const p108: BankProblem<RQueryInput, RQueryOutput> = {
  id: 'sd-108',
  source: { number: 108, title: 'Query R-Tree Bounding Boxes', section: 'Distributed Data Structures', topics: ['R-Tree', 'Spatial Indexing', 'Geometry', 'Arrays'], difficulty: 'Medium', access: 'free' },
  credit: credit(108, 'Query R-Tree Bounding Boxes', 'Distributed Data Structures'),
  statement:
    'An R-tree node has a minimum bounding rectangle (MBR) and either child nodes or entries (id + box). Find every entry whose box intersects the query rectangle (closed: touching edges count), descending only into children whose MBR intersects the query. ' +
    'Return matching ids (sorted) and the nodes visited, in visit order (depth-first, children in order).',
  scenario: 'A delivery app asks which service zones overlap the rectangle on the courier’s screen. Checking every zone is too slow; the R-tree skips whole groups whose bounding box is off-screen.',
  requirements: ['Closed-interval intersection.', 'Prune children whose MBR misses.', 'Validate boxes.'],
  constraints: ['The tree is given; building and balancing are not part of this problem.'],
  input: '{ root: { name, mbr, children? | entries? }, query }',
  output: '{ matches[], visited[] }',
  concepts: ['minimum bounding rectangles', 'pruning', 'overlap cost', 'rectangle intersection'],
  prerequisites: ['Problem 107', 'Interval overlap'],
  intuition: 'If a group’s bounding box misses the query, nothing inside it can hit. Overlapping boxes force extra visits that find nothing.',
  algorithm: ['Visit the root.', 'Test entries; collect hits.', 'Recurse into children whose MBR intersects.'],
  pseudocode: ['visit(n): for e in n.entries: if hits(e.box): out += e', '  for c in n.children: if hits(c.mbr): visit(c)'],
  solve,
  code: [
    { src: 'const hits = (b: Box): boolean => b.minX <= q.maxX && q.minX <= b.maxX && b.minY <= q.maxY && q.minY <= b.maxY;', what: 'Rectangle intersection.', why: 'Two boxes overlap exactly when they overlap on both axes.', how: 'Closed intervals, so touching counts.' },
    { src: 'for (const e of n.entries ?? []) if (hits(e.box)) matches.push(e.id);', what: 'Tests entries in a leaf.', why: 'Only entries are answers; nodes are just groupings.', how: 'Every entry of a visited leaf.' },
    { src: 'if (hits(c.mbr)) visit(c);', what: 'Descends only where needed.', why: 'Pruning is the whole point of the index.', how: 'One MBR test can skip many entries.', alternative: 'R*-trees reorganise nodes to reduce MBR overlap and so wasted visits.' },
    { src: 'return { matches: [...matches].sort(), visited };', what: 'Answers and cost.', why: 'Visited nodes approximate disk pages read.', how: 'Sorted ids.' },
  ],
  sample: { root: tree, query: box(0, 0, 2, 2) },
  cases: [
    { name: 'pruned search', kind: 'example', input: { root: tree, query: box(0, 0, 2, 2) }, expected: { matches: ['a'], visited: ['root', 'N1'] }, why: 'N2 lies entirely to the right.' },
    { name: 'touching counts', kind: 'edge', input: { root: tree, query: box(5, 5, 5, 5) }, expected: { matches: ['b'], visited: ['root', 'N1'] }, why: 'A point on b’s corner intersects.' },
    { name: 'a visit that finds nothing', kind: 'failure', input: { root: tree, query: box(4, 4, 6, 6) }, expected: { matches: ['b'], visited: ['root', 'N1', 'N2'] }, why: 'The query touches N2’s corner, so N2 is read but none of its entries match — wasted I/O.' },
  ],
  invalid: [{ name: 'inverted query box', input: { root: tree, query: box(3, 3, 1, 1) }, error: 'min ≤ max', why: 'Not a rectangle.' }],
  failureScenarios: ['Heavily overlapping MBRs force visits to many nodes for one query (the failure case, at scale).', 'Long thin objects inflate MBRs.'],
  alternatives: [
    { name: 'Quadtree / geohash grid', tradeoff: 'Simpler; points only, uneven with large objects.' },
    { name: 'Linear scan', tradeoff: 'No index to maintain; O(n) per query.' },
  ],
  complexity: { time: 'O(visited nodes + entries in them)', space: 'O(depth)', note: 'Worst case touches every node.' },
  mistakes: ['Open-interval tests that miss touching boxes.', 'Testing only one axis.', 'Descending into every child.'],
  hints: ['When do two rectangles overlap?', 'Which children can contain an answer?', 'What does a corner touch cost?'],
  practice: ['Add a third child N3 and a query that visits all nodes but matches nothing.', 'Count visits for a query covering everything.'],
  assessment: [
    { competency: 'predictive', prompt: 'Boxes [0,0,1,1] and [1,1,2,2]. Intersect (closed)?', options: ['yes', 'no'], answer: 0, why: 'They share the point (1, 1).' },
    { competency: 'conceptual', prompt: 'Why does MBR overlap between siblings hurt query speed?', answer: 'A query in the overlap must descend into every overlapping child, even if only one holds results.', why: 'Wasted visits.' },
  ],
};
