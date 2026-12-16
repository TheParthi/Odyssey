import { lessonCredit } from './credit.js';
import type { Lesson } from './types.js';

/** Odyssey's own lessons for the 42 learning items of the Odyssey Sheet, in sheet order. */
export const SHEET_LESSONS: ReadonlyArray<Lesson> = [
  // ── Fundamentals of Programming ─────────────────────────────────────────────────────────────
  {
    id: 'lesson-breaking-the-myth',
    title: 'Breaking The Myth',
    catalogueIds: ['a001'],
    sheetPosition: 1,
    source: lessonCredit(
      'Breaking The Myth',
      1,
      'https://takeuforward.org/learning/dsa/breaking-the-myth',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/programming-fundamentals/breaking-the-myth-dsa-is-language-independent',
    ),
    summary:
      'Data structures and algorithms are ideas about organising data and steps, not features of one language. The same plan for finding the largest number in a list works in JavaScript, C++, Java or Python; only the spelling changes. Learn the idea once and you can carry it anywhere.',
    points: [
      'An algorithm is a finite, exact list of steps that turns an input into an output; a language is only the notation you write it in.',
      'A data structure is a way of laying data out so that the operations you need (find, add, remove) are cheap.',
      'Interviews and real projects judge the plan and its cost first; syntax mistakes are easy to fix, a wrong plan is not.',
      'Pick one language you are comfortable in and stay with it while learning; Odyssey uses JavaScript in its playground.',
    ],
    example: {
      title: 'One idea, two spellings',
      body: `Idea: walk the list once, remember the biggest value seen so far.

JavaScript:
  let best = nums[0];
  for (const x of nums) if (x > best) best = x;

Python:
  best = nums[0]
  for x in nums:
      if x > best: best = x

Same steps, same cost (one pass over n items), different syntax.`,
    },
    pitfalls: [
      'Switching languages every week and never getting deep enough to think in any of them.',
      'Memorising code line by line instead of the reasoning, so a small change in the question breaks the memory.',
    ],
    related: [],
  },
  {
    id: 'lesson-programming-and-what-are-computers',
    title: 'Programming and What Are Computers?',
    catalogueIds: ['a002'],
    sheetPosition: 2,
    source: lessonCredit(
      'Programming and What Are Computers?',
      2,
      'https://takeuforward.org/learning/dsa/programming-and-what-are-computers',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/programming-fundamentals/programming-and-computers',
    ),
    summary:
      'A computer is a fast, literal machine: it takes input, stores it in memory, processes it with a processor following instructions, and produces output. Programming is writing those instructions precisely enough that the machine can follow them without guessing.',
    points: [
      'The basic cycle is input, store, process, output; every program you write fits this shape somewhere.',
      'Memory holds values while a program runs; a variable is just a name for a place in memory.',
      'The processor runs instructions one after another, very quickly, but it never fills in steps you forgot.',
      'High-level languages are translated (compiled or interpreted) into the simple instructions the processor understands.',
    ],
    example: {
      title: 'A tiny program through the cycle',
      body: `Task: add two numbers typed by a user.

input   -> read a = 7, b = 5
store   -> memory: a = 7, b = 5
process -> sum = a + b      (memory: sum = 12)
output  -> print 12

In JavaScript:
  const a = 7, b = 5;
  const sum = a + b;
  console.log(sum); // 12`,
    },
    pitfalls: [
      'Expecting the computer to understand intent: it does exactly what is written, even when that is wrong.',
      'Thinking a variable holds a formula; it holds a value computed at the moment of assignment.',
    ],
    related: [],
  },
  {
    id: 'lesson-how-to-think-like-a-programmer',
    title: 'How to Think Like a Programmer',
    catalogueIds: ['a003'],
    sheetPosition: 3,
    source: lessonCredit(
      'How to Think Like a Programmer',
      3,
      'https://takeuforward.org/learning/dsa/how-to-think-like-a-programmer',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/programming-fundamentals/how-to-think-like-a-programmer',
    ),
    summary:
      'Thinking like a programmer means turning a fuzzy task into small, exact steps. You understand the problem, try it by hand on a small case, spot the repeated work, write the steps down, and only then write code. This habit matters more than any single trick.',
    points: [
      'Restate the problem in your own words and name the input, the output and any limits before planning.',
      'Solve two or three tiny cases by hand; the steps you take are the first draft of the algorithm.',
      'Break the task into sub-tasks that are each easy to describe, then solve them one at a time.',
      'Look for repetition: whatever you do again and again by hand becomes a loop or a recursive call.',
    ],
    example: {
      title: 'Count the vowels in a word',
      body: `1. Input: a word like "odyssey". Output: a count.
2. By hand: o (yes), d, y, s, s, e (yes), y -> 2.
3. Repeated work: look at each letter, ask "is it a vowel?".
4. Steps: count = 0; for each letter, if it is in "aeiou", add 1.

  let count = 0;
  for (const ch of word) if ('aeiou'.includes(ch)) count++;`,
    },
    pitfalls: [
      'Jumping straight into code before knowing what the output should be for a simple input.',
      'Trying to solve the whole problem in one leap instead of splitting it into smaller pieces.',
    ],
    related: [],
  },
  {
    id: 'lesson-flowcharts-and-pseudocode',
    title: 'Flowcharts and Pseudocode',
    catalogueIds: ['a004'],
    sheetPosition: 4,
    source: lessonCredit(
      'Flowcharts and Pseudocode',
      4,
      'https://takeuforward.org/learning/dsa/flowcharts-and-pseudocode',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/programming-fundamentals/flowcharts-and-pseudocode',
    ),
    summary:
      'Flowcharts and pseudocode let you plan an algorithm before choosing a language. A flowchart draws the steps as boxes and arrows; pseudocode writes them as plain, structured sentences. Both make the logic visible so mistakes are caught early.',
    points: [
      'Flowchart shapes: an oval for start and end, a parallelogram for input or output, a rectangle for a process, a diamond for a yes/no decision.',
      'Arrows show the order of steps; an arrow that goes back up to an earlier box is a loop.',
      'Pseudocode has no fixed grammar, but it should be precise: name variables, show conditions and loops clearly.',
      'Good pseudocode translates almost line by line into real code in any language.',
    ],
    example: {
      title: 'Is a number even? Flowchart and pseudocode',
      body: `Flowchart (top to bottom):
  (Start) -> /read n/ -> <n % 2 == 0 ?>
       yes -> /print "even"/ -> (End)
       no  -> /print "odd"/  -> (End)

Pseudocode:
  READ n
  IF n mod 2 equals 0 THEN PRINT "even"
  ELSE PRINT "odd"`,
    },
    pitfalls: [
      'Writing pseudocode so vague ("process the data") that it hides the actual decision you have not made yet.',
      'Drawing a decision diamond with only one exit; every decision needs both a yes and a no path.',
    ],
    related: [],
  },
  {
    id: 'lesson-flowchart-problem-solving',
    title: 'Flowchart Problem-Solving',
    catalogueIds: ['a005'],
    sheetPosition: 5,
    source: lessonCredit(
      'Flowchart Problem-Solving',
      5,
      'https://takeuforward.org/learning/dsa/flowchart-problem-solving',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/programming-fundamentals/flowchart-problem-solving',
    ),
    summary:
      'This lesson puts flowcharts to work on small problems: finding a maximum, summing a range, checking a condition in a loop. Drawing the flow first shows exactly where the loop starts, what changes each time round, and when it stops.',
    points: [
      'Every loop in a flowchart needs three things: a starting value, a condition that is checked, and an update that moves towards ending.',
      'Track the values of your variables in a small table as you follow the arrows; this is a dry run of the flowchart.',
      'Combine decisions carefully: nested diamonds can usually be read as if / else if / else in code.',
      'If you cannot finish the flowchart, the gap shows you which part of the problem you do not yet understand.',
    ],
    example: {
      title: 'Sum of 1 to n as a loop',
      body: `(Start) -> /read n/ -> [sum = 0, i = 1]
  -> <i <= n ?>
       yes -> [sum = sum + i] -> [i = i + 1] -> back to <i <= n ?>
       no  -> /print sum/ -> (End)

Dry run with n = 4:
  i: 1 2 3 4 5
  sum: 1 3 6 10   (stops when i = 5) -> prints 10`,
    },
    pitfalls: [
      'Forgetting the update box, so the loop arrow goes round forever.',
      'Checking the loop condition after the body when the problem needs it checked before (or the reverse), giving one step too many or too few.',
    ],
    related: ['sum-first-n'],
  },
  {
    id: 'lesson-dry-runs-edge-cases-and-debugging',
    title: 'Dry Runs, Edge Cases and Debugging',
    catalogueIds: ['a006'],
    sheetPosition: 6,
    source: lessonCredit(
      'Dry Runs, Edge Cases and Debugging',
      6,
      'https://takeuforward.org/learning/dsa/dry-runs-edge-cases-and-debugging',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/programming-fundamentals/dry-runs-edge-cases-and-debugging',
    ),
    summary:
      'A dry run is following your code by hand, line by line, while writing down every variable. Edge cases are the unusual inputs (empty, one item, negatives, the largest values) where code most often breaks. Debugging is finding the first line where what happens differs from what you expected.',
    points: [
      'Keep a trace table: one column per variable, one row per step; the first wrong value points at the bug.',
      'Always test the empty input, a single element, all-equal values, negative numbers and the size limits.',
      'Off-by-one errors (< versus <=, starting at 0 versus 1) are the most common bug in loops.',
      'When debugging, change one thing at a time and re-run; printing values at key points is a perfectly good tool.',
    ],
    example: {
      title: 'Finding a bug with a trace table',
      body: `Goal: largest value in nums.
  let best = 0;
  for (const x of nums) if (x > best) best = x;

Trace with nums = [-4, -9, -2]:
  x    | best
  -4   | 0     (-4 > 0? no)
  -9   | 0
  -2   | 0     -> returns 0, but 0 is not in the list!

Edge case found: all negatives. Fix: start with best = nums[0].`,
    },
    pitfalls: [
      'Only testing the example from the problem statement, which is usually the friendly case.',
      'Changing several lines at once while debugging, so you never learn which change fixed (or broke) it.',
    ],
    related: ['largest-element'],
  },
  {
    id: 'lesson-programming-languages-and-choosing-a-path',
    title: 'Programming Languages and Choosing a Path',
    catalogueIds: ['a007'],
    sheetPosition: 7,
    source: lessonCredit(
      'Programming Languages and Choosing a Path',
      7,
      'https://takeuforward.org/learning/dsa/programming-languages-and-choosing-a-path',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/programming-fundamentals/programming-languages-and-choosing-a-path',
    ),
    summary:
      'Languages differ in speed, strictness and libraries, but any mainstream one is fine for learning DSA. Choose one with good built-in collections and a community you can ask, then stay with it. This lesson compares the common choices so the decision is quick.',
    points: [
      'C++ is fast and has the STL (vectors, maps, heaps); it is popular in competitive programming.',
      'Java is strict about types and has a large Collections library; it is common in company interviews.',
      'Python is short to write and has powerful built-ins, but plain loops run slower, which can matter on tight limits.',
      'JavaScript (used in Odyssey) has arrays, Map, Set and objects built in; it lacks a built-in heap, so you write one.',
    ],
    example: {
      title: 'The same tool across languages',
      body: `A key-to-count table (hash map):

C++        unordered_map<string,int> count;   count[w]++;
Java       HashMap<String,Integer> count;     count.merge(w, 1, Integer::sum);
Python     count = {}                         count[w] = count.get(w, 0) + 1
JavaScript const count = new Map();           count.set(w, (count.get(w) ?? 0) + 1);

Same structure, same O(1) average cost per update.`,
    },
    pitfalls: [
      'Spending weeks choosing the perfect language instead of starting to solve problems.',
      'Ignoring a language\'s quirks, such as integer overflow in C++ and Java or slow nested loops in Python.',
    ],
    related: [],
  },

  // ── Language Basics ─────────────────────────────────────────────────────────────────────────
  {
    id: 'lesson-learn-cpp',
    title: 'Learn C++',
    catalogueIds: ['a008'],
    sheetPosition: 8,
    source: lessonCredit('Learn C++', 8, 'https://takeuforward.org/learning/dsa/learn-cpp'),
    summary:
      'An orientation to C++ for DSA: the basic program shape, input and output, types, conditions, loops, arrays, strings and functions. Odyssey\'s playground is JavaScript, so this lesson also shows how each C++ idea maps to what you will type here.',
    points: [
      'A C++ program starts in main(); you include headers such as <iostream> and read with cin, print with cout.',
      'Every variable has a fixed type (int, long long, double, char, bool, string); int usually overflows past about 2.1 billion, so use long long for big sums.',
      'Arrays have a fixed size; vector<int> is the growable version and maps to a JavaScript array.',
      'Functions declare their parameter and return types; passing by reference (int& x) lets a function change the caller\'s variable.',
    ],
    example: {
      title: 'Sum of an array in C++ and JavaScript',
      body: `C++:
  #include <iostream>
  #include <vector>
  using namespace std;
  int main() {
    vector<int> a = {3, 8, 1};
    long long sum = 0;
    for (int x : a) sum += x;
    cout << sum;          // 12
  }

JavaScript (Odyssey):
  const a = [3, 8, 1];
  let sum = 0;
  for (const x of a) sum += x;
  console.log(sum);       // 12`,
    },
    pitfalls: [
      'Using int for a value that can exceed about 2.1 billion and getting a silently wrong, wrapped result.',
      'Reading past the end of an array: C++ does not stop you, it just returns garbage or crashes.',
    ],
    related: [],
  },
  {
    id: 'lesson-learn-java',
    title: 'Learn Java',
    catalogueIds: ['a009'],
    sheetPosition: 9,
    source: lessonCredit('Learn Java', 9, 'https://takeuforward.org/learning/dsa/learn-java'),
    summary:
      'An orientation to Java for DSA: classes and main, Scanner input, primitive types, conditions, loops, arrays, Strings and methods. Odyssey\'s playground is JavaScript, so each Java idea is paired with its JavaScript equivalent.',
    points: [
      'Code lives inside a class; execution starts at public static void main(String[] args).',
      'Primitive types (int, long, double, char, boolean) are fixed size; int overflows past about 2.1 billion, long goes much further.',
      'Arrays are fixed length (int[] a = new int[5]); ArrayList is the growable version, like a JavaScript array.',
      'Strings are immutable; building a long string in a loop is done with StringBuilder, much like collecting parts in an array and joining them in JavaScript.',
    ],
    example: {
      title: 'Count even numbers in Java and JavaScript',
      body: `Java:
  public class Main {
    public static void main(String[] args) {
      int[] a = {4, 7, 10, 3};
      int even = 0;
      for (int x : a) if (x % 2 == 0) even++;
      System.out.println(even); // 2
    }
  }

JavaScript (Odyssey):
  const a = [4, 7, 10, 3];
  let even = 0;
  for (const x of a) if (x % 2 === 0) even++;
  console.log(even); // 2`,
    },
    pitfalls: [
      'Comparing Strings with == (which checks identity) instead of .equals (which checks content).',
      'Concatenating Strings in a long loop, which copies the string every time and turns O(n) work into O(n²).',
    ],
    related: [],
  },
  {
    id: 'lesson-learn-python',
    title: 'Learn Python',
    catalogueIds: ['a010'],
    sheetPosition: 10,
    source: lessonCredit('Learn Python', 10, 'https://takeuforward.org/learning/dsa/learn-python'),
    summary:
      'An orientation to Python for DSA: indentation as structure, dynamic types, input, conditions, loops, lists, strings, dictionaries and functions. Odyssey\'s playground is JavaScript, so each Python idea is paired with how you would write it here.',
    points: [
      'Blocks are marked by indentation, not braces; a wrong indent changes which lines belong to a loop.',
      'Integers have no fixed size, so they do not overflow; JavaScript numbers are doubles and lose precision past 2^53, where you would use BigInt.',
      'Lists behave like JavaScript arrays; dict is a hash map like JavaScript Map; set is like JavaScript Set.',
      'range(a, b) counts from a up to b - 1, matching the usual for (let i = a; i < b; i++) loop.',
    ],
    example: {
      title: 'Reverse a list in Python and JavaScript',
      body: `Python:
  a = [1, 2, 3, 4]
  i, j = 0, len(a) - 1
  while i < j:
      a[i], a[j] = a[j], a[i]
      i += 1; j -= 1
  print(a)   # [4, 3, 2, 1]

JavaScript (Odyssey):
  const a = [1, 2, 3, 4];
  for (let i = 0, j = a.length - 1; i < j; i++, j--) [a[i], a[j]] = [a[j], a[i]];
  console.log(a); // [4, 3, 2, 1]`,
    },
    pitfalls: [
      'Using a list as a queue and popping from the front with pop(0), which is O(n) each time; collections.deque is the right tool.',
      'Mixing tabs and spaces in indentation, which causes confusing errors.',
    ],
    related: ['reverse-array'],
  },

  // ── Logic Building (Patterns) ───────────────────────────────────────────────────────────────
  {
    id: 'lesson-easy-and-medium',
    title: 'Easy and Medium',
    catalogueIds: ['a011'],
    sheetPosition: 11,
    source: lessonCredit('Easy and Medium', 11, 'https://takeuforward.org/learning/dsa/easy-and-medium'),
    summary:
      'Pattern printing builds the habit of controlling nested loops. The outer loop picks the row, the inner loop(s) decide what goes in that row. For the easy and medium shapes the whole trick is writing down, for row i, how many characters of each kind it holds.',
    points: [
      'The outer loop almost always runs once per row; count the rows first.',
      'For each row, write a small table: row number, how many spaces, how many stars or digits; the formula falls out of the table.',
      'Each kind of run in a row (spaces, stars, numbers) gets its own inner loop, written left to right.',
      'When a row prints numbers, decide whether they depend on the row (i), the column (j) or a running counter.',
    ],
    example: {
      title: 'A right triangle of stars, n = 4',
      body: `Table:
  row i | stars
  1     | 1
  2     | 2
  3     | 3
  4     | 4      -> row i has i stars

  for (let i = 1; i <= n; i++) {
    let row = '';
    for (let j = 1; j <= i; j++) row += '*';
    console.log(row);
  }
Output:
*
**
***
****`,
    },
    pitfalls: [
      'Guessing loop bounds instead of building the row table, then fiddling with +1 and -1 until it looks right.',
      'Starting the inner loop from the wrong value, so every row is one character too long or too short.',
    ],
    related: [
      'pattern-1',
      'pattern-2',
      'pattern-3',
      'pattern-4',
      'pattern-5',
      'pattern-6',
      'pattern-7',
      'pattern-8',
      'pattern-9',
      'pattern-10',
      'pattern-11',
    ],
  },
  {
    id: 'lesson-hard',
    title: 'Hard',
    catalogueIds: ['a012'],
    sheetPosition: 12,
    source: lessonCredit('Hard', 12, 'https://takeuforward.org/learning/dsa/hard'),
    summary:
      'The harder patterns (diamonds, hollow shapes, letter triangles, number spirals) still follow the row-table method, but each row may have several runs, or the picture splits into a top half and a bottom half. Breaking the picture into simpler pieces is the whole skill.',
    points: [
      'Symmetric shapes are often two simpler patterns stacked: build the top half, then the bottom half as its mirror.',
      'Hollow shapes print a star only on the border: first row, last row, first column or last column of the shape.',
      'Letter patterns use character codes: String.fromCharCode(65 + k) gives the k-th capital letter starting from A.',
      'For grid-like number patterns, think of the value at (i, j) as a formula, such as its distance to the nearest edge.',
    ],
    example: {
      title: 'A hollow square, n = 4',
      body: `A cell is a star if it sits on the border, else a space.

  for (let i = 0; i < n; i++) {
    let row = '';
    for (let j = 0; j < n; j++) {
      const border = i === 0 || i === n - 1 || j === 0 || j === n - 1;
      row += border ? '*' : ' ';
    }
    console.log(row);
  }
Output:
****
*  *
*  *
****`,
    },
    pitfalls: [
      'Trying to write one giant formula for a diamond instead of splitting it into two triangles.',
      'Forgetting the trailing or middle spaces in hollow shapes, which shifts the right border.',
    ],
    related: [
      'pattern-12',
      'pattern-13',
      'pattern-14',
      'pattern-15',
      'pattern-16',
      'pattern-17',
      'pattern-18',
      'pattern-19',
      'pattern-20',
      'pattern-21',
      'pattern-22',
    ],
  },

  // ── Time Complexity ─────────────────────────────────────────────────────────────────────────
  {
    id: 'lesson-theory-with-examples',
    title: 'Theory with examples',
    catalogueIds: ['x001'],
    sheetPosition: 35,
    source: lessonCredit('Theory with examples', 35, 'https://takeuforward.org/learning/dsa/theory-with-examples'),
    summary:
      'Time complexity describes how the number of steps grows as the input grows; space complexity does the same for extra memory. We write it in Big-O, keep only the fastest-growing term and drop constants, because for large inputs that term decides everything.',
    points: [
      'Big-O is about growth, not seconds: O(n) means doubling the input roughly doubles the work.',
      'Drop constants and smaller terms: 3n² + 5n + 2 is O(n²).',
      'Loops in sequence add (O(n) + O(n) = O(n)); loops nested inside each other multiply (O(n) inside O(n) = O(n²)).',
      'Halving the search space each step gives O(log n), as in binary search; a typical judge runs about 10^8 simple steps per second, so match your Big-O to the input limits.',
      'Space complexity counts extra memory you create (arrays, maps, recursion stack), not the input itself.',
    ],
    example: {
      title: 'Counting steps in three snippets',
      body: `// A: one loop -> n steps -> O(n)
for (let i = 0; i < n; i++) total += a[i];

// B: nested loops -> n * n steps -> O(n^2)
for (let i = 0; i < n; i++)
  for (let j = 0; j < n; j++) pairs++;

// C: halving -> about log2(n) steps -> O(log n)
for (let k = n; k > 1; k = Math.floor(k / 2)) steps++;

With n = 1,000,000: A ~ 10^6, B ~ 10^12 (too slow), C ~ 20.`,
    },
    pitfalls: [
      'Counting a loop that runs a fixed 26 times (once per letter) as O(n); it is O(1).',
      'Forgetting hidden costs inside a loop, such as array.includes or string slicing, which are themselves O(n).',
    ],
    related: ['linear-search', 'binary-search', 'bubble-sort', 'merge-sort'],
  },

  // ── Standard Libraries & Collections ────────────────────────────────────────────────────────
  {
    id: 'lesson-stl',
    title: 'STL',
    catalogueIds: ['a013'],
    sheetPosition: 36,
    source: lessonCredit('STL', 36, 'https://takeuforward.org/learning/dsa/stl'),
    summary:
      'The C++ Standard Template Library gives ready-made containers (vector, set, map, stack, queue, priority_queue) and algorithms (sort, binary search helpers). Knowing what each one costs lets you pick the right tool instantly. This lesson maps each to JavaScript for Odyssey\'s playground.',
    points: [
      'vector is a growable array (JavaScript array); push_back is amortised O(1), like push.',
      'set and map keep keys sorted using a balanced tree, so operations are O(log n); unordered_set and unordered_map are hash based, O(1) on average, like JavaScript Set and Map.',
      'stack, queue and deque cover last-in-first-out and first-in-first-out needs; priority_queue is a binary heap (max on top by default), which JavaScript does not have built in.',
      'sort is O(n log n); lower_bound and upper_bound do binary search on a sorted range in O(log n).',
    ],
    example: {
      title: 'STL tools and their JavaScript stand-ins',
      body: `C++                          | JavaScript
vector<int> v; v.push_back(4) | const v = []; v.push(4)
unordered_map<int,int> m      | const m = new Map()
unordered_set<int> s          | const s = new Set()
stack<int> st; st.top()       | const st = []; st[st.length - 1]
sort(v.begin(), v.end())      | v.sort((a, b) => a - b)
priority_queue<int> pq        | (write a small binary heap)
lower_bound(...)              | (write a binary search)`,
    },
    pitfalls: [
      'Using map (tree, O(log n)) when key order is not needed and unordered_map (hash, O(1) average) would do.',
      'In JavaScript, calling sort() without a comparator on numbers: it sorts them as strings, so 10 comes before 9.',
    ],
    related: ['count-frequencies', 'two-sum', 'min-heap'],
  },
  {
    id: 'lesson-java-collections',
    title: 'Java Collections',
    catalogueIds: ['a014'],
    sheetPosition: 37,
    source: lessonCredit('Java Collections', 37, 'https://takeuforward.org/learning/dsa/java-collections'),
    summary:
      'The Java Collections Framework provides lists, sets, maps, queues and a priority queue behind common interfaces. Choosing between the hash-based and tree-based versions, and knowing their costs, covers most interview needs. Each is paired here with its JavaScript counterpart.',
    points: [
      'ArrayList is a growable array; LinkedList supports cheap insertion at the ends but slow access by index.',
      'HashMap and HashSet give O(1) average operations with no order; TreeMap and TreeSet keep keys sorted with O(log n) operations and extra queries like floorKey.',
      'ArrayDeque is the recommended stack and queue; PriorityQueue is a min-heap by default and takes a Comparator for other orders.',
      'Collections hold objects, so int values are boxed to Integer; comparing two Integer objects with == can give the wrong answer.',
    ],
    example: {
      title: 'Word counts with HashMap and Map',
      body: `Java:
  Map<String, Integer> count = new HashMap<>();
  for (String w : words) count.put(w, count.getOrDefault(w, 0) + 1);

JavaScript (Odyssey):
  const count = new Map();
  for (const w of words) count.set(w, (count.get(w) ?? 0) + 1);

words = ["sun", "sea", "sun"] -> { sun: 2, sea: 1 } in both.`,
    },
    pitfalls: [
      'Using Stack (old, synchronised) or LinkedList where ArrayDeque is faster and simpler.',
      'Comparing Integer values from a collection with == instead of .equals, which only works for small values.',
    ],
    related: ['count-frequencies', 'two-sum', 'min-heap'],
  },
  {
    id: 'lesson-python-libraries-part-1',
    title: 'Python Libraries Part 1',
    catalogueIds: ['a015'],
    sheetPosition: 38,
    source: lessonCredit('Python Libraries Part 1', 38, 'https://takeuforward.org/learning/dsa/python-libraries-part-1'),
    summary:
      'Python\'s built-in types already cover much of DSA: list, tuple, dict, set and str, plus helpers like sorted, enumerate, zip, min, max and sum. Knowing their costs keeps Python solutions fast. Each is mapped to JavaScript for Odyssey\'s playground.',
    points: [
      'list append and pop from the end are O(1); insert or pop at the front is O(n).',
      'dict and set are hash based with O(1) average lookups, like JavaScript Map and Set; "x in a_list" is O(n) but "x in a_set" is O(1).',
      'sorted(iterable, key=..., reverse=...) returns a new sorted list in O(n log n); list.sort() sorts in place.',
      'enumerate gives index and value together, and zip walks two sequences side by side.',
    ],
    example: {
      title: 'First repeated value: list versus set',
      body: `Python:
  seen = set()
  for x in [5, 2, 7, 2, 9]:
      if x in seen:            # O(1) average
          print(x); break      # prints 2
      seen.add(x)

JavaScript (Odyssey):
  const seen = new Set();
  for (const x of [5, 2, 7, 2, 9]) {
    if (seen.has(x)) { console.log(x); break; }
    seen.add(x);
  }`,
    },
    pitfalls: [
      'Checking membership in a list inside a loop, which quietly makes the solution O(n²).',
      'Using a mutable list as a dict key; keys must be hashable, so use a tuple instead.',
    ],
    related: ['count-frequencies', 'two-sum'],
  },
  {
    id: 'lesson-python-libraries-part-2',
    title: 'Python Libraries Part 2',
    catalogueIds: ['a016'],
    sheetPosition: 39,
    source: lessonCredit('Python Libraries Part 2', 39, 'https://takeuforward.org/learning/dsa/python-libraries-part-2'),
    summary:
      'The standard library modules collections, heapq, bisect and itertools give Python ready-made tools for counting, queues, heaps, binary search and combinations. This lesson orients you to each and shows what you write by hand in JavaScript instead.',
    points: [
      'collections.Counter counts items, defaultdict supplies a default for missing keys, and deque gives O(1) appends and pops at both ends.',
      'heapq turns a list into a min-heap: heappush and heappop are O(log n); push negated values to simulate a max-heap.',
      'bisect_left and bisect_right are lower bound and upper bound on a sorted list, O(log n) each.',
      'itertools.permutations and combinations generate arrangements lazily, handy for checking small brute-force answers.',
    ],
    example: {
      title: 'Three smallest values with heapq',
      body: `Python:
  import heapq
  nums = [9, 4, 7, 1, 8]
  heapq.heapify(nums)                       # O(n)
  print([heapq.heappop(nums) for _ in range(3)])   # [1, 4, 7]

JavaScript has no heap module; in Odyssey you build one
(see the "Implement a min-heap" problem) or, for small
inputs, sort a copy:
  [9, 4, 7, 1, 8].slice().sort((a, b) => a - b).slice(0, 3); // [1, 4, 7]`,
    },
    pitfalls: [
      'Forgetting heapq is a min-heap only, and getting the smallest item when you wanted the largest.',
      'Using bisect on a list that is not sorted; the result is meaningless.',
    ],
    related: ['min-heap', 'lower-bound', 'upper-bound', 'count-frequencies'],
  },

  // ── Concept Basics ──────────────────────────────────────────────────────────────────────────
  {
    id: 'lesson-basic-maths',
    title: 'Basic Maths',
    catalogueIds: ['a017'],
    sheetPosition: 40,
    source: lessonCredit('Basic Maths', 40, 'https://takeuforward.org/learning/dsa/basic-maths'),
    summary:
      'Many beginner problems rest on a few number tricks: pulling digits off with % 10 and dividing by 10, finding divisors up to the square root, testing primes, and computing the greatest common divisor with Euclid\'s method. Each turns a slow brute force into a fast loop.',
    points: [
      'n % 10 gives the last digit and Math.floor(n / 10) removes it; repeat until n is 0 to visit every digit, which takes about log10(n) steps.',
      'Divisors come in pairs (d and n / d), so checking d from 1 up to the square root of n finds them all in O(√n).',
      'A number greater than 1 is prime if no d from 2 to √n divides it.',
      'Euclid: gcd(a, b) = gcd(b, a % b), stopping when b is 0; then lcm(a, b) = a / gcd(a, b) * b.',
    ],
    example: {
      title: 'Reverse 4072 and find gcd(84, 36)',
      body: `Reverse digits:
  let n = 4072, rev = 0;
  while (n > 0) { rev = rev * 10 + (n % 10); n = Math.floor(n / 10); }
  // n: 4072 -> 407 -> 40 -> 4 -> 0
  // rev:  2 ->  27 -> 270 -> 2704

Euclid:
  gcd(84, 36) -> gcd(36, 12) -> gcd(12, 0) -> 12
  lcm(84, 36) = 84 / 12 * 36 = 252`,
    },
    pitfalls: [
      'In JavaScript, n / 10 is a fraction; forgetting Math.floor (or Math.trunc for negatives) makes the digit loop wrong.',
      'Looping divisors all the way to n instead of √n, which times out on large inputs.',
    ],
    related: [
      'count-digits',
      'count-odd-digits',
      'reverse-number',
      'palindrome-number',
      'largest-digit',
      'armstrong-number',
      'factorial',
      'perfect-number',
      'check-prime',
      'count-primes',
      'gcd',
      'lcm',
      'divisors',
    ],
  },
  {
    id: 'lesson-basic-arrays',
    title: 'Basic Arrays',
    catalogueIds: ['a018'],
    sheetPosition: 41,
    source: lessonCredit(
      'Basic Arrays',
      41,
      'https://takeuforward.org/learning/dsa/basic-arrays-hashing-and-strings',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/arrays/array-basics',
    ),
    summary:
      'An array stores items side by side and lets you reach any of them by index in O(1). Most beginner array problems are one pass with a running value: a sum, a count, a best-so-far, or a check against the previous element.',
    points: [
      'Indices run from 0 to length - 1; reading a[length] is out of range (undefined in JavaScript).',
      'Access by index is O(1); inserting or deleting in the middle is O(n) because later items must shift.',
      'A single pass with one or two helper variables solves sum, count, maximum, minimum and "is it sorted" in O(n) time and O(1) space.',
      'Swapping two elements, a[i] and a[j], is the basic move behind reversing, rotating and sorting.',
    ],
    example: {
      title: 'Is the array sorted? A one-pass check',
      body: `a = [2, 5, 5, 9, 7]

  let sorted = true;
  for (let i = 1; i < a.length; i++) {
    if (a[i] < a[i - 1]) { sorted = false; break; }
  }

Dry run:
  i=1: 5 < 2? no
  i=2: 5 < 5? no
  i=3: 9 < 5? no
  i=4: 7 < 9? yes -> sorted = false`,
    },
    pitfalls: [
      'Starting a comparison loop at i = 0 and reading a[i - 1] = a[-1], which is undefined in JavaScript.',
      'Creating a copy of the array when the task can be done in place, doubling memory for no reason.',
    ],
    related: ['sum-array', 'count-odd-array', 'largest-element', 'linear-search', 'check-sorted', 'reverse-array'],
  },
  {
    id: 'lesson-basic-hashing',
    title: 'Basic Hashing',
    catalogueIds: ['a019'],
    sheetPosition: 42,
    source: lessonCredit(
      'Basic Hashing',
      42,
      'https://takeuforward.org/learning/dsa/basic-hashing',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/hashing/hashing-data-structures',
    ),
    summary:
      'Hashing means storing information under a key so you can look it up again in O(1) on average. The first use you meet is counting: build a frequency table once, and every "how many times does x appear?" question becomes instant instead of a fresh scan.',
    points: [
      'Precompute, then answer: one pass builds the count table, after which each query is a single lookup.',
      'When keys are small integers or lowercase letters, a plain array works as the table (index = key, or ch.charCodeAt(0) - 97 for letters).',
      'For large or arbitrary keys, use a hash map (Map in JavaScript); it handles any key without a giant array.',
      'A hash function maps a key to a bucket; two keys landing in the same bucket is a collision, which the map resolves for you at some cost.',
    ],
    example: {
      title: 'Frequency table for [3, 1, 3, 2, 3, 1]',
      body: `const freq = new Map();
for (const x of [3, 1, 3, 2, 3, 1]) freq.set(x, (freq.get(x) ?? 0) + 1);

After the pass:  3 -> 3,  1 -> 2,  2 -> 1
Query "how many 3s?"  freq.get(3)        -> 3
Query "how many 7s?"  freq.get(7) ?? 0   -> 0

Without hashing, each query rescans the array: Q queries cost O(Q * n).
With hashing: O(n) once, then O(1) per query.`,
    },
    pitfalls: [
      'Allocating an array indexed by value when values can be as large as 10^9; use a Map instead.',
      'Forgetting that a missing key returns undefined, so undefined + 1 becomes NaN.',
    ],
    related: ['count-frequencies', 'highest-occurring', 'second-highest-occurring', 'sum-high-low-frequency'],
  },
  {
    id: 'lesson-basic-string',
    title: 'Basic String',
    catalogueIds: ['a020'],
    sheetPosition: 43,
    source: lessonCredit(
      'Basic String',
      43,
      'https://takeuforward.org/learning/dsa/basic-string',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/hashing/string-introduction-vowels-consonants-search-frequency-reverse-and-case-conversion',
    ),
    summary:
      'A string is a sequence of characters you can read by index, much like an array. Beginner string work is about walking characters: classifying them (vowel, digit, letter case), counting them, reversing, and comparing two strings position by position.',
    points: [
      'In JavaScript, strings are immutable: s[0] = "x" does nothing, so build a new string or work on an array of characters and join it.',
      'Characters have numeric codes: s.charCodeAt(i) gives the code, and lowercase letters are 97 to 122, uppercase 65 to 90.',
      'Changing case is a fixed shift of 32 between the two ranges, which is what toUpperCase and toLowerCase do for plain letters.',
      'Two pointers from both ends (i at the start, j at the end) reverse a string or test a palindrome in one pass.',
    ],
    example: {
      title: 'Palindrome check on "level" and "lever"',
      body: `function isPal(s) {
  for (let i = 0, j = s.length - 1; i < j; i++, j--) {
    if (s[i] !== s[j]) return false;
  }
  return true;
}

"level": l=l, e=e, middle v -> true
"lever": l vs r differ at once -> false`,
    },
    pitfalls: [
      'Building a string with += inside a nested loop and creating many copies; collect parts in an array and join once.',
      'Forgetting that uppercase and lowercase letters are different characters unless you normalise case first.',
    ],
    related: [
      'reverse-string',
      'palindrome-check',
      'largest-odd-in-string',
      'longest-common-prefix',
      'isomorphic-strings',
      'rotate-string',
      'valid-anagram',
      'sort-chars-by-frequency',
    ],
  },

  // ── Basic Recursion ─────────────────────────────────────────────────────────────────────────
  {
    id: 'lesson-recursion-theory',
    title: 'Recursion Theory',
    catalogueIds: ['a049'],
    sheetPosition: 72,
    source: lessonCredit('Recursion Theory', 72, 'https://takeuforward.org/learning/dsa/recursion-theory'),
    summary:
      'Recursion is a function that solves a problem by calling itself on a smaller version of the same problem. It needs a base case that stops the calls and a recursive step that makes progress towards it. Every pending call waits on the call stack until the one below it returns.',
    points: [
      'Base case: the smallest input you can answer directly, without another call; without it the calls never end and the stack overflows.',
      'Recursive step: express the answer for n using the answer for a smaller input, such as n - 1.',
      'The call stack holds one frame per active call, so a recursion n levels deep uses O(n) extra space.',
      'Draw the recursion tree to see every call; the number of nodes in it is the time cost.',
    ],
    example: {
      title: 'Factorial of 4, call by call',
      body: `function fact(n) {
  if (n <= 1) return 1;        // base case
  return n * fact(n - 1);      // smaller problem
}

fact(4)
  = 4 * fact(3)
        = 3 * fact(2)
              = 2 * fact(1)
                    = 1            <- base case returns
              = 2 * 1 = 2
        = 3 * 2 = 6
  = 4 * 6 = 24

Four frames were on the stack at the deepest point.`,
    },
    pitfalls: [
      'A base case that the input never reaches (for example checking n === 0 when n can jump past it), causing infinite recursion.',
      'Forgetting to return the result of the recursive call, so the function returns undefined.',
    ],
    related: ['sum-first-n', 'factorial-ii', 'fibonacci', 'digital-root'],
  },
  {
    id: 'lesson-recursion-concepts-with-parameters',
    title: 'Recursion Concepts with Parameters',
    catalogueIds: ['a050'],
    sheetPosition: 73,
    source: lessonCredit(
      'Recursion Concepts with Parameters',
      73,
      'https://takeuforward.org/learning/dsa/recursion-concepts-with-parameters',
    ),
    summary:
      'There are two ways to carry an answer through recursion. In the parameterised style, the running result travels down as an argument and is ready at the base case. In the functional style, each call returns its part and the caller combines the results on the way back up.',
    points: [
      'Parameterised: f(i, acc) passes the partial answer acc forward; the base case simply reports acc.',
      'Functional: f(i) returns a value and the caller builds on it, as in return a[i] + f(i + 1).',
      'Recursion on arrays or strings usually moves an index (or two indices, left and right) instead of slicing, which would copy data each call.',
      'Work done before the recursive call happens on the way down; work done after it happens on the way back up, in reverse order.',
    ],
    example: {
      title: 'Sum of [4, 1, 6] in both styles',
      body: `// Parameterised: answer carried down
function sumP(a, i, acc) {
  if (i === a.length) return acc;
  return sumP(a, i + 1, acc + a[i]);
}
sumP([4, 1, 6], 0, 0): acc 0 -> 4 -> 5 -> 11

// Functional: answer built on the way back
function sumF(a, i) {
  if (i === a.length) return 0;
  return a[i] + sumF(a, i + 1);
}
sumF: 6 + 0 = 6, then 1 + 6 = 7, then 4 + 7 = 11`,
    },
    pitfalls: [
      'Using a.slice(1) to shrink the array each call, which turns an O(n) recursion into O(n²) time and memory.',
      'Mixing the two styles in one function, passing an accumulator and also adding to the returned value, which counts items twice.',
    ],
    related: [
      'sum-first-n',
      'factorial-ii',
      'sum-array-ii',
      'reverse-array-ii',
      'reverse-string-i',
      'string-palindrome',
      'check-sorted-ii',
      'check-prime-ii',
    ],
  },

  // ── Hashing ────────────────────────────────────────────────────────────────────────────────
  {
    id: 'lesson-basic-hashing-123',
    title: 'Basic Hashing',
    catalogueIds: ['a100'],
    sheetPosition: 123,
    source: lessonCredit(
      'Basic Hashing',
      123,
      'https://takeuforward.org/learning/dsa/basic-hashing',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/hashing/hashing-data-structures',
    ),
    summary:
      'Here hashing moves beyond counting into problem solving. The key move is "remember what you have seen": while scanning once, store values (or prefix sums) in a map so that a question about an earlier part of the array is answered in O(1) instead of by a second loop.',
    points: [
      'Complement lookup: to find two numbers adding to target, for each x ask whether target - x is already in the map.',
      'Prefix sums in a map turn "subarray with sum k" into "have I seen prefix - k before?", solving it in one pass.',
      'A set answers "does this value exist?" and lets you start counting runs only from values whose predecessor is missing.',
      'Hash maps cost O(1) on average but O(n) extra space; that trade (memory for speed) is the reason to use them.',
    ],
    example: {
      title: 'Two numbers that add to 10 in [3, 8, 4, 6]',
      body: `const seen = new Map();          // value -> index
for (let i = 0; i < a.length; i++) {
  const need = 10 - a[i];
  if (seen.has(need)) return [seen.get(need), i];
  seen.set(a[i], i);
}

i=0: x=3, need 7, not seen; store 3
i=1: x=8, need 2, not seen; store 8
i=2: x=4, need 6, not seen; store 4
i=3: x=6, need 4, seen at 2 -> answer [2, 3]

One pass, O(n), instead of checking all pairs in O(n^2).`,
    },
    pitfalls: [
      'Storing the current value before checking for its complement, so an element pairs with itself.',
      'For prefix-sum counting, forgetting to seed the map with prefix 0 seen once, which misses subarrays that start at index 0.',
    ],
    related: [
      'two-sum',
      'longest-consecutive',
      'longest-subarray-sum-k',
      'count-subarrays-sum-k',
      'majority-element',
      'three-sum',
      'four-sum',
      'largest-subarray-sum-0',
      'count-subarrays-xor-k',
      'majority-element-ii',
    ],
  },

  // ── Recursion: subsequences ─────────────────────────────────────────────────────────────────
  {
    id: 'lesson-learn-all-patterns-of-subsequences-theory',
    title: 'Learn All Patterns of Subsequences (Theory)',
    catalogueIds: ['a150'],
    sheetPosition: 173,
    source: lessonCredit(
      'Learn All Patterns of Subsequences (Theory)',
      173,
      'https://takeuforward.org/learning/dsa/learn-all-patterns-of-subsequences',
    ),
    summary:
      'A subsequence keeps some elements in their original order and drops the rest. Every element gives a yes or no choice, take it or skip it, so n elements give 2^n subsequences. One recursive template, pick or not pick, generates them all, and small changes turn it into "find one", "count them" or "find those with sum k".',
    points: [
      'Template: at index i, first include a[i] and recurse to i + 1, then exclude it and recurse to i + 1; at i === n you have one complete subsequence.',
      'Print all: record the current list at the base case. Undo the include (pop) before trying the exclude branch.',
      'Find any one: make the function return true when it succeeds and stop exploring as soon as a call returns true.',
      'Count: return 1 at a valid base case and 0 otherwise, and return the sum of both branches.',
      'The full tree has 2^n leaves, so time is O(2^n) and the stack depth is O(n).',
    ],
    example: {
      title: 'Subsequences of [1, 2, 4] with sum 5',
      body: `function count(i, sum) {
  if (i === a.length) return sum === 5 ? 1 : 0;
  return count(i + 1, sum + a[i])   // pick a[i]
       + count(i + 1, sum);         // skip a[i]
}

Tree (pick left, skip right), sums at the leaves:
  [1,2,4]=7  [1,2]=3  [1,4]=5 *  [1]=1
  [2,4]=6    [2]=2    [4]=4      []=0
count(0, 0) -> 1   (only [1, 4])`,
    },
    pitfalls: [
      'Forgetting to pop the element after the pick branch, so it leaks into the skip branch and later subsequences.',
      'Pruning on "sum > k" when the array can contain negative numbers; the sum might come back down.',
    ],
    related: ['subsets'],
  },

  // ── Linked List ────────────────────────────────────────────────────────────────────────────
  {
    id: 'lesson-introduction-to-singly-linkedlist',
    title: 'Introduction to Singly LinkedList',
    catalogueIds: ['a167'],
    sheetPosition: 190,
    source: lessonCredit(
      'Introduction to Singly LinkedList',
      190,
      'https://takeuforward.org/learning/dsa/introduction-to-singly-linkedlist',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/linked-lists/singly-linked-list',
    ),
    summary:
      'A singly linked list is a chain of nodes, each holding a value and a pointer to the next node. The list is known only by its head; the last node points to null. Unlike an array, nodes need not sit together in memory, so growing is cheap but reaching the k-th item means walking k steps.',
    points: [
      'A node is an object with two fields: val and next. In JavaScript: { val: 5, next: null }.',
      'Traversal starts at head and follows next until it reaches null; this is O(n).',
      'Access by position is O(n) (no indexing), but inserting or removing at a known node is O(1) once you hold the node before it.',
      'Converting an array to a list: create the head from a[0], then keep a tail pointer and attach each new node to tail.next.',
    ],
    example: {
      title: 'Build 7 -> 3 -> 9 and count it',
      body: `function fromArray(a) {
  if (a.length === 0) return null;
  const head = { val: a[0], next: null };
  let tail = head;
  for (let i = 1; i < a.length; i++) {
    tail.next = { val: a[i], next: null };
    tail = tail.next;
  }
  return head;
}

let len = 0;
for (let cur = fromArray([7, 3, 9]); cur !== null; cur = cur.next) len++;
// cur visits 7, 3, 9, then null -> len = 3`,
    },
    pitfalls: [
      'Moving head itself during traversal and losing the start of the list; walk with a separate cur pointer.',
      'Reading cur.next.val without checking that cur.next is not null.',
    ],
    related: ['reverse-list'],
  },
  {
    id: 'lesson-deletion-in-linked-list',
    title: 'Deletion in Linked List',
    catalogueIds: ['a169'],
    sheetPosition: 192,
    source: lessonCredit('Deletion in Linked List', 192, 'https://takeuforward.org/learning/dsa/deletion-in-linked-list'),
    summary:
      'Deleting from a singly linked list means making the node before the target skip over it. Removing the head is a special case (the head itself moves). For any other position you walk to the node just before the target and rewire its next pointer.',
    points: [
      'Delete head: head = head.next. O(1).',
      'Delete tail: walk until cur.next.next is null, then set cur.next = null. O(n), because you need the second-to-last node.',
      'Delete the k-th node (1-based): if k is 1 delete the head; otherwise stop at node k - 1 and set prev.next = prev.next.next.',
      'Delete by value: the same idea, but stop at the node whose next holds the value.',
      'In JavaScript the skipped node is freed by the garbage collector once nothing points to it; in C++ you must delete it yourself.',
    ],
    example: {
      title: 'Delete the 3rd node from 4 -> 8 -> 15 -> 16',
      body: `function deleteKth(head, k) {
  if (head === null) return null;
  if (k === 1) return head.next;
  let prev = head;
  for (let i = 1; i < k - 1 && prev.next !== null; i++) prev = prev.next;
  if (prev.next !== null) prev.next = prev.next.next;
  return head;
}

k = 3: prev starts at 4 (node 1), moves once to 8 (node 2).
prev.next is 15; set 8.next = 16.
Result: 4 -> 8 -> 16`,
    },
    pitfalls: [
      'Not handling the empty list or a single-node list, then crashing on head.next.next.',
      'Forgetting to return the new head when the head itself was deleted.',
    ],
    related: [],
  },
  {
    id: 'lesson-insertion-in-linked-list',
    title: 'Insertion in Linked List',
    catalogueIds: ['a170'],
    sheetPosition: 193,
    source: lessonCredit('Insertion in Linked List', 193, 'https://takeuforward.org/learning/dsa/insertion-in-linked-list'),
    summary:
      'Inserting into a singly linked list means creating a node and splicing it between two neighbours with two pointer updates, in the right order. At the head it is O(1); anywhere else you first walk to the node that will sit just before the new one.',
    points: [
      'Insert at head: newNode.next = head, then head = newNode. O(1).',
      'Insert at tail: walk to the last node (whose next is null) and set last.next = newNode. O(n) unless you keep a tail pointer.',
      'Insert at position k: stop at node k - 1, then set newNode.next = prev.next first, and prev.next = newNode second.',
      'Inserting before a given value works the same way: stop at the node whose next holds that value.',
    ],
    example: {
      title: 'Insert 5 at position 2 in 1 -> 9 -> 12',
      body: `function insertAt(head, k, val) {
  if (k === 1) return { val, next: head };
  let prev = head;
  for (let i = 1; i < k - 1 && prev !== null; i++) prev = prev.next;
  if (prev === null) return head;            // position too far
  prev.next = { val, next: prev.next };      // link new node first
  return head;
}

k = 2: prev stays at 1.
new node 5 points to 9, then 1 points to 5.
Result: 1 -> 5 -> 9 -> 12`,
    },
    pitfalls: [
      'Setting prev.next = newNode before newNode.next = prev.next, which loses the rest of the list.',
      'Not returning the new head after inserting at position 1.',
    ],
    related: [],
  },
  {
    id: 'lesson-introduction-to-doubly-ll',
    title: 'Introduction to Doubly LL',
    catalogueIds: ['a181'],
    sheetPosition: 204,
    source: lessonCredit(
      'Introduction to Doubly LL',
      204,
      'https://takeuforward.org/learning/dsa/introduction-to-doubly-ll',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/linked-lists/doubly-linked-list',
    ),
    summary:
      'A doubly linked list gives every node two pointers: next to the following node and prev to the one before. You can walk both ways and remove a node when you hold only that node, at the cost of one extra pointer per node and more links to keep in sync.',
    points: [
      'Node shape: { val, prev, next }. The head has prev = null and the tail has next = null.',
      'Building from an array: each new node gets prev = tail, then tail.next = newNode, then tail moves forward.',
      'Every change must update links in both directions, or forward and backward walks will disagree.',
      'Browser history and LRU caches use doubly linked lists because moving or removing a known node is O(1).',
    ],
    example: {
      title: 'Build 2 <-> 6 <-> 1 from an array',
      body: `function fromArray(a) {
  if (a.length === 0) return null;
  const head = { val: a[0], prev: null, next: null };
  let tail = head;
  for (let i = 1; i < a.length; i++) {
    const node = { val: a[i], prev: tail, next: null };
    tail.next = node;
    tail = node;
  }
  return head;
}

Forward walk:  2 -> 6 -> 1
Backward walk from tail: 1 -> 6 -> 2  (via prev)`,
    },
    pitfalls: [
      'Setting next but forgetting prev, so walking backwards skips or loops.',
      'Assuming head.prev or tail.next exist; both are null at the ends.',
    ],
    related: [],
  },
  {
    id: 'lesson-deletion-in-doubly-ll',
    title: 'Deletion in Doubly LL',
    catalogueIds: ['a182'],
    sheetPosition: 205,
    source: lessonCredit('Deletion in Doubly LL', 205, 'https://takeuforward.org/learning/dsa/deletion-in-doubly-ll'),
    summary:
      'In a doubly linked list a node can be removed by joining its two neighbours to each other: back.next = front and front.prev = back. The head and tail are special because one neighbour is missing, and a single-node list has neither.',
    points: [
      'Delete head: head = head.next, then if the new head exists set head.prev = null.',
      'Delete tail: tail = tail.prev, then if it exists set tail.next = null. O(1) if you have a tail pointer, unlike a singly linked list.',
      'Delete a middle node: back = node.prev, front = node.next, then back.next = front and front.prev = back.',
      'Clearing the removed node\'s own prev and next is good hygiene so stale links are not followed by mistake.',
    ],
    example: {
      title: 'Remove 6 from 2 <-> 6 <-> 1',
      body: `node = 6, back = 2, front = 1

  back.next = front;    // 2 -> 1
  front.prev = back;    // 1 <- 2
  node.prev = node.next = null;

Before: 2 <-> 6 <-> 1
After:  2 <-> 1

General case with guards:
  if (back === null) head = front;   else back.next = front;
  if (front !== null) front.prev = back;`,
    },
    pitfalls: [
      'Updating only one direction, leaving front.prev still pointing at the deleted node.',
      'Not handling the list with one node, where deleting leaves head as null.',
    ],
    related: [],
  },
  {
    id: 'lesson-insertion-in-dll',
    title: 'Insertion in DLL',
    catalogueIds: ['a183'],
    sheetPosition: 206,
    source: lessonCredit('Insertion in DLL', 206, 'https://takeuforward.org/learning/dsa/insertion-in-dll'),
    summary:
      'Inserting into a doubly linked list sets four links: the new node\'s prev and next, plus the neighbours\' next and prev. Once you hold the node to insert before or after, it is O(1). The ends need guards because one neighbour is null.',
    points: [
      'Insert before head: newNode.next = head, head.prev = newNode, head = newNode.',
      'Insert after tail: newNode.prev = tail, tail.next = newNode, tail = newNode.',
      'Insert before a node x: back = x.prev; newNode.prev = back, newNode.next = x; then back.next = newNode (or head = newNode if back is null) and x.prev = newNode.',
      'Set the new node\'s own links first; then neighbours can be rewired without losing anything.',
    ],
    example: {
      title: 'Insert 4 before 9 in 3 <-> 9 <-> 5',
      body: `x = 9, back = 3
node = { val: 4, prev: back, next: x }

  back.next = node;   // 3 -> 4
  x.prev = node;      // 4 <- 9

Result: 3 <-> 4 <-> 9 <-> 5
Check both ways:
  forward  3, 4, 9, 5
  backward 5, 9, 4, 3`,
    },
    pitfalls: [
      'Forgetting one of the four link updates; the list then looks right forward but wrong backward.',
      'Inserting before the head without moving head to the new node.',
    ],
    related: [],
  },

  // ── Bit Manipulation ───────────────────────────────────────────────────────────────────────
  {
    id: 'lesson-introduction-to-bits-and-tricks',
    title: 'Introduction to Bits and Tricks',
    catalogueIds: ['a217'],
    sheetPosition: 239,
    source: lessonCredit(
      'Introduction to Bits and Tricks',
      239,
      'https://takeuforward.org/learning/dsa/introduction-to-bits-and-tricks',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/programming-fundamentals/bit-basics-and-operators',
    ),
    summary:
      'Computers store integers in binary, and bitwise operators work on those bits directly. A handful of tricks (test, set, clear or flip bit i, spot a power of two, cancel pairs with XOR) make some problems O(1) per step and use almost no memory.',
    points: [
      'Operators: & (both 1), | (either 1), ^ (different), ~ (flip all), << (shift left, multiply by 2), >> (shift right, divide by 2).',
      'Bit i of n is set when (n >> i) & 1 is 1; set it with n | (1 << i), clear it with n & ~(1 << i), flip it with n ^ (1 << i).',
      'n & (n - 1) removes the lowest set bit, so n > 0 is a power of two exactly when n & (n - 1) is 0.',
      'XOR facts: x ^ x = 0 and x ^ 0 = x, so XOR-ing a list where every value appears twice except one leaves that one.',
      'Negative numbers use two\'s complement: -n equals ~n + 1. In JavaScript, bitwise operators work on 32-bit signed integers.',
    ],
    example: {
      title: 'Bits of 12 and a few tricks',
      body: `12 in binary: 1100

(12 >> 2) & 1     -> 1      bit 2 is set
12 | (1 << 0)     -> 1101 = 13
12 & ~(1 << 3)    -> 0100 = 4
12 & 11           -> 1100 & 1011 = 1000 = 8   (lowest set bit removed)
16 & 15           -> 0                         (16 is a power of two)

XOR to find the lone value:
  5 ^ 3 ^ 5 ^ 7 ^ 3 = (5^5) ^ (3^3) ^ 7 = 7`,
    },
    pitfalls: [
      'Forgetting operator precedence: n & 1 === 0 parses as n & (1 === 0); write (n & 1) === 0.',
      'Using bitwise operators on numbers beyond 32 bits in JavaScript, which silently truncates them; use BigInt for wider values.',
    ],
    related: ['single-number'],
  },

  // ── Sliding Window / 2 Pointer ─────────────────────────────────────────────────────────────
  {
    id: 'lesson-sliding-window-theory',
    title: 'Theory',
    catalogueIds: ['a245'],
    sheetPosition: 267,
    source: lessonCredit(
      'Theory',
      267,
      'https://takeuforward.org/learning/dsa/theory',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/sliding-window-and-two-pointers/template-mental-model',
    ),
    summary:
      'Sliding window and two pointers replace "check every subarray" (O(n²) or worse) with two indices that only move forward. The window [l, r] grows by moving r and shrinks by moving l; because each index moves at most n times, the whole scan is O(n).',
    points: [
      'Constant window: the size k is fixed. Add the element entering on the right, remove the one leaving on the left, and update the answer.',
      'Variable window (longest valid): expand r every step; while the window breaks the rule, move l forward; then record r - l + 1.',
      'Counting subarrays with a condition is often "at most k" minus "at most k - 1", each solved with a variable window.',
      'The window method needs a rule that stays broken as the window grows (for example a count of zeros); with negative numbers a sum rule does not have this property, so use prefix sums instead.',
    ],
    example: {
      title: 'Longest run of 1s with at most one 0 flipped, in [1, 0, 1, 1, 0, 1]',
      body: `let l = 0, zeros = 0, best = 0;
for (let r = 0; r < a.length; r++) {
  if (a[r] === 0) zeros++;
  while (zeros > 1) { if (a[l] === 0) zeros--; l++; }
  best = Math.max(best, r - l + 1);
}

r=0 [1]            zeros 0 best 1
r=1 [1,0]          zeros 1 best 2
r=3 [1,0,1,1]      zeros 1 best 4
r=4 add 0 -> zeros 2, shrink l to 2 -> [1,1,0]
r=5 [1,1,0,1]      best 4
Answer: 4`,
    },
    pitfalls: [
      'Using a sliding window on sums when the array has negative numbers; shrinking no longer guarantees the sum drops.',
      'Recording the answer before the window is valid again, which reports a window that breaks the rule.',
    ],
    related: ['max-ones-k-flips', 'max-consecutive-ones', 'three-sum', 'remove-duplicates-sorted'],
  },

  // ── Stack / Queues ─────────────────────────────────────────────────────────────────────────
  {
    id: 'lesson-implementation-using-different-ds',
    title: 'Implementation using different DS',
    catalogueIds: ['a258'],
    sheetPosition: 280,
    source: lessonCredit(
      'Implementation using different DS',
      280,
      'https://takeuforward.org/learning/dsa/implementation-using-different-ds',
    ),
    summary:
      'A stack is last in, first out (like a pile of plates); a queue is first in, first out (like a ticket line). Both can be built on an array or a linked list, and each can even be built from the other. This lesson shows how the operations stay O(1) in each build.',
    points: [
      'Stack on an array: push adds at the end, pop removes from the end, top reads the end. All O(1).',
      'Queue on an array: keep a front index and a rear index; to reuse space, wrap both with % capacity (a circular buffer).',
      'On a linked list, a stack pushes and pops at the head; a queue adds at the tail and removes at the head, keeping both pointers.',
      'Stack using queues: after pushing x, rotate the older items behind it so x is at the front. Queue using two stacks: push into an in-stack, and pop from an out-stack, refilling it from the in-stack only when empty (amortised O(1)).',
    ],
    example: {
      title: 'A queue from two stacks',
      body: `const inS = [], outS = [];
function push(x) { inS.push(x); }
function pop() {
  if (outS.length === 0) while (inS.length) outS.push(inS.pop());
  return outS.pop();
}

push 1, push 2, push 3   inS [1,2,3]  outS []
pop -> move all          inS []       outS [3,2,1] -> returns 1
push 4                   inS [4]      outS [3,2]
pop                      returns 2 (outS not empty, no move)`,
    },
    pitfalls: [
      'Using array.shift() as a queue pop in JavaScript; it is O(n) because every element moves.',
      'Popping or reading the top of an empty stack without checking first.',
    ],
    related: ['next-greater'],
  },

  // ── Binary Trees ───────────────────────────────────────────────────────────────────────────
  {
    id: 'lesson-binary-tree-introduction',
    title: 'Introduction',
    catalogueIds: ['a289'],
    sheetPosition: 311,
    source: lessonCredit(
      'Introduction',
      311,
      'https://takeuforward.org/learning/dsa/introduction-',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/trees/binary-tree-data-structure',
    ),
    summary:
      'A binary tree is a set of nodes where each node has at most two children, left and right, and one node, the root, has no parent. Trees model hierarchies, and most tree problems are solved by visiting nodes in a chosen order: depth first (preorder, inorder, postorder) or level by level.',
    points: [
      'Words: root (top), leaf (no children), parent and child, subtree, depth (edges from the root) and height (longest path down to a leaf).',
      'Kinds: full (every node has 0 or 2 children), complete (every level filled except possibly the last, which fills from the left), perfect (all leaves at the same depth), balanced (heights of left and right differ by at most 1 everywhere).',
      'Preorder visits node, left, right; inorder visits left, node, right; postorder visits left, right, node.',
      'Level order uses a queue: take a node out, record it, put its children in.',
      'A tree with n nodes has n - 1 edges; a perfect tree of height h has 2^(h+1) - 1 nodes.',
    ],
    example: {
      title: 'Three orders on a five-node tree',
      body: `        1
       / \\
      2   3
     / \\
    4   5

function preorder(node, out) {
  if (node === null) return;
  out.push(node.val);
  preorder(node.left, out);
  preorder(node.right, out);
}

preorder:  1 2 4 5 3
inorder:   4 2 5 1 3
postorder: 4 5 2 3 1
level:     1 | 2 3 | 4 5`,
    },
    pitfalls: [
      'Forgetting the null check at the top of a recursive traversal and crashing at a leaf\'s missing child.',
      'Mixing up depth (counted from the root) and height (counted from the leaves).',
    ],
    related: ['level-order'],
  },

  // ── Binary Search Trees ────────────────────────────────────────────────────────────────────
  {
    id: 'lesson-introduction-to-bst',
    title: 'Introduction to BST',
    catalogueIds: ['a321'],
    sheetPosition: 343,
    source: lessonCredit(
      'Introduction to BST',
      343,
      'https://takeuforward.org/learning/dsa/introduction-to-bst',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/binary-search-trees/binary-search-tree',
    ),
    summary:
      'A binary search tree is a binary tree with an ordering rule: every value in a node\'s left subtree is smaller than the node and every value in its right subtree is larger. That rule lets search, insert and delete discard half of a balanced tree at each step, giving O(log n) instead of O(n).',
    points: [
      'The rule applies to whole subtrees, not just direct children: a value deep in the left subtree must still be smaller than the root.',
      'Search: compare with the current node and go left if smaller, right if larger; stop at a match or at null.',
      'An inorder traversal of a BST lists the values in sorted order.',
      'Cost depends on height: O(log n) when balanced, but O(n) when values are inserted in sorted order and the tree becomes a chain.',
    ],
    example: {
      title: 'Search for 13 in a BST',
      body: `          20
         /  \\
       10    30
      /  \\
     5    13

function search(node, x) {
  while (node !== null && node.val !== x)
    node = x < node.val ? node.left : node.right;
  return node;
}

13 < 20 -> go left to 10
13 > 10 -> go right to 13 -> found (3 comparisons)
inorder: 5 10 13 20 30  (sorted)`,
    },
    pitfalls: [
      'Checking only that left.val < node.val < right.val at each node, which misses violations deeper in a subtree.',
      'Assuming O(log n) without a balanced tree; a sorted insertion order makes a BST no better than a list.',
    ],
    related: [],
  },

  // ── Heaps ──────────────────────────────────────────────────────────────────────────────────
  {
    id: 'lesson-heaps-theory-video',
    title: 'Heaps (Theory Video)',
    catalogueIds: ['a336'],
    sheetPosition: 358,
    source: lessonCredit(
      'Heaps (Theory Video)',
      358,
      'https://takeuforward.org/learning/dsa/heaps-theory',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/heaps-and-priority-queues/introduction-to-heap',
    ),
    summary:
      'A heap is a complete binary tree stored in an array where every parent is no larger than its children (min-heap) or no smaller (max-heap). The best item is always at index 0, and adding or removing an item costs O(log n), which makes heaps the engine behind priority queues.',
    points: [
      'Array layout: for index i, the children are at 2i + 1 and 2i + 2, and the parent is at Math.floor((i - 1) / 2).',
      'Insert: put the item at the end, then sift it up, swapping with its parent while it is smaller (in a min-heap).',
      'Remove the minimum: move the last item to index 0, then sift it down, swapping with the smaller child while that child is smaller.',
      'Building a heap from an array by sifting down from the last parent to the root takes O(n), faster than n separate inserts.',
    ],
    example: {
      title: 'Insert 2 into the min-heap [3, 5, 8, 9]',
      body: `Array: [3, 5, 8, 9]     tree:     3
                                  / \\
                                 5   8
                                /
                               9
Push 2 at index 4: [3, 5, 8, 9, 2]
  parent of 4 is 1 (value 5): 2 < 5, swap -> [3, 2, 8, 9, 5]
  parent of 1 is 0 (value 3): 2 < 3, swap -> [2, 3, 8, 9, 5]
  index 0: stop.
Minimum is now heap[0] = 2. Two swaps = O(log n).`,
    },
    pitfalls: [
      'Thinking a heap is fully sorted; only the parent-child order holds, so heap[1] is not necessarily the second smallest overall.',
      'Off-by-one parent or child formulas when switching between 0-based and 1-based arrays.',
    ],
    related: ['min-heap'],
  },

  // ── Graphs ─────────────────────────────────────────────────────────────────────────────────
  {
    id: 'lesson-introduction-to-graph',
    title: 'Introduction to Graph',
    catalogueIds: ['a356'],
    sheetPosition: 378,
    source: lessonCredit(
      'Introduction to Graph',
      378,
      'https://takeuforward.org/learning/dsa/introduction-to-graph',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/graphs/introduction-to-graph',
    ),
    summary:
      'A graph is a set of nodes (vertices) joined by edges. Edges may have a direction and a weight. Graphs model roads, networks and dependencies, and are stored either as an adjacency matrix or, more commonly, as an adjacency list that holds each node\'s neighbours.',
    points: [
      'Undirected edges go both ways; directed edges go one way. A weighted edge carries a cost such as a distance.',
      'Degree is the number of edges at a node; in an undirected graph the degrees add up to twice the number of edges.',
      'Adjacency matrix: an n by n table, O(n²) space, O(1) edge check. Adjacency list: each node keeps its neighbours, O(n + m) space for m edges.',
      'A graph can have several connected components; to visit all of them, start a traversal from every node not yet visited.',
      'Breadth first search explores by distance using a queue; depth first search goes deep using recursion or a stack.',
    ],
    example: {
      title: 'Adjacency list and BFS from node 0',
      body: `Edges (undirected): 0-1, 0-2, 1-3, 2-3, 4-5

const adj = Array.from({ length: 6 }, () => []);
for (const [u, v] of edges) { adj[u].push(v); adj[v].push(u); }
// adj: 0:[1,2] 1:[0,3] 2:[0,3] 3:[1,2] 4:[5] 5:[4]

BFS from 0 with a queue:
  queue [0]   visit 0, add 1, 2
  queue [1,2] visit 1, add 3
  queue [2,3] visit 2 (3 already seen)
  queue [3]   visit 3
Order: 0 1 2 3. Nodes 4 and 5 form a second component.`,
    },
    pitfalls: [
      'Adding an undirected edge in only one direction, so some nodes cannot be reached.',
      'Marking a node visited when it is taken out of the queue instead of when it is added, which lets it enter the queue many times.',
    ],
    related: ['islands', 'dijkstra', 'dsu'],
  },
  {
    id: 'lesson-mst-theory',
    title: 'MST theory',
    catalogueIds: ['a391'],
    sheetPosition: 413,
    source: lessonCredit('MST theory', 413, 'https://takeuforward.org/learning/dsa/mst-theory'),
    summary:
      'A spanning tree of a connected, undirected graph picks edges that link all n nodes with no cycle, so it has exactly n - 1 edges. A minimum spanning tree is the one with the smallest total weight. Prim\'s and Kruskal\'s algorithms both build it greedily.',
    points: [
      'Any spanning tree has n - 1 edges; adding one more always creates a cycle, removing one always disconnects it.',
      'Kruskal: sort edges by weight and take each one whose ends are in different components, checked with a disjoint set (union-find). O(m log m).',
      'Prim: grow one tree from a start node, always adding the cheapest edge that reaches a new node, using a min-heap. O(m log n).',
      'Both work because the cheapest edge crossing any split of the nodes into two groups is always safe to include.',
    ],
    example: {
      title: 'Kruskal on four nodes',
      body: `Edges by weight: (A-B 1) (B-C 2) (A-C 3) (C-D 4) (B-D 5)

take A-B 1   components {A,B} {C} {D}
take B-C 2   components {A,B,C} {D}
skip A-C 3   A and C already joined (would make a cycle)
take C-D 4   components {A,B,C,D}  -> 3 edges = n - 1, stop

MST weight = 1 + 2 + 4 = 7`,
    },
    pitfalls: [
      'Applying MST algorithms to a directed graph; they assume undirected edges.',
      'Confusing an MST with shortest paths: the MST minimises total edge weight, not the distance between two particular nodes.',
    ],
    related: ['dsu'],
  },

  // ── Dynamic Programming ────────────────────────────────────────────────────────────────────
  {
    id: 'lesson-introduction-to-dp',
    title: 'Introduction to DP',
    catalogueIds: ['a402'],
    sheetPosition: 424,
    source: lessonCredit(
      'Introduction to DP',
      424,
      'https://takeuforward.org/learning/dsa/introduction-to-dp',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/dynamic-programming/dynamic-programming-memoization-tabulation',
    ),
    summary:
      'Dynamic programming speeds up a recursion whose calls repeat the same smaller problems. Store each sub-answer the first time it is computed and reuse it. Done top-down with a cache it is memoization; done bottom-up with a table it is tabulation; often the table can then shrink to a few variables.',
    points: [
      'DP fits when there are overlapping subproblems (the same call appears many times) and the answer is built from answers to smaller inputs.',
      'Memoization: write the plain recursion, then check a cache before computing and save the result after. Time becomes the number of distinct states times the work per state.',
      'Tabulation: fill dp[0], dp[1], ... in order from the base cases up, with no recursion and no stack-depth limit.',
      'Space optimisation: if dp[i] only needs the last two entries, keep just two variables instead of the whole array.',
    ],
    example: {
      title: 'Fibonacci three ways, n = 6',
      body: `Plain recursion: fib(6) calls fib(4) twice, fib(3) three times... O(2^n).

Memoization:
  const memo = new Map();
  function fib(n) {
    if (n <= 1) return n;
    if (memo.has(n)) return memo.get(n);
    const v = fib(n - 1) + fib(n - 2);
    memo.set(n, v);
    return v;
  }

Tabulation:  dp = [0, 1, 1, 2, 3, 5, 8]  -> fib(6) = 8
Two variables: prev2 = 0, prev = 1; repeat n - 1 times:
  cur = prev + prev2; prev2 = prev; prev = cur`,
    },
    pitfalls: [
      'Caching under a key that leaves out part of the state (for example only the index when the remaining capacity also matters), which returns wrong answers.',
      'Filling the table in an order where dp[i] reads entries that have not been computed yet.',
    ],
    related: ['climbing-stairs', 'fibonacci', 'lcs'],
  },

  // ── Tries ──────────────────────────────────────────────────────────────────────────────────
  {
    id: 'lesson-bit-prerequisites-for-trie-problems',
    title: 'Bit PreRequisites for TRIE Problems',
    catalogueIds: ['a455'],
    sheetPosition: 477,
    source: lessonCredit(
      'Bit PreRequisites for TRIE Problems',
      477,
      'https://takeuforward.org/learning/dsa/bit-prerequisites-for-trie-problems',
    ),
    summary:
      'Some trie problems store numbers instead of words: each number becomes a path of bits from the most significant bit down. This lesson covers the bit skills that requires: reading bit i, walking bits from high to low with a fixed width, and why XOR is maximised by choosing opposite bits as high up as possible.',
    points: [
      'Fix a width (for example 31 bits for non-negative 32-bit integers) and visit bits from i = 30 down to 0, so every number has a path of the same length.',
      'Bit i of n is (n >> i) & 1; it is the child (0 or 1) to follow at depth 30 - i in a bit trie.',
      'XOR of two bits is 1 when they differ, so to maximise x ^ y you want y\'s bit to be the opposite of x\'s at each position, starting from the top.',
      'A higher bit outweighs all lower bits combined (2^i > 2^i - 1), which is why the greedy choice from the top is correct.',
      'Setting bit i in a growing answer is ans | (1 << i).',
    ],
    example: {
      title: 'Best XOR partner for 5 among {3, 10, 6} with 4 bits',
      body: `x = 5  = 0101
3      = 0011   5 ^ 3  = 0110 = 6
10     = 1010   5 ^ 10 = 1111 = 15
6      = 0110   5 ^ 6  = 0011 = 3

Greedy walk, bits 3 down to 0, preferring the opposite of x:
  bit 3: x has 0, want 1 -> only 10 has it, take 1  ans = 1000
  bit 2: x has 1, want 0 -> 10 has 0                  ans = 1100
  bit 1: x has 0, want 1 -> 10 has 1                  ans = 1110
  bit 0: x has 1, want 0 -> 10 has 0                  ans = 1111 = 15
A bit trie does this walk in O(bits) per query.`,
    },
    pitfalls: [
      'Walking bits from low to high; the greedy choice only works from the most significant bit down.',
      'Using different widths for different numbers, so their paths in the trie do not line up.',
    ],
    related: ['trie', 'single-number'],
  },

  // ── Strings (Advanced Algo) ────────────────────────────────────────────────────────────────
  {
    id: 'lesson-hashing-in-strings-theory',
    title: 'Hashing In Strings | Theory',
    catalogueIds: ['a466'],
    sheetPosition: 487,
    source: lessonCredit(
      'Hashing In Strings | Theory',
      487,
      'https://takeuforward.org/learning/dsa/hashing-in-strings-theory',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/hashing/string-hashing-rolling-hash',
    ),
    summary:
      'String hashing turns a string into a number so two strings can be compared in O(1) instead of character by character. A polynomial hash treats characters as digits in a base, taken modulo a large prime. With prefix hashes, the hash of any substring comes out in O(1), and a rolling hash slides a window across a text cheaply.',
    points: [
      'Polynomial hash: h = (c0 * B^(k-1) + c1 * B^(k-2) + ... + c(k-1)) mod M, with B a base such as 31 and M a large prime.',
      'Prefix hashes: pre[i + 1] = (pre[i] * B + code(s[i])) mod M. Then hash(l..r) = (pre[r + 1] - pre[l] * B^(r-l+1)) mod M, adjusted to be non-negative.',
      'Rolling a window of length k: remove the leftmost character\'s contribution, multiply by B, add the new character.',
      'Different strings can share a hash (a collision); confirm a match by comparing characters, or use two different moduli.',
      'Map characters to 1..26 rather than 0..25, so that "a" and "aa" do not both hash to 0.',
    ],
    example: {
      title: 'Find "ab" in "cabab" with a rolling hash (B = 31, M = 1e9 + 7)',
      body: `code: a = 1, b = 2, c = 3
pattern "ab": 1 * 31 + 2 = 33

windows of length 2 in "cabab":
  "ca": 3 * 31 + 1 = 94
  roll to "ab": (94 - 3 * 31) * 31 + 2 = 1 * 31 + 2 = 33   match at 1
  roll to "ba": (33 - 1 * 31) * 31 + 1 = 2 * 31 + 1 = 63
  roll to "ab": (63 - 2 * 31) * 31 + 2 = 33                 match at 3

Each roll is O(1), so the search is O(n + m) on average.
(Values here are below M, so no modulo was needed.)`,
    },
    pitfalls: [
      'In JavaScript, multiplying two numbers near 1e9 exceeds 2^53 and loses precision; use BigInt or a smaller modulus with care.',
      'Forgetting to add M before taking % after a subtraction, which leaves a negative hash.',
    ],
    related: ['kmp-lps'],
  },
];
