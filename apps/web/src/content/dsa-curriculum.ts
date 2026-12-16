import type {
  Curriculum,
  Exercise,
  Lesson,
  Tagged,
  Unit,
  WriteOperationsExercise,
} from '@odyssey/contracts';
import type { StructureId as DsaStructure } from '@odyssey/engine-dsa';
import { curated } from '@odyssey/provenance';

/**
 * The Data Structures curriculum.
 *
 * Every number printed below was **measured from the engine first and written down afterwards**,
 * and `dsa-answer-keys.test.ts` re-measures each one on every test run, so a figure that drifts
 * fails the build instead of quietly misleading a learner.
 *
 * Three kinds of claim appear, and the interface distinguishes them (ADR-0015 decision 2):
 *   · a counter the engine incremented while working      → `real`
 *   · a number reasoned from a measurement                → `derived`
 *   · an asymptotic bound, which is a mathematical claim  → `curated`, cited, unreviewed
 */

const AUTHOR = curated(null, 'docs/content/dsa', null) as Extract<
  Tagged<null>,
  { provenance: 'curated' }
>;

/** Where a `curated` figure in this file comes from. */
const MEASURED = 'measured from dsa-ref@1 and pinned by dsa-answer-keys.test.ts';
const CLRS =
  'Cormen, Leiserson, Rivest & Stein, Introduction to Algorithms, 4th ed. — standard result';

export type DsaExercise = Exercise | WriteOperationsExercise;
type DsaLesson = Lesson<DsaExercise>;

/* ------------------------------------------------------------------ Unit 1 */

const growing: DsaLesson = {
  id: 'dsa-01-array',
  title: 'A list that has to grow',
  objective:
    'Explain what happens underneath when you append to a list, and read the cost of it off a real counter.',
  provenance: AUTHOR,
  starter: 'append 1\nappend 2\nappend 3\nappend 4\nappend 5',
  blocks: [
    {
      kind: 'prose',
      body:
        'An array is a run of slots side by side. That is the whole of it, and it is why reading index 7 takes the same time as reading index 0: the machine multiplies and jumps. What an array cannot do is get bigger. The slots after it belong to something else.',
    },
    {
      kind: 'prose',
      body:
        'So a growable list keeps two numbers: how many slots it owns (**capacity**) and how many it is using (**length**). Append writes into the next free slot and increases length. When there is no next free slot, it allocates a bigger run and copies everything across. The engine here starts with a capacity of 2 and doubles.',
    },
    {
      kind: 'example',
      body:
        'Append five values and watch the Structure pane. Two allocations happen partway through, each followed by elements physically moving into the new store. Nothing is hidden: the step list names every move.',
    },
    {
      kind: 'prose',
      body:
        'Append 32 values and the Cost pane reports **30 moves** and **5 allocations**. Thirty moves for thirty-two appends is less than one move each, even though some individual appends moved sixteen elements. That is what *amortised* means, and it is a measurement here rather than a promise: 2 + 4 + 8 + 16 = 30.',
    },
    {
      kind: 'caution',
      body:
        'Doubling is not the only choice, and growing by a fixed amount instead is the classic mistake. Add one slot at a time and 32 appends cost roughly 500 moves instead of 30, because every single append copies the whole array. The shape of the growth is what matters, not the fact that growth happens.',
    },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'dsa-01-x1',
      prompt:
        'Appending 16 values to an empty array that starts at capacity 2 and doubles. How many element moves will the engine count?',
      unit: 'moves',
      expected: curated(14, MEASURED),
      tolerance: 0,
      hints: [
        'A move happens only when the store is replaced, not on an ordinary append.',
        'Capacity goes 2, 4, 8, 16. How many elements are copied on each of those reallocations?',
        'Add up the lengths at the moment each reallocation happens.',
      ],
      explanation:
        'Fourteen: 2 + 4 + 8. The reallocation at capacity 16 never happens, because the sixteenth value fits exactly. Each doubling copies only what is already there, so the expensive copies happen least often.',
    },
    {
      kind: 'choice',
      id: 'dsa-01-x2',
      prompt:
        'Why does doubling the capacity give an amortised cost per append that does not grow with n?',
      options: [
        {
          id: 'a',
          label: 'Because the copies get rarer at exactly the rate they get more expensive',
        },
        { id: 'b', label: 'Because copying is fast in practice, so the cost can be ignored' },
        { id: 'c', label: 'Because the array only ever reallocates once' },
        { id: 'd', label: 'Because doubling means no element is ever copied twice' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'Speed is not the argument. The same reasoning holds on any machine, however slow its copies, because the claim is about how the total grows rather than about nanoseconds.',
        c: 'It reallocates every time the capacity fills. The Cost pane counted 5 allocations for 32 appends.',
        d: 'Elements are copied many times. The first element you append is copied on every single reallocation — five times in a 32-append run.',
      },
      hints: [
        'Compare how often a reallocation happens with how much it costs when it does.',
        'Doubling means the gap between reallocations doubles too.',
      ],
      explanation:
        'Each reallocation costs n moves but buys n more appends before the next one, so the total moves stay proportional to the number of appends. The cost per append averages to a constant — which the 30-moves-for-32-appends measurement shows directly.',
    },
    {
      kind: 'write-operations',
      id: 'dsa-01-x3',
      prompt: 'Build the array [10, 20, 30] using only appends.',
      goal: 'An array holding 10, 20, 30 in that order.',
      structure: 'array',
      setup: [],
      referenceOps: ['append 10', 'append 20', 'append 30'],
      starter: 'append 10',
      hints: ['One append per value.', 'Order matters: append puts the value at the end.'],
      explanation:
        'Marked by running your operations and the reference operations against the same engine and comparing the two resulting structures — not by matching your text.',
    },
  ],
};

const whereYouInsert: DsaLesson = {
  id: 'dsa-02-front-vs-back',
  title: 'Where you insert changes what it costs',
  objective:
    'Measure the difference between adding at the end of an array and adding at the front, and say why the gap exists.',
  provenance: AUTHOR,
  starter: 'insert 0 1\ninsert 0 2\ninsert 0 3\ninsert 0 4',
  blocks: [
    {
      kind: 'prose',
      body:
        'Appending writes into a slot nobody is using. Inserting at the front has nowhere to write: index 0 is occupied, and so is everything after it. Every element has to shift right by one before the new value can go in.',
    },
    {
      kind: 'prose',
      body:
        'Run eight `insert 0` operations and the engine counts **34 moves**. Run eight `append` operations and it counts **6**. Same eight values, same array, same structure — the position is the entire difference.',
    },
    {
      kind: 'example',
      body:
        'Step through `insert 0 4` on an array that already holds three values. The step list shows each shift individually: index 2 to 3, index 1 to 2, index 0 to 1, then the write into the gap. Shifting is not a figure of speech here; each one is a counted move.',
    },
    {
      kind: 'caution',
      body:
        'This is the most common reason a program is unexpectedly slow. Both lines look identical in most languages — one method call — and nothing in the syntax tells you that one of them walks the whole array. If you are inserting at the front repeatedly, an array is the wrong structure, which is what the next lesson is about.',
    },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'dsa-02-x1',
      prompt:
        'Eight `insert 0` operations on an array that starts empty at capacity 2. How many moves in total?',
      unit: 'moves',
      expected: curated(34, MEASURED),
      tolerance: 0,
      hints: [
        'Two separate things cause moves here: the shifting, and the reallocations.',
        'The kth insert at the front shifts k−1 elements. Add those up, then add the copies from growing.',
        '0+1+2+3+4+5+6+7 = 28, and the growth accounts for the rest.',
      ],
      explanation:
        'Thirty-four. Twenty-eight come from shifting (0+1+…+7) and six from the reallocations copying 2 + 4 elements. Appending the same eight values costs 6 moves in total — all of them growth, none of them shifting.',
    },
    {
      kind: 'write-operations',
      id: 'dsa-02-x2',
      prompt: 'Produce the array [3, 2, 1] — but using insert at index 0 only, never append.',
      goal: 'An array holding 3, 2, 1 in that order, built by inserting at the front.',
      structure: 'array',
      setup: [],
      referenceOps: ['insert 0 1', 'insert 0 2', 'insert 0 3'],
      starter: 'insert 0 1',
      hints: [
        'Inserting at the front reverses the order you write the values in.',
        'To end up with 3 first, insert 3 last.',
      ],
      explanation:
        'Inserting at the front builds the list backwards, which is occasionally exactly what you want and is the reason a stack is cheap to push.',
    },
    {
      kind: 'explain',
      id: 'dsa-02-x3',
      prompt:
        'A colleague says "array insert is O(n), so never use arrays". What is wrong with that advice?',
      modelAnswer:
        'It generalises one operation to the whole structure. Inserting at the front is linear, but appending is amortised constant and reading any index is constant — which arrays do better than almost anything else. The question is never "is this structure fast" but "which operations does my program actually perform, and how often". A program that appends and reads indexes is ideally served by an array; a program that inserts at the front repeatedly is not.',
      keyPoints: [
        'The cost belongs to the operation, not to the structure',
        'Append is amortised constant; indexing is constant',
        'Choose from the operation mix your program actually performs',
        'The measured 34-against-6 gap is about position, not about arrays being slow',
      ],
      hints: ['Which array operations did this lesson measure as cheap?'],
      explanation:
        'Odyssey does not grade free text and will not pretend to. Compare yours with the model answer and mark your own.',
    },
  ],
};

const arrays: Unit<DsaExercise> = {
  id: 'dsa-u1',
  title: 'Arrays, and what growing costs',
  summary: 'Slots, capacity, reallocation, and why the position you write to decides the price.',
  lessons: [growing, whereYouInsert],
};

/* ------------------------------------------------------------------ Unit 2 */

const pointers: DsaLesson = {
  id: 'dsa-03-list',
  title: 'Pointers instead of slots',
  objective:
    'Explain why a linked list makes front insertion cheap and indexing impossible, using the engine’s own read counts.',
  provenance: AUTHOR,
  starter: 'push_front 1\npush_front 2\npush_front 3',
  blocks: [
    {
      kind: 'prose',
      body:
        'A linked list gives up the one thing an array is built on: adjacency. Each node holds a value and the location of the next node, and the nodes can be anywhere. Nothing shifts, ever, because nothing is in anybody’s way.',
    },
    {
      kind: 'prose',
      body:
        'That buys a cheap front insertion. `push_front` allocates a node, points it at the old head, and moves the head. The engine counts **0 reads** for eight of them, because it never has to look at a node it did not just create.',
    },
    {
      kind: 'prose',
      body:
        'And it costs you the end of the list. This list keeps no tail pointer, so `push_back` has to walk from the head to find the last node. Eight of those cost **28 reads** — 0+1+2+…+7 — and the walk gets longer every time.',
    },
    {
      kind: 'caution',
      body:
        'There is no index 5 in a linked list. Not a slow index 5 — no index at all. The only way to the sixth node is through the first five, which is why `find` here reports how many pointers it followed rather than a position. Losing random access is the price, and it is not a small one.',
    },
    {
      kind: 'example',
      body:
        'Delete from the middle and watch the step list. The engine walks to the node *before* the target, because a singly linked node cannot see what points at it. That one asymmetry is the reason doubly linked lists exist.',
    },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'dsa-03-x1',
      prompt:
        'Eight `push_back` operations on an empty list with no tail pointer. How many reads?',
      unit: 'reads',
      expected: curated(28, MEASURED),
      tolerance: 0,
      hints: [
        'The first push_back has no walk at all.',
        'The kth push_back walks over the k−1 nodes already there.',
        'Sum 0 through 7.',
      ],
      explanation:
        'Twenty-eight, which is 8 × 7 / 2. The same eight values pushed to the front cost 0 reads. Keeping a tail pointer would make push_back constant too — and would be one more field to keep correct on every delete.',
    },
    {
      kind: 'choice',
      id: 'dsa-03-x2',
      prompt:
        'You need a structure for a queue: add at one end, remove from the other, millions of times. What does this lesson suggest?',
      options: [
        { id: 'a', label: 'A linked list that keeps both a head and a tail pointer' },
        { id: 'b', label: 'An array, inserting at index 0 and removing from the end' },
        { id: 'c', label: 'A linked list with only a head pointer' },
        { id: 'd', label: 'Either structure — at this scale the difference will not show' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'Inserting at index 0 shifts every element each time. Lesson 2 measured that as 28 moves of shifting for eight values; at millions it becomes the dominant cost of your program.',
        c: 'Then one of the two ends needs a walk from the head, and the walk grows with the queue. That is the 28-read measurement, repeated millions of times.',
        d: 'A linear cost per operation repeated millions of times is quadratic work. This is exactly the scale at which the difference stops being academic.',
      },
      hints: ['Which operations does a queue perform, and at which ends?'],
      explanation:
        'Both ends are touched constantly, so both ends need to be reachable without a walk. Head and tail pointers give constant-time operations at each — and the extra field is why real queue implementations are a little fiddlier than they first look.',
    },
    {
      kind: 'write-operations',
      id: 'dsa-03-x3',
      prompt: 'Build the list 1 → 2 → 3 using push_front only.',
      goal: 'A list whose head-to-tail order is 1, 2, 3.',
      structure: 'list',
      setup: [],
      referenceOps: ['push_front 3', 'push_front 2', 'push_front 1'],
      starter: 'push_front 3',
      hints: [
        'push_front puts the newest node first.',
        'Write the values in the opposite order to the one you want.',
      ],
      explanation:
        'Checked by executing both sequences and comparing the resulting lists, so any order of operations that genuinely produces 1 → 2 → 3 passes.',
    },
  ],
};

const lists: Unit<DsaExercise> = {
  id: 'dsa-u2',
  title: 'Linked structures',
  summary: 'What you gain by giving up adjacency, and what it costs at the far end.',
  lessons: [pointers],
};

/* ------------------------------------------------------------------ Unit 3 */

const halving: DsaLesson = {
  id: 'dsa-04-binary-search',
  title: 'Halving, measured against the logarithm',
  objective:
    'Compare a measured comparison count with the bound that is supposed to predict it, and say which of the two is evidence.',
  provenance: AUTHOR,
  starter:
    'append 2\nappend 4\nappend 6\nappend 8\nappend 10\nappend 12\nappend 14\nappend 16\nbsearch 16',
  blocks: [
    {
      kind: 'prose',
      body:
        'Sorted order is information, and binary search is what spends it. Look at the middle: if the target is smaller, the entire upper half is gone — not examined and rejected, but never looked at.',
    },
    {
      kind: 'prose',
      body:
        'The array in this lesson’s exercises holds 31 even numbers, 2 through 62. Walking it to find the last value costs **31 comparisons**. Binary search finds the same value in **5**. Both numbers are counted by the engine at the comparison site; neither is an estimate.',
    },
    {
      kind: 'prose',
      body:
        'Now the part worth being careful about. "Binary search is O(log n)" is a **mathematical claim**, not a measurement — nobody counted anything to arrive at it. Odyssey tags it `curated` and cites it, exactly as it tags a figure quoted from a dataset manifest. The 5 is `real`. And "log₂ 32 = 5, so 5 is the most you should ever need" is `derived`: reasoned from the measured size of the array.',
    },
    {
      kind: 'example',
      body:
        'Search for 32, the exact midpoint of that array, and the engine counts **1 comparison**. Search for 7, which is not in it at all, and it counts **5** and reports not-found. The worst case and the lucky case are both measured, and they are what the bound is a statement about.',
    },
    {
      kind: 'caution',
      body:
        'Binary search on an unsorted array is not slow — it is wrong, and confidently so. This engine refuses to run it: ask for `bsearch` on unsorted data and the Execution pane reports a refusal with the reason, rather than returning an answer that happens to be nonsense. Sorting first costs more than the search it enables, which is why you sort once and search many times.',
    },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'dsa-04-x1',
      prompt:
        'Binary search for the last element of a sorted 31-element array. How many comparisons will the engine count?',
      unit: 'comparisons',
      expected: curated(5, MEASURED),
      tolerance: 0,
      hints: [
        'Each comparison removes about half the remaining candidates.',
        'Count the halvings needed to get from 31 candidates down to 1.',
        '31 → 15 → 7 → 3 → 1.',
      ],
      explanation:
        'Five. A linear walk to the same element costs 31. The bound ⌈log₂ 32⌉ = 5 predicts it exactly here — and the measurement is what makes that a finding rather than a quotation.',
    },
    {
      kind: 'choice',
      id: 'dsa-04-x2',
      prompt:
        'The Cost pane shows a measured 5 comparisons and, beside it, O(log n) tagged `curated` rather than `real`. Why the different tags?',
      options: [
        {
          id: 'a',
          label:
            'The 5 was counted during this run; the bound is an authored mathematical claim about all runs',
        },
        { id: 'b', label: 'The bound has not been reviewed yet, and would be `real` once it is' },
        { id: 'c', label: 'Asymptotic notation is approximate, and `curated` means approximate' },
        { id: 'd', label: 'The bound came from a different engine' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'Review changes `reviewedBy` from null to a name; it never turns an authored claim into a measurement. No amount of reviewing makes a theorem into a count.',
        c: '`curated` says where a claim came from, not how precise it is. A curated figure can be exact.',
        d: 'No engine produced it. That is precisely the point: nothing was executed to obtain a bound.',
      },
      hints: ['One of the two numbers would change if you ran a different search. Which?'],
      explanation:
        'Provenance describes the nature of the claim rather than its mechanism. A measured count and a proved bound are different kinds of statement, and a learner who watches them agree has learned something that collapsing them into one number would have hidden.',
    },
    {
      kind: 'write-operations',
      id: 'dsa-04-x3',
      prompt: 'Build a sorted array of the four even numbers from 2 to 8, then binary search for 8.',
      goal: 'A sorted array [2, 4, 6, 8] with a binary search run against it.',
      structure: 'array',
      setup: [],
      referenceOps: ['append 2', 'append 4', 'append 6', 'append 8', 'bsearch 8'],
      starter: 'append 2',
      hints: [
        'Append them in order, so the array is sorted without any extra work.',
        'Then one bsearch line.',
      ],
      explanation:
        'Append in ascending order and the sortedness is free. Try the same thing with the values out of order and the engine will refuse the search rather than answer it — which is the behaviour the caution block describes.',
    },
    {
      kind: 'explain',
      id: 'dsa-04-x4',
      prompt:
        'Your measured comparison count comes out higher than ⌈log₂(n+1)⌉ for some element. What are the possible explanations, and how would you tell them apart?',
      modelAnswer:
        'Either the implementation is not halving properly — an off-by-one in the window update, or a midpoint that does not actually bisect — or the array is not as sorted as assumed, so the search is following the wrong half and taking longer to fail. You tell them apart by looking at the recorded window at each step: a correct binary search roughly halves the candidate count every step, and if it does not, the bug is in the search. If the window does halve but the answer is wrong, the data was not ordered.',
      keyPoints: [
        'The bound is a claim about a correct implementation on sorted data',
        'A measurement exceeding it falsifies one of those two assumptions',
        'The per-step window is the evidence that separates them',
        'A disagreement between measurement and bound is information, not noise',
      ],
      hints: ['What does the bound assume in order to be true?'],
      explanation:
        'This is the habit the whole studio is for: when a measurement and a theory disagree, find out which one is lying rather than picking the one you prefer.',
    },
  ],
};

const searching: Unit<DsaExercise> = {
  id: 'dsa-u3',
  title: 'Searching',
  summary:
    'What sorted order buys, what it costs, and the difference between counting and proving.',
  lessons: [halving],
};

/* ------------------------------------------------------------------ Unit 4 */

const tree: DsaLesson = {
  id: 'dsa-05-bst',
  title: 'A tree that remembers the comparisons',
  objective:
    'Describe how a binary search tree places a value, and show that its in-order walk is sorted by construction.',
  provenance: AUTHOR,
  starter: 'insert 50\ninsert 30\ninsert 70\ninsert 20\ninsert 40\ninsert 60\ninsert 80',
  blocks: [
    {
      kind: 'prose',
      body:
        'Binary search needs a sorted array, and keeping an array sorted while inserting means shifting — the cost lesson 2 measured. A binary search tree keeps the same halving behaviour without the shifting, by storing the comparisons in its shape.',
    },
    {
      kind: 'prose',
      body:
        'One rule: everything in a node’s left subtree is smaller than the node, everything in its right subtree is larger. Inserting means comparing down from the root until you reach an empty spot, and hanging the new node there. Nothing moves.',
    },
    {
      kind: 'prose',
      body:
        'Build the seven values in the starter and the engine counts **10 comparisons**, reaching a tree of **height 2**. Then look at the Inspector: the in-order walk reads 20, 30, 40, 50, 60, 70, 80. Nobody sorted them. The order is a consequence of the one rule, which is why *"an in-order walk comes out sorted"* is checked as an invariant after every single step rather than asserted in prose.',
    },
    {
      kind: 'example',
      body:
        'Search for 80 and the engine counts **3 comparisons** — root, right, right. Each comparison discards an entire subtree, exactly as each binary-search comparison discarded half an array.',
    },
    {
      kind: 'caution',
      body:
        'Searching a tree and searching a sorted array are the same idea, and a tree is not automatically better. An array indexes in constant time and a tree never can. The tree’s advantage is that inserting does not move anything — and, as the next lesson shows, that advantage depends entirely on the order you insert in.',
    },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'dsa-05-x1',
      prompt:
        'Searching for 80 in the tree built from 50, 30, 70, 20, 40, 60, 80. How many comparisons?',
      unit: 'comparisons',
      expected: curated(3, MEASURED),
      tolerance: 0,
      hints: [
        'Start at the root and count one comparison per node you land on.',
        '80 against 50, then 80 against 70, then 80 against 80.',
      ],
      explanation:
        'Three, one per level. The tree has height 2, so no search in it can cost more than 3 — and the height is the thing that bounds the cost, which is the whole subject of the next lesson.',
    },
    {
      kind: 'choice',
      id: 'dsa-05-x2',
      prompt: 'Why is the in-order walk of a binary search tree sorted?',
      options: [
        {
          id: 'a',
          label:
            'Because visiting left, then the node, then right always emits smaller values before larger ones at every node',
        },
        { id: 'b', label: 'Because the values were inserted in sorted order' },
        { id: 'c', label: 'Because the walk sorts them as it goes' },
        { id: 'd', label: 'Because the tree is balanced' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'They were not: the starter inserts 50, 30, 70, 20, 40, 60, 80, and the walk still comes out ascending.',
        c: 'The walk compares nothing. It visits each node exactly once, in one fixed order, and the sortedness falls out of the structure.',
        d: 'Balance affects the height and therefore the cost. A completely degenerate tree still walks out sorted — the next lesson shows one.',
      },
      hints: [
        'Apply the left-smaller-right-larger rule at a single node first, then at its children.',
      ],
      explanation:
        'The rule holds at every node, so the recursion emits each subtree in order and the node between them. This is also the cheapest correctness check available: if the walk is not sorted, something has gone wrong — which lesson 7 depends on entirely.',
    },
    {
      kind: 'write-operations',
      id: 'dsa-05-x3',
      prompt:
        'Produce a tree whose in-order walk is 1, 2, 3 and whose height is 1 — the shortest possible shape for three values.',
      goal: 'A tree of height 1 containing 1, 2, and 3.',
      structure: 'tree',
      setup: [],
      referenceOps: ['insert 2', 'insert 1', 'insert 3'],
      starter: 'insert 2',
      hints: [
        'Height 1 means the root has two children and nothing is deeper.',
        'Which of the three values has to be the root for that to work?',
        'Insert the middle value first.',
      ],
      explanation:
        'The median has to go in first. Insert 1, 2, 3 in that order instead and you get a chain of height 2 with the same in-order walk — same contents, different shape, different cost.',
    },
  ],
};

const shape: DsaLesson = {
  id: 'dsa-06-shape',
  title: 'The same seven values, two different trees',
  objective:
    'Show that insertion order, not contents, decides a tree’s height, and measure what that does to a search.',
  provenance: AUTHOR,
  starter: 'insert 10\ninsert 20\ninsert 30\ninsert 40\ninsert 50\ninsert 60\ninsert 70',
  blocks: [
    {
      kind: 'prose',
      body:
        'The starter inserts seven values in ascending order. Every one of them is larger than everything already in the tree, so every one goes right. The result is a chain — a linked list wearing a tree’s clothes.',
    },
    {
      kind: 'prose',
      body:
        'The engine measures the difference. Those seven ascending inserts cost **21 comparisons** and produce **height 6**. The same seven values inserted as 50, 30, 70, 20, 40, 60, 80 cost **10 comparisons** and produce **height 2**.',
    },
    {
      kind: 'prose',
      body:
        'Searching pays for the shape. The deepest value in the balanced tree is found in **3 comparisons**; the deepest in the chain takes **7**. At seven values that is an annoyance. At a million, a balanced tree costs about 20 comparisons and a chain costs about a million, and the only difference between them is the order somebody happened to insert in.',
    },
    {
      kind: 'caution',
      body:
        'Sorted input is not a rare edge case — it is one of the most likely things to happen to a tree. Records arrive by timestamp, ids ascend, data is imported from an ordered export. A plain BST meets its worst case on the most ordinary input there is, which is why self-balancing trees exist. Odyssey does not implement one yet, and says so rather than implying the problem is solved.',
    },
    {
      kind: 'example',
      body:
        'Both trees are honest about themselves. Check the Inspector on the chain: every invariant still holds, the in-order walk is still sorted, and nothing is broken. A degenerate tree is not a corrupt tree — it is a correct tree with terrible performance, and telling those two failures apart is the next lesson.',
    },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'dsa-06-x1',
      prompt: 'Inserting 10, 20, 30, 40, 50, 60, 70 in that order. How many comparisons?',
      unit: 'comparisons',
      expected: curated(21, MEASURED),
      tolerance: 0,
      hints: [
        'Each new value is compared against every node already on the chain.',
        'The first insert compares against nothing; the second against one node.',
        '0+1+2+3+4+5+6.',
      ],
      explanation:
        'Twenty-one. The balanced order costs 10 for the same values. Ascending input turns a tree into a list and its logarithm into a count.',
    },
    {
      kind: 'predict',
      id: 'dsa-06-x2',
      prompt: 'In that chain of seven, how many comparisons to search for 70, the deepest value?',
      unit: 'comparisons',
      expected: curated(7, MEASURED),
      tolerance: 0,
      hints: ['The chain has height 6, so how many nodes lie on the path to the deepest one?'],
      explanation:
        'Seven — one per node, because every node is on the path. The balanced tree answers the equivalent question in 3. Both trees hold identical values and satisfy every invariant.',
    },
    {
      kind: 'explain',
      id: 'dsa-06-x3',
      prompt:
        'A service inserts users into a BST keyed by signup time and searches it constantly. It is fast in testing and slow in production. What is happening, and what would you check first?',
      modelAnswer:
        'Signup times only ever increase, so every insert goes right and the tree degenerates into a chain. Searches that were logarithmic in a small shuffled test set become linear over production data. The first thing to check is the height against the node count: for n nodes a healthy tree is around log₂ n deep, and a height close to n means the tree is a list. The fix is either a self-balancing tree or a key that is not monotonic.',
      keyPoints: [
        'Monotonic keys are the BST worst case',
        'Test data is often shuffled; production data is often ordered',
        'Height against node count is the diagnostic',
        'Every invariant still holds — this is a performance failure, not a correctness one',
      ],
      hints: ['What is special about the order of the keys?'],
      explanation:
        'A structure can be entirely correct and entirely unsuitable, and no invariant check will tell you so. That is why the Cost pane exists next to the Inspector rather than inside it.',
    },
  ],
};

const silentWrong: DsaLesson = {
  id: 'dsa-07-silent-wrong',
  title: 'A delete that is accepted and still wrong',
  objective:
    'Run a plausible but incorrect delete, find the damage with an invariant rather than by eye, and repair it.',
  provenance: AUTHOR,
  starter:
    'insert 50\ninsert 30\ninsert 70\ninsert 20\ninsert 40\ninsert 60\ninsert 80\ndelete_naive 50',
  blocks: [
    {
      kind: 'prose',
      body:
        'Deleting a leaf is easy: detach it. Deleting a node with one child is easy: lift the child. Deleting a node with two children is the case everybody gets wrong, because the node has to be replaced by a value that is still in the right order relative to both subtrees.',
    },
    {
      kind: 'prose',
      body:
        'There is exactly one pair of candidates: the largest value in the left subtree, or the smallest value in the right. `delete_naive` takes neither. It takes the **smallest value in the left subtree**, which is a very easy thing to type by accident and sounds just as reasonable.',
    },
    {
      kind: 'example',
      body:
        'The starter does it. Deleting 50 from that tree with `delete_naive` promotes **20**, and the operation **succeeds**: no error, no refusal, every pointer valid, still unmistakably a tree. The Execution pane reports no refusals at all.',
    },
    {
      kind: 'prose',
      body:
        'Open the Inspector. The in-order walk now reads **30, 40, 20, 60, 70, 80** — and 40 comes before 20. The invariant *"an in-order walk comes out sorted"* has failed, and it is the only thing in the product that noticed. The cycle check passes. The reachability check passes. The structure is intact in every sense except the one that makes it a search tree.',
    },
    {
      kind: 'caution',
      body:
        'The two deletes cost **exactly the same** — identical comparisons, reads, writes and links. You cannot find this bug by timing it, and a test that only checked "did delete return true" would pass. A corrupted search tree does not crash; it quietly fails to find values that are definitely in it.',
    },
    {
      kind: 'prose',
      body:
        'Now repair it. Replace `delete_naive 50` with `delete 50` and run again: the stand-in becomes **60**, the smallest value in the right subtree, the walk reads 20, 30, 40, 60, 70, 80, and every invariant holds. One word changed, and the measured cost did not move.',
    },
  ],
  exercises: [
    {
      kind: 'choice',
      id: 'dsa-07-x1',
      prompt: 'Why does promoting the smallest value of the LEFT subtree break the search-tree rule?',
      options: [
        {
          id: 'a',
          label:
            'Because that value is smaller than the rest of the left subtree, which must stay below the node',
        },
        { id: 'b', label: 'Because it leaves the tree unbalanced' },
        { id: 'c', label: 'Because removing it from the left subtree orphans nodes' },
        { id: 'd', label: 'Because the left subtree might be empty' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'Balance is a performance property. The tree in the example keeps height 2 and is still wrong — lesson 6 is about the other failure.',
        c: 'Nothing is orphaned. The reachability invariant passes, which is exactly what makes this bug hard to see.',
        d: 'If the left subtree were empty the node would have at most one child, and the easy case would apply. This bug needs two children to appear.',
      },
      hints: [
        'After promotion, where do the other left-subtree values sit relative to the new node value?',
        'The node must be larger than everything on its left.',
      ],
      explanation:
        'The smallest left value is a lower bound on the left subtree, so putting it at the node leaves larger values beneath it on the left. The correct stand-ins — the left maximum or the right minimum — are the only two values with nothing between them and the node.',
    },
    {
      kind: 'write-operations',
      id: 'dsa-07-x2',
      prompt:
        'Repair the starter: build the same seven-value tree and delete 50 so that every invariant still holds.',
      goal: 'The tree 50, 30, 70, 20, 40, 60, 80 with 50 removed and the in-order walk still sorted.',
      structure: 'tree',
      setup: [],
      referenceOps: [
        'insert 50',
        'insert 30',
        'insert 70',
        'insert 20',
        'insert 40',
        'insert 60',
        'insert 80',
        'delete 50',
      ],
      starter:
        'insert 50\ninsert 30\ninsert 70\ninsert 20\ninsert 40\ninsert 60\ninsert 80\ndelete_naive 50',
      hints: [
        'Only one line needs to change.',
        'The correct delete picks its stand-in from the other subtree.',
      ],
      explanation:
        'Marked by executing your operations and comparing the resulting tree with the reference tree, so the check is the structure itself rather than the word you typed.',
    },
    {
      kind: 'predict',
      id: 'dsa-07-x3',
      prompt:
        'How many of the three tree invariants fail after the naive delete of 50 from the starter tree?',
      unit: 'invariants',
      expected: curated(1, MEASURED),
      tolerance: 0,
      hints: [
        'The three are: no cycle, in-order sorted, everything reachable from the root.',
        'Which of those does promoting a wrong value actually disturb?',
      ],
      explanation:
        'One. The structure is still a tree and nothing is lost; only the ordering rule is gone. That is what makes it a silent wrong, and why a product that checked only "is this still a valid tree" would report everything as fine.',
    },
    {
      kind: 'explain',
      id: 'dsa-07-x4',
      prompt:
        'You have found this bug in production. The data is already corrupted. What do you do, and what does the invariant tell you that a stack trace would not?',
      modelAnswer:
        'There is no stack trace, which is the first problem: nothing ever threw. The invariant gives you a detector you can run over existing data — walk each tree in order and check it is ascending — so you can find out how many structures are affected rather than guessing. Then the trees have to be rebuilt, because the ordering information that was lost cannot be recovered from the tree itself; you reinsert from the source data. Fixing the delete alone leaves every already-damaged tree silently broken, and that is the part most likely to be forgotten.',
      keyPoints: [
        'Silent corruption produces no error to trace',
        'The invariant doubles as a detector over existing data',
        'The damage outlives the fix; the structures need rebuilding',
        'Rebuild from the source, since the tree no longer holds the lost ordering',
      ],
      hints: ['What can you run over data you already have?'],
      explanation:
        'An invariant is not only a test. It is the thing that tells you the size of a problem after the fact, which is why it is worth writing one down for any structure you maintain by hand.',
    },
  ],
};

const trees: Unit<DsaExercise> = {
  id: 'dsa-u4',
  title: 'Binary search trees',
  summary:
    'Comparisons stored as shape, what insertion order does to it, and a bug that does not announce itself.',
  lessons: [tree, shape, silentWrong],
};

export const DSA_CURRICULUM: Curriculum<DsaExercise> = {
  studioId: 'dsa',
  title: 'Data Structures',
  units: [arrays, lists, searching, trees],
};

/** Bumped whenever a printed figure or a lesson's wording changes. */
export const DSA_CONTENT_VERSION = 'dsa-v0.1.0';

/**
 * The asymptotic claims the studio displays.
 *
 * Every one is `curated` and cited, and none was measured — ADR-0015 decision 2. `reviewedBy` is
 * `null` on all of them, so the interface says *not reviewed yet* as a fact about the data rather
 * than as a disclaimer in prose.
 */
export const COMPLEXITY_CLAIMS = {
  arrayAppend: curated('O(1) amortised', CLRS),
  arrayIndex: curated('O(1)', CLRS),
  arrayInsertFront: curated('O(n)', CLRS),
  listPushFront: curated('O(1)', CLRS),
  listPushBackNoTail: curated('O(n)', CLRS),
  linearSearch: curated('O(n)', CLRS),
  binarySearch: curated('O(log n)', CLRS),
  bstSearchBalanced: curated('O(log n)', CLRS),
  bstSearchDegenerate: curated('O(n)', CLRS),
} as const;

/**
 * Which structure each lesson's operations run against.
 *
 * Explicit rather than inferred from the lesson id. A studio that guessed from a string would
 * work until the first lesson whose title mentions the wrong word, and would then run a
 * learner's operations against the wrong engine and blame them for the result.
 */
export const LESSON_STRUCTURE: Readonly<Record<string, DsaStructure>> = {
  'dsa-01-array': 'array',
  'dsa-02-front-vs-back': 'array',
  'dsa-03-list': 'list',
  'dsa-04-binary-search': 'array',
  'dsa-05-bst': 'tree',
  'dsa-06-shape': 'tree',
  'dsa-07-silent-wrong': 'tree',
};

/** The asymptotic claims worth showing beside each lesson's measurements. */
export const LESSON_CLAIMS: Readonly<
  Record<string, ReadonlyArray<readonly [string, Tagged<string>]>>
> = {
  'dsa-01-array': [
    ['append', COMPLEXITY_CLAIMS.arrayAppend],
    ['read an index', COMPLEXITY_CLAIMS.arrayIndex],
  ],
  'dsa-02-front-vs-back': [
    ['append', COMPLEXITY_CLAIMS.arrayAppend],
    ['insert at the front', COMPLEXITY_CLAIMS.arrayInsertFront],
  ],
  'dsa-03-list': [
    ['push_front', COMPLEXITY_CLAIMS.listPushFront],
    ['push_back, no tail pointer', COMPLEXITY_CLAIMS.listPushBackNoTail],
  ],
  'dsa-04-binary-search': [
    ['walking the array', COMPLEXITY_CLAIMS.linearSearch],
    ['binary search', COMPLEXITY_CLAIMS.binarySearch],
  ],
  'dsa-05-bst': [['search a balanced tree', COMPLEXITY_CLAIMS.bstSearchBalanced]],
  'dsa-06-shape': [
    ['search a balanced tree', COMPLEXITY_CLAIMS.bstSearchBalanced],
    ['search a degenerate tree', COMPLEXITY_CLAIMS.bstSearchDegenerate],
  ],
  'dsa-07-silent-wrong': [['search a balanced tree', COMPLEXITY_CLAIMS.bstSearchBalanced]],
};
