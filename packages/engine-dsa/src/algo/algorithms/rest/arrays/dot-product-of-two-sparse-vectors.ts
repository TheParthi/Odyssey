import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums1: number[];
  readonly nums2: number[];
}

const header = solveNote(
  'builds one SparseVector per input list and returns the dot product of the first with the second',
  'nums1 and nums2',
  'solve stands in for the caller of the class: it builds both objects and calls dotProduct once.',
  'Design questions where a class must store data compactly and answer a query on it.',
);

/** Both vectors as two rows; the columns being multiplied or compared are marked. */
function vecViz(input: In, cols: ReadonlyArray<number>, label: string): Viz {
  const rows = [input.nums1, input.nums2];
  const cells = rows.map((r) => r.map(S));
  const tones = rows.map((r) => r.map((x) => (x === 0 ? ('muted' as const) : ('on' as const))));
  const deps: Array<[number, number]> = cols.filter((c) => c >= 0 && c < input.nums1.length).flatMap((c): Array<[number, number]> => [[0, c], [1, c]]);
  return gridViz(cells, { tones, rowLabels: ['nums1', 'nums2'], deps, depsLabel: label });
}

/** The vector index a pointer into a list of [index, value] pairs is looking at. */
function pairIndex(list: unknown, k: unknown): number | null {
  if (!Array.isArray(list) || typeof k !== 'number') return null;
  const pair: unknown = list[k];
  return Array.isArray(pair) && typeof pair[0] === 'number' ? pair[0] : null;
}

export const dotProductOfTwoSparseVectors = problem<In, number>({
  id: 'dot-product-of-two-sparse-vectors',
  title: 'Dot Product of Two Sparse Vectors',
  source: restCredit(320, 'Dot Product of Two Sparse Vectors', [
    page('TakeUForward practice page: "Dot Product of Two Sparse Vectors"', 'https://takeuforward.org/practice/dsa/dot-product-of-two-sparse-vectors'),
    doocs(1570, 'Dot Product of Two Sparse Vectors'),
    leetcode('dot-product-of-two-sparse-vectors', 1570, 'Dot Product of Two Sparse Vectors'),
  ]),
  family: 'two-pointer',
  catalogueIds: ['t0320'],
  fields: [
    { name: 'nums1', label: 'Vector 1', hint: 'Whole numbers from 0 to 100, separated by commas. 1 to 10 of them; mostly 0s makes it sparse.' },
    { name: 'nums2', label: 'Vector 2', hint: 'The same number of entries as vector 1, each 0 to 100.' },
  ],
  limits: '1–10 entries per vector, each 0 to 100; both vectors the same length. (The original allows 100,000 entries; ten keeps every entry visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums1'], 'nums1', { min: 1, max: 10, lo: 0, hi: 100 });
    if (!a.ok) return a;
    const b = intList(raw['nums2'], 'nums2', { min: 1, max: 10, lo: 0, hi: 100 });
    if (!b.ok) return b;
    if (b.input.length !== a.input.length) return err('nums2', `Vector 2 has ${S(b.input.length)} entries but vector 1 has ${S(a.input.length)}; they must be the same length.`);
    return { ok: true, input: { nums1: a.input, nums2: b.input } };
  },
  oracle({ nums1, nums2 }) {
    return nums1.reduce((total, x, i) => total + x * (nums2[i] ?? 0), 0);
  },
  format: (o) => S(o),
  pic(v, input) {
    return vecViz(input, typeof v['i'] === 'number' ? [v['i']] : [], 'the index being read or multiplied');
  },
  brute: {
    name: 'Store every entry, multiply index by index',
    idea: 'Keep the whole list inside the object, zeros included, and add up nums1[i] × nums2[i] over every index. Correct and simple, but it spends time and memory on zeros that can never add anything.',
    watch: ['i', 'sum', 'this.nums'],
    listing: `function solve({ nums1, nums2 }) {
  const a = new SparseVector(nums1);
  const b = new SparseVector(nums2);
  return a.dotProduct(b);
}
class SparseVector {
  constructor(nums) {
    this.nums = nums;
  }
  dotProduct(vec) {
    let sum = 0;
    for (let i = 0; i < this.nums.length; i++) {
      sum += this.nums[i] * vec.nums[i];
    }
    return sum;
  }
}`,
    notes: [
      header,
      N(2, 'Builds the object for the first vector.', 'The problem hands each list to the class constructor.', 'new SparseVector(nums1) runs the constructor below.', 'Working on the raw lists would skip the design part of the task.', 'Driving a design class from its input.'),
      N(3, 'Builds the object for the second vector.', 'dotProduct takes another SparseVector, not a plain list.', 'new SparseVector(nums2) runs the same constructor.', 'Passing nums2 directly would not match the interface.', 'Driving a design class from its input.'),
      N(4, 'Returns the dot product of the two vectors.', 'This is the single query the problem asks for.', 'Calls dotProduct on a with b as the argument.', 'b.dotProduct(a) gives the same number.', 'Answering the query.'),
      N(6, 'Declares the SparseVector class.', 'The problem asks for an object that stores a vector and answers dot products.', 'A constructor plus one method, dotProduct.', 'A closure would work, but a class matches the stated interface.', 'Design problems with stored data and a query.'),
      N(7, 'Starts the constructor with the full list.', 'Each object must keep its vector for later queries.', 'Runs once per new SparseVector.', 'Compressing here is the better idea; this version stores everything.', 'Setting up an object\'s state.'),
      N(8, 'Stores the whole list, zeros and all.', 'dotProduct needs to read every entry by index.', 'Keeps a reference to the list as this.nums.', 'Copying it would protect against outside changes at O(n) cost.', 'Keeping input data inside an object.'),
      N(10, 'Starts the dot product with another vector, vec.', 'The answer is the sum of products of matching entries.', 'vec is the other SparseVector.', 'Taking a plain list would break the interface.', 'A query method that reads two objects.'),
      N(11, 'Starts the running total at 0.', 'Products are added one index at a time.', 'An empty sum is 0.', 'reduce would also work but hides the steps.', 'Accumulating a sum.'),
      N(12, 'Walks i over every index of the vectors.', 'Both vectors have the same length, and every index might contribute.', 'i runs from 0 to n - 1.', 'Skipping zeros needs the indices of non-zeros, which this version does not keep.', 'Index-by-index pairing of two arrays.'),
      N(13, 'Adds the product of the two entries at i.', 'That is the definition of the dot product.', 'Multiplies this.nums[i] by vec.nums[i]; a zero on either side adds 0.', 'Checking for zero first saves the multiply but not the loop.', 'Summing pairwise products.'),
      N(15, 'Returns the total.', 'Every index has been added.', 'sum is the dot product.', 'Nothing else is needed.', 'The end of an accumulation.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every one of the n indices is visited, zeros included, and each object stores its full list of n entries.' },
  },
  better: {
    name: 'Store non-zeros in a hash map',
    idea: 'Store only the non-zero entries, as a map from index to value. For a dot product, walk the smaller map and look each index up in the other one; zeros cost nothing at all.',
    watch: ['i', 'x', 'sum', 'this.map', 'small', 'large'],
    listing: `function solve({ nums1, nums2 }) {
  const a = new SparseVector(nums1);
  const b = new SparseVector(nums2);
  return a.dotProduct(b);
}
class SparseVector {
  constructor(nums) {
    this.map = new Map();
    for (let i = 0; i < nums.length; i++) {
      if (nums[i] !== 0) {
        this.map.set(i, nums[i]);
      }
    }
  }
  dotProduct(vec) {
    let small = this.map;
    let large = vec.map;
    if (small.size > large.size) {
      [small, large] = [large, small];
    }
    let sum = 0;
    for (const [i, x] of small) {
      if (large.has(i)) {
        sum += x * large.get(i);
      }
    }
    return sum;
  }
}`,
    notes: [
      header,
      N(2, 'Builds the object for the first vector.', 'The problem hands each list to the class constructor.', 'new SparseVector(nums1) runs the constructor below.', 'Working on the raw lists would skip the design part of the task.', 'Driving a design class from its input.'),
      N(3, 'Builds the object for the second vector.', 'dotProduct takes another SparseVector, not a plain list.', 'new SparseVector(nums2) runs the same constructor.', 'Passing nums2 directly would not match the interface.', 'Driving a design class from its input.'),
      N(4, 'Returns the dot product of the two vectors.', 'This is the single query the problem asks for.', 'Calls dotProduct on a with b as the argument.', 'b.dotProduct(a) gives the same number.', 'Answering the query.'),
      N(6, 'Declares the SparseVector class.', 'The object stores a compressed vector and answers dot products.', 'A constructor plus one method, dotProduct.', 'A closure would work, but a class matches the stated interface.', 'Design problems with stored data and a query.'),
      N(7, 'Starts the constructor with the full list.', 'The list is compressed once, here, so every later query is cheap.', 'Runs once per new SparseVector.', 'Keeping the full list wastes memory on zeros.', 'Preprocessing at construction time.'),
      N(8, 'Creates an empty map from index to value.', 'Only non-zero entries will be stored.', 'A Map keeps keys as numbers and is fast to look up.', 'A plain object would turn the indices into strings.', 'Storing a sparse vector by its non-zeros.'),
      N(9, 'Walks i over every index of the input list.', 'Each entry has to be looked at once to find the non-zeros.', 'i runs from 0 to n - 1.', 'There is no way to find the non-zeros without reading every entry once.', 'A one-time compression pass.'),
      N(10, 'Checks whether the entry is non-zero.', 'Zeros never change a dot product, so they are not stored.', 'Compares nums[i] with 0.', 'Storing zeros would undo the point of the map.', 'Filtering while compressing.'),
      N(11, 'Records index i with its value.', 'A later query can find this entry by its index in O(1).', 'Map.set(i, value).', 'A list of [index, value] pairs is the alternative (the optimal approach).', 'Building an index → value lookup.'),
      N(15, 'Starts the dot product with another vector, vec.', 'Only indices non-zero in both vectors contribute.', 'vec is the other SparseVector, with its own map.', 'Walking all n indices would ignore the compression.', 'A query method that reads two objects.'),
      N(16, 'Takes this vector\'s map as the one to walk.', 'Walking the smaller map means fewer lookups.', 'small starts as this.map.', 'Always walking this.map is correct, just possibly slower.', 'Choosing the cheaper side of a join.'),
      N(17, 'Takes the other vector\'s map as the one to look up in.', 'Lookups cost O(1) on average whatever the map\'s size.', 'large starts as vec.map.', 'Same reasoning as small.', 'Choosing the cheaper side of a join.'),
      N(18, 'Checks whether this map is the bigger one.', 'If it is, the roles should be swapped.', 'Compares the two sizes.', 'Skipping the swap still gives the right answer.', 'Ordering two inputs by size.'),
      N(19, 'Swaps small and large.', 'Now the loop below runs over the fewer non-zeros.', 'Destructuring assignment swaps the two names in one line.', 'A temporary variable does the same in three lines.', 'Swapping two references.'),
      N(21, 'Starts the running total at 0.', 'Products are added for indices non-zero on both sides.', 'An empty sum is 0.', 'reduce would hide the lookups.', 'Accumulating a sum.'),
      N(22, 'Takes each stored index i and value x of the smaller map.', 'Every possible contribution has an index in the smaller map.', 'for...of over a Map gives [key, value] pairs.', 'Iterating the larger map works too, with more lookups.', 'Iterating a sparse structure.'),
      N(23, 'Checks whether the other vector is non-zero at i.', 'If it is zero there, the product is 0 and is skipped.', 'Map.has(i) is an O(1) average lookup.', 'get(i) ?? 0 without the check works too.', 'Hash join: probing one table with keys of the other.'),
      N(24, 'Adds the product of the two non-zero entries.', 'This index contributes x × the other value.', 'large.get(i) gives the other vector\'s value.', 'Nothing simpler computes the product.', 'Summing matched products.'),
      N(27, 'Returns the total.', 'All shared non-zero indices have been added.', 'sum is the dot product.', 'Nothing else is needed.', 'The end of an accumulation.'),
    ],
    complexity: { time: 'O(n) to build, O(min(L1, L2)) per product', space: 'O(L)', reason: 'Building reads all n entries once; a product walks the smaller map with O(1) average lookups. Each object stores only its L non-zero entries.' },
  },
  optimal: {
    name: 'Store non-zeros as sorted pairs, merge with two pointers',
    idea: 'Store only the non-zero entries as a list of [index, value] pairs, already in index order. For a dot product, walk both lists with two pointers, like merging sorted lists: when the indices match, multiply; otherwise advance the pointer with the smaller index.',
    watch: ['i', 'j', 'sum', 'this.pairs', 'p', 'q'],
    pic(v, input) {
      const pi = pairIndex(v['p'], v['i']);
      const qj = pairIndex(v['q'], v['j']);
      if (Array.isArray(v['p'])) return vecViz(input, [pi, qj].filter((x): x is number => x !== null), 'indices under the two pointers');
      return vecViz(input, typeof v['i'] === 'number' ? [v['i']] : [], 'the index being read');
    },
    listing: `function solve({ nums1, nums2 }) {
  const a = new SparseVector(nums1);
  const b = new SparseVector(nums2);
  return a.dotProduct(b);
}
class SparseVector {
  constructor(nums) {
    this.pairs = [];
    for (let i = 0; i < nums.length; i++) {
      if (nums[i] !== 0) {
        this.pairs.push([i, nums[i]]);
      }
    }
  }
  dotProduct(vec) {
    const p = this.pairs;
    const q = vec.pairs;
    let i = 0;
    let j = 0;
    let sum = 0;
    while (i < p.length && j < q.length) {
      if (p[i][0] === q[j][0]) {
        sum += p[i][1] * q[j][1];
        i++;
        j++;
      } else if (p[i][0] < q[j][0]) {
        i++;
      } else {
        j++;
      }
    }
    return sum;
  }
}`,
    notes: [
      header,
      N(2, 'Builds the object for the first vector.', 'The problem hands each list to the class constructor.', 'new SparseVector(nums1) runs the constructor below.', 'Working on the raw lists would skip the design part of the task.', 'Driving a design class from its input.'),
      N(3, 'Builds the object for the second vector.', 'dotProduct takes another SparseVector, not a plain list.', 'new SparseVector(nums2) runs the same constructor.', 'Passing nums2 directly would not match the interface.', 'Driving a design class from its input.'),
      N(4, 'Returns the dot product of the two vectors.', 'This is the single query the problem asks for.', 'Calls dotProduct on a with b as the argument.', 'b.dotProduct(a) gives the same number.', 'Answering the query.'),
      N(6, 'Declares the SparseVector class.', 'The object stores a compressed vector and answers dot products.', 'A constructor plus one method, dotProduct.', 'A closure would work, but a class matches the stated interface.', 'Design problems with stored data and a query.'),
      N(7, 'Starts the constructor with the full list.', 'The list is compressed once, here, so every later query is cheap.', 'Runs once per new SparseVector.', 'Keeping the full list wastes memory on zeros.', 'Preprocessing at construction time.'),
      N(8, 'Creates an empty list of [index, value] pairs.', 'Only non-zero entries will be stored, in index order.', 'A plain array; pairs are pushed as they are found.', 'A Map (the better approach) gives O(1) lookups but no order and more overhead per entry.', 'Storing a sparse vector as coordinate pairs.'),
      N(9, 'Walks i over every index of the input list.', 'Each entry has to be looked at once to find the non-zeros.', 'i runs upward, so pairs come out sorted by index for free.', 'There is no way to find the non-zeros without reading every entry once.', 'A one-time compression pass.'),
      N(10, 'Checks whether the entry is non-zero.', 'Zeros never change a dot product, so they are not stored.', 'Compares nums[i] with 0.', 'Storing zeros would undo the compression.', 'Filtering while compressing.'),
      N(11, 'Appends the pair [i, value].', 'The pointer walk later needs both the index and the value.', 'push keeps the pairs in increasing index order.', 'Two parallel arrays (indices, values) work the same way.', 'Building a sorted sparse representation.'),
      N(15, 'Starts the dot product with another vector, vec.', 'Only indices present in both pair lists contribute.', 'vec is the other SparseVector, with its own pairs.', 'Walking all n indices would ignore the compression.', 'A query method that reads two objects.'),
      N(16, 'Names this vector\'s pairs p.', 'A short name keeps the merge readable.', 'p refers to the same list; nothing is copied.', 'Writing this.pairs everywhere is the same, just longer.', 'Local aliases in a tight loop.'),
      N(17, 'Names the other vector\'s pairs q.', 'The two lists are merged side by side.', 'q refers to vec.pairs.', 'Same reasoning as p.', 'Local aliases in a tight loop.'),
      N(18, 'Puts pointer i at the start of p.', 'i moves through p from smallest index to largest.', 'The pointer starts at 0.', 'Starting from the ends would merge downward; same result.', 'Opening a two-list merge.'),
      N(19, 'Puts pointer j at the start of q.', 'j moves through q in step with i.', 'The pointer starts at 0.', 'Same reasoning as i.', 'Opening a two-list merge.'),
      N(20, 'Starts the running total at 0.', 'Products are added for indices found in both lists.', 'An empty sum is 0.', 'reduce would hide the pointer moves.', 'Accumulating a sum.'),
      N(21, 'Continues while both lists have pairs left.', 'Once either list is used up, no more indices can match.', 'Each pass moves at least one pointer forward.', 'Looping to the end of both lists would read past one of them.', 'The loop of a sorted merge.'),
      N(22, 'Checks whether both pointers are on the same vector index.', 'Only a shared index gives a non-zero product.', 'Compares the index halves of the two pairs.', 'Comparing values instead of indices would be wrong.', 'Matching keys in a merge.'),
      N(23, 'Adds the product of the two values.', 'This index is non-zero in both vectors.', 'Multiplies the value halves of the pairs.', 'Nothing simpler computes the product.', 'Summing matched products.'),
      N(24, 'Moves i past the matched pair.', 'That index is done for this vector.', 'i grows by exactly one.', 'Moving only one pointer would compare the same index again.', 'Advancing after a match.'),
      N(25, 'Moves j past the matched pair.', 'That index is done for the other vector too.', 'j grows by exactly one.', 'Same reasoning as i.', 'Advancing after a match.'),
      N(26, 'Checks whether p\'s index is the smaller one.', 'The smaller index cannot appear later in the other list, which only grows.', 'Compares the two indices.', 'Binary searching q for p\'s index helps when one list is far longer.', 'Deciding which side of a merge to advance.'),
      N(27, 'Moves i forward.', 'p\'s index is zero in the other vector, so it adds nothing.', 'i grows by exactly one.', 'Moving j instead could skip a real match.', 'Advancing the smaller side of a merge.'),
      N(29, 'Moves j forward.', 'q\'s index is smaller, so it is zero in this vector and adds nothing.', 'j grows by exactly one.', 'Moving i instead could skip a real match.', 'Advancing the smaller side of a merge.'),
      N(32, 'Returns the total.', 'All shared non-zero indices have been added.', 'sum is the dot product.', 'Nothing else is needed.', 'The end of a merge.'),
    ],
    complexity: { time: 'O(n) to build, O(L1 + L2) per product', space: 'O(L)', reason: 'Building reads all n entries once; a product moves two pointers through the L1 and L2 stored pairs, one step each pass. Each object stores only its L non-zero pairs.' },
  },
  teaching: {
    statement: 'Design a class that stores a vector (a list of whole numbers) where most entries are 0. The constructor receives the list. A method dotProduct(other) returns the dot product with another such vector: the sum, over every index, of the two entries at that index multiplied together. Store the vector so that the zeros cost as little as possible.',
    inputFormat: 'nums1 and nums2: two lists of the same length, whole numbers from 0 to 100. Each becomes one vector; the first is asked for its dot product with the second.',
    outputFormat: 'One number: the dot product.',
    intuition: 'An index where either vector is 0 adds nothing. So only the non-zero entries matter, and only indices that are non-zero in both vectors contribute. Store each vector as its non-zero (index, value) pairs and the query only has to match indices.',
    bruteForce: 'Keep the full list and multiply index by index: O(n) per product and O(n) memory, even when almost everything is 0.',
    optimal: 'Store the non-zero entries as [index, value] pairs in index order and merge the two lists with two pointers: O(n) once to build, then O(L1 + L2) per product with O(L) memory. A hash map of the non-zeros is a fine middle step.',
    edgeCases: ['A single entry (n = 1): the answer is just the product of the two numbers.', 'No index is non-zero in both vectors: the answer is 0.', 'A vector of all zeros stores nothing and every product with it is 0.', 'With up to 100,000 entries, skipping the zeros is what makes repeated queries cheap.'],
    mistakes: ['Storing the non-zeros in a hash map and then iterating all n indices anyway.', 'Advancing the pointer with the larger index in the merge, which skips matches.', 'Storing pairs out of index order, which breaks the two-pointer merge.'],
    hints: ['Which indices can possibly add something to the dot product?', 'If both vectors list their non-zero indices in increasing order, how do you find the common ones without lookups?'],
    interview: 'Interviewers often ask for the pairs + two pointers version and then the follow-up "what if only one vector is sparse?": walk the sparse one and binary-search (or index directly into) the dense one. Mention the hash-map version and why the pair list is cheaper in practice (no hashing).',
  },
  examples: [
    { name: 'Pointers move both ways', raw: { nums1: '1, 0, 0, 2, 3', nums2: '0, 3, 0, 4, 0' }, why: 'Only index 3 is non-zero in both (2 × 4 = 8); both pointers have to skip unmatched indices, and the hash version swaps to walk the smaller map.' },
    { name: 'No shared index', raw: { nums1: '0, 1, 0, 0, 0', nums2: '0, 0, 0, 0, 2' }, why: 'The non-zeros never line up, so the answer is 0.' },
    { name: 'Single entry', raw: { nums1: '5', nums2: '7' }, why: 'The smallest input, n = 1: the answer is 35.' },
    { name: 'First vector is the sparser one', raw: { nums1: '0, 1, 0, 0, 2, 0, 0', nums2: '1, 0, 0, 0, 3, 0, 4' }, why: 'Index 4 matches (2 × 3 = 6); the first vector already has the smaller map, so no swap.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const density = rand() < 0.3 ? 0.8 : 0.3;
    const make = (): string => Array.from({ length: n }, () => (rand() < density ? randInt(rand, 1, 100) : 0)).join(', ');
    return { nums1: make(), nums2: make() };
  },
});
