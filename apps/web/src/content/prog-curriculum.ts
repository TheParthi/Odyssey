import type {
  Curriculum,
  Exercise,
  Lesson,
  Tagged,
  Unit,
  WriteProgramExercise,
} from '@odyssey/contracts';
import type { TestCase } from '@odyssey/engine-prog';
import { curated } from '@odyssey/provenance';

/**
 * The Programming Foundations curriculum (M01), in **Ody**.
 *
 * Ody is Odyssey's own teaching language. Its syntax is Python-shaped so a beginner spends
 * their attention on ideas rather than punctuation, but the product never calls it Python and
 * the Run panel names the language and version on every result. Claiming to run Python and
 * then running a subset is exactly the dishonesty this product exists against.
 *
 * Every output printed in prose below was produced by running the program through the real
 * interpreter, and `prog-answer-keys.test.ts` re-runs each one on every test run.
 */

const AUTHOR = curated(null, 'docs/content/prog', null) as Extract<
  Tagged<null>,
  { provenance: 'curated' }
>;

const MEASURED = 'measured from ody@1 and pinned by prog-answer-keys.test.ts';

export type ProgExercise = Exercise | WriteProgramExercise;
type ProgLesson = Lesson<ProgExercise>;

/** A case the Ody harness runs. Typed here so an authoring mistake is a compile error. */
const cases = (list: ReadonlyArray<TestCase>): ReadonlyArray<unknown> => list;

/* ------------------------------------------------------------------ Unit 1 */

const values: ProgLesson = {
  id: 'prog-01-values',
  title: 'Values, names and printing',
  objective:
    'Store a value under a name, combine values, and predict what a program prints before running it.',
  provenance: AUTHOR,
  starter: 'price = 3\nquantity = 7\nprint(price * quantity)',
  blocks: [
    {
      kind: 'prose',
      body:
        'A program is a list of instructions, run top to bottom. The first thing most of them do is give a value a name, so the rest of the program can talk about it: `price = 3` means *from now on, `price` means 3*.',
    },
    {
      kind: 'prose',
      body:
        'Ody has four kinds of value you will use constantly: **numbers** (`3`, `2.5`), **text** (`"hello"`), **booleans** (`True`, `False`) and **None**, which means *nothing here yet*. The `type()` function tells you which one you have, which is the single most useful thing to print when a program misbehaves.',
    },
    {
      kind: 'example',
      body:
        'Run the starter. `price * quantity` is worked out first, and `print` shows the answer: 21. Change `quantity` to 8 and run it again — nothing else needs editing, which is the point of using a name.',
    },
    {
      kind: 'caution',
      body:
        '`=` does not mean "is equal to". It means *put this value under this name*. `x = x + 1` is nonsense as mathematics and perfectly ordinary as a program: work out `x + 1`, then make that the new `x`. The test for equality is `==`, and confusing the two is the most common first-week mistake there is.',
    },
    {
      kind: 'prose',
      body:
        'Text and numbers do not mix. `"total: " + 5` is an error in Ody, deliberately — it refuses rather than guessing whether you meant `"total: 5"` or something else. Wrap the number: `"total: " + str(5)`.',
    },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'prog-01-x1',
      prompt: 'What does `print(2 + 3 * 4)` print?',
      unit: 'the number printed',
      expected: curated(14, MEASURED),
      tolerance: 0,
      hints: [
        'Multiplication happens before addition, as in ordinary arithmetic.',
        'Work out 3 * 4 first.',
      ],
      explanation:
        'Fourteen. Ody uses the precedence you already know, so `3 * 4` is worked out first and 2 is added to it. Brackets override this: `(2 + 3) * 4` is 20.',
    },
    {
      kind: 'choice',
      id: 'prog-01-x2',
      prompt: 'A program runs `x = 5` then `x = x + 1` then `print(x)`. What appears?',
      options: [
        { id: 'a', label: '6' },
        { id: 'b', label: 'An error, because x cannot equal x + 1' },
        { id: 'c', label: '5' },
        { id: 'd', label: 'x + 1' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'That would be true if `=` meant "is equal to". It does not — it means *store this value under this name*, so the line is an instruction, not a claim.',
        c: 'The second line replaced the value. Names hold one value at a time, and the newest assignment wins.',
        d: 'Ody works out the right-hand side before storing it. A name never holds an unevaluated expression.',
      },
      hints: [
        'Read the middle line as an instruction rather than as an equation.',
        'What is `x + 1` worth at the moment that line runs?',
      ],
      explanation:
        'Six. `x + 1` is worked out using the current `x` (5), and the result becomes the new `x`. This pattern — read a name, change it, store it back — is the backbone of nearly every loop you will write.',
    },
    {
      kind: 'write-program',
      id: 'prog-01-x3',
      prompt:
        'A shop charges 3 per item plus 4 for delivery. Read the quantity from the input box and print the total.',
      goal: 'The program reads a quantity and prints 3 × quantity + 4.',
      starter: 'price = 3\ndelivery = 4\nquantity = int(input())\n',
      cases: cases([
        { name: '7 items', stdin: ['7'], check: { kind: 'output', expect: ['25'] } },
        { name: '1 item', stdin: ['1'], check: { kind: 'output', expect: ['7'] } },
        { name: 'none at all', stdin: ['0'], check: { kind: 'output', expect: ['4'] } },
      ]),
      hints: [
        'The starter already reads the quantity; you only need the arithmetic and the print.',
        'Multiply first, then add the delivery.',
        'You can print an expression directly: `print(a * b + c)`.',
      ],
      explanation:
        'Three quantities are tried, so `print(25)` passes one case and fails two — which is the whole reason an exercise runs more than one. `input()` hands you text, and `int()` turns it into a number; the starter does that part for you and the next lesson explains it.',
    },
  ],
};

const conditions: ProgLesson = {
  id: 'prog-02-conditions',
  title: 'Choosing what to do',
  objective: 'Write a program that takes a different path depending on its data.',
  provenance: AUTHOR,
  starter:
    'n = 7\nif n % 2 == 0:\n    print("even")\nelse:\n    print("odd")',
  blocks: [
    {
      kind: 'prose',
      body:
        'An `if` asks a yes-or-no question and runs its block only when the answer is yes. The block is marked by **indentation** — four spaces — and that indentation is the structure of the program, not decoration.',
    },
    {
      kind: 'prose',
      body:
        'The questions available are `==` (equal), `!=` (not equal), `<`, `>`, `<=`, `>=`, and you join them with `and`, `or` and `not`. `elif` adds another question to try when the first fails; `else` catches everything left.',
    },
    {
      kind: 'example',
      body:
        'The classic exercise: print the numbers 1 to 15, but `Fizz` for multiples of 3, `Buzz` for multiples of 5 and `FizzBuzz` for multiples of both. Run it and the output begins `1, 2, Fizz, 4, Buzz` and ends `13, 14, FizzBuzz`.',
    },
    {
      kind: 'caution',
      body:
        '**Order matters, and this is where almost everyone gets FizzBuzz wrong.** If you test `n % 3 == 0` before `n % 15 == 0`, then 15 matches the Fizz branch and stops there — `elif` runs *at most one* branch. The most specific condition has to come first. Try moving the FizzBuzz branch to the bottom and watch 15 become `Fizz`.',
    },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'prog-02-x1',
      prompt:
        'FizzBuzz for 1 to 15, written with the `n % 3` test **before** the `n % 15` test. How many lines print the word FizzBuzz?',
      unit: 'lines',
      expected: curated(0, MEASURED),
      tolerance: 0,
      hints: [
        '`elif` runs at most one branch.',
        'Which branch does 15 reach first if the 3 test comes first?',
      ],
      explanation:
        'None. 15 matches `n % 3 == 0` and prints Fizz, so the FizzBuzz branch is unreachable for every value. A branch that can never run is a bug that produces no error at all — only wrong output.',
    },
    {
      kind: 'write-program',
      id: 'prog-02-x2',
      prompt:
        'Read one line of input and print `positive`, `negative` or `zero` for the number it contains.',
      goal: 'Three paths, chosen by the value.',
      starter: 'n = int(input())\n',
      cases: cases([
        { name: '5 is positive', stdin: ['5'], check: { kind: 'output', expect: ['positive'] } },
        { name: '-2 is negative', stdin: ['-2'], check: { kind: 'output', expect: ['negative'] } },
        { name: '0 is zero', stdin: ['0'], check: { kind: 'output', expect: ['zero'] } },
      ]),
      hints: [
        '`input()` always gives you text; `int()` turns it into a number.',
        'Three cases means `if`, `elif` and `else`.',
        'Zero is neither positive nor negative — give it its own branch.',
      ],
      explanation:
        'Three cases are run, with three different inputs, so a program that always prints `positive` fails two of them. That is the whole reason an exercise has more than one case.',
    },
    {
      kind: 'explain',
      id: 'prog-02-x3',
      prompt:
        'Your FizzBuzz prints `Fizz` where it should print `FizzBuzz`, and raises no error at all. How would you find the cause?',
      modelAnswer:
        'Nothing crashed, so there is no stack trace to read — the program did exactly what it was told. I would look at which branch 15 actually takes, by reading the conditions in order the way the program does, or by printing a marker inside each branch. The cause is that `elif` stops at the first true condition, and a less specific condition is being tested before a more specific one. The fix is to order the branches from most specific to least.',
      keyPoints: [
        'Wrong output with no error means the logic is wrong, not the syntax',
        '`elif` runs at most one branch',
        'Read the conditions in the order the program does',
        'Order branches most specific first',
      ],
      hints: ['What does the program do when two conditions are both true?'],
      explanation:
        'Odyssey does not grade writing. Compare yours with the model answer and mark your own — the habit being built is *reading the program as the machine does* rather than as you intended it.',
    },
  ],
};

const fundamentals: Unit<ProgExercise> = {
  id: 'prog-u1',
  title: 'Values and decisions',
  summary: 'Names, types, arithmetic, and taking a different path through a program.',
  lessons: [values, conditions],
};

/* ------------------------------------------------------------------ Unit 2 */

const loops: ProgLesson = {
  id: 'prog-03-loops',
  title: 'Doing it again',
  objective: 'Repeat work with `for` and `while`, and say which one a problem calls for.',
  provenance: AUTHOR,
  starter: 'prices = [3, 10, 7]\ntotal = 0\nfor p in prices:\n    total = total + p\nprint(total)',
  blocks: [
    {
      kind: 'prose',
      body:
        'A `for` loop runs its block once for each item in something: a list, some text, or `range(n)`, which produces the numbers 0 up to but not including n. Use it when you know what you are looping over.',
    },
    {
      kind: 'prose',
      body:
        'A `while` loop runs its block for as long as a condition stays true. Use it when you do not know in advance how many times — reading until the input runs out, halving a number until it reaches 1.',
    },
    {
      kind: 'example',
      body:
        'The starter is the accumulator pattern, and you will write it a thousand times: start a total at 0, add each item to it, print the result. Here it prints **20**. The Steps panel shows the engine took **10 steps** to do it — one per statement actually executed, counted rather than estimated.',
    },
    {
      kind: 'caution',
      body:
        'A `while` whose condition never becomes false runs forever. Odyssey stops it after a fixed number of steps and tells you where, rather than freezing — but the message is about *your* program, not the engine. The usual cause is forgetting to change the variable the condition tests.',
    },
    {
      kind: 'prose',
      body:
        '`break` leaves a loop immediately; `continue` skips to the next iteration. Both are useful and both make a loop harder to read, so reach for them when the alternative is worse rather than by default.',
    },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'prog-03-x1',
      prompt: 'How many statements does the engine execute for `for i in range(10):` with `pass` inside?',
      unit: 'steps',
      expected: curated(21, MEASURED),
      tolerance: 0,
      hints: [
        'One step sets the loop up.',
        'Each iteration costs a step for binding `i`, and a step for the body.',
        '1 + 10 + 10.',
      ],
      explanation:
        'Twenty-one: one to start the loop, then ten bindings and ten `pass` statements. The count comes from the engine, which increments it as it executes — it is not a formula applied afterwards.',
    },
    {
      kind: 'write-program',
      id: 'prog-03-x2',
      prompt: 'Print the sum of the numbers from 1 to n, where n is read from input.',
      goal: 'Reads one number, prints the total of 1..n.',
      starter: 'n = int(input())\ntotal = 0\n',
      cases: cases([
        { name: 'n = 5', stdin: ['5'], check: { kind: 'output', expect: ['15'] } },
        { name: 'n = 1', stdin: ['1'], check: { kind: 'output', expect: ['1'] } },
        { name: 'n = 100', stdin: ['100'], check: { kind: 'output', expect: ['5050'] } },
      ]),
      hints: [
        '`range(1, n + 1)` gives 1 up to and including n.',
        'Keep a running total outside the loop and add to it inside.',
        'If n = 100 fails but n = 5 passes, your range is probably stopping one short.',
      ],
      explanation:
        'The n = 100 case is there on purpose: an off-by-one in the range still passes n = 1 and often passes n = 5, and only shows up at a larger value. Choosing cases that can fail differently is a skill in itself.',
    },
    {
      kind: 'choice',
      id: 'prog-03-x3',
      prompt: 'You must keep halving a number until it reaches 1, counting the steps. Which loop?',
      options: [
        { id: 'a', label: '`while`, because the number of steps is not known in advance' },
        { id: 'b', label: '`for`, because you are counting' },
        { id: 'c', label: 'Either — they are interchangeable' },
        { id: 'd', label: 'Neither; this needs recursion' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'You are counting, but you do not know what to count *up to* — that is what the loop is working out. A `for` needs its range before it starts.',
        c: 'They can often be rewritten into each other, but they say different things to a reader. `while` says *until this becomes true*, which is exactly this problem.',
        d: 'Recursion would work, and so would a loop. Neither is required, and a loop is the simpler of the two here.',
      },
      hints: ['Do you know how many iterations there will be before you start?'],
      explanation:
        '`while n > 1:` says what the problem says. Choosing the loop that matches the shape of the problem is most of what makes code readable later.',
    },
  ],
};

const functions: ProgLesson = {
  id: 'prog-04-functions',
  title: 'Naming a piece of work',
  objective: 'Write functions that take arguments and return values, and explain why that matters.',
  provenance: AUTHOR,
  starter:
    'def fact(n):\n    if n <= 1:\n        return 1\n    return n * fact(n - 1)\nfor i in range(1, 7):\n    print(fact(i))',
  blocks: [
    {
      kind: 'prose',
      body:
        'A function gives a piece of work a name, so you can do it from several places without writing it out again — and, more importantly, so a reader can understand what a line does without reading the work.',
    },
    {
      kind: 'prose',
      body:
        '`def name(parameters):` opens one; `return` hands a value back and ends it immediately. A function that reaches the end without returning gives back `None`, which is Ody being honest rather than guessing.',
    },
    {
      kind: 'example',
      body:
        'The starter is **recursion**: `fact` calls itself with a smaller number until it reaches the case it can answer outright. Running it prints 1, 2, 6, 24, 120, 720. Open the Steps panel and step through — the Stack shows `fact` appearing several times at once, each with its own `n`, which is the thing recursion is hardest to believe until you see it.',
    },
    {
      kind: 'caution',
      body:
        'Every recursive function needs a **base case** that returns without calling itself. Without one it calls forever; Ody stops it after 120 nested calls and says so, because a message naming the cause is more use than a crash.',
    },
    {
      kind: 'prose',
      body:
        'Names inside a function are local to it. A function can *read* a name from outside, but assigning to one makes a new local name rather than changing the outer one — which is a feature: it means calling a function cannot quietly break the rest of your program.',
    },
  ],
  exercises: [
    {
      kind: 'write-program',
      id: 'prog-04-x1',
      prompt: 'Write a function `double(n)` that returns twice its argument.',
      goal: 'A reusable function, not a printed number.',
      starter: 'def double(n):\n    ',
      cases: cases([
        { name: 'double(2)', check: { kind: 'call', fn: 'double', args: [2], expect: '4' } },
        { name: 'double(7)', check: { kind: 'call', fn: 'double', args: [7], expect: '14' } },
        { name: 'double(0)', check: { kind: 'call', fn: 'double', args: [0], expect: '0' } },
      ]),
      hints: ['Use `return`, not `print` — the harness calls your function and reads the result.'],
      explanation:
        'Three different arguments are passed in, so `return 4` passes one case and fails two. This is the difference between a function and a program that happens to print the right thing once.',
    },
    {
      kind: 'write-program',
      id: 'prog-04-x2',
      prompt:
        'Write `count_vowels(text)` returning how many of a, e, i, o, u the text contains.',
      goal: 'A function that loops over text and counts.',
      starter: 'def count_vowels(text):\n    ',
      cases: cases([
        {
          name: 'hello',
          check: { kind: 'call', fn: 'count_vowels', args: ['hello'], expect: '2' },
        },
        { name: 'xyz', check: { kind: 'call', fn: 'count_vowels', args: ['xyz'], expect: '0' } },
        {
          name: 'aeiou',
          check: { kind: 'call', fn: 'count_vowels', args: ['aeiou'], expect: '5' },
        },
      ]),
      hints: [
        'You can loop over text one character at a time with `for c in text:`.',
        '`if c in "aeiou":` tests membership.',
        'Count in a variable that starts at 0, and return it at the end.',
      ],
      explanation:
        'The `xyz` case checks you return 0 rather than `None` when nothing matches — a function that only returns inside an `if` is the commonest version of this bug.',
    },
    {
      kind: 'explain',
      id: 'prog-04-x3',
      prompt:
        'Why return a value rather than print it inside the function?',
      modelAnswer:
        'Printing does one thing and throws the answer away. Returning hands the value back to whoever asked, so it can be added to something, stored, tested, or printed — the caller decides. A function that prints can only ever be used in a program that wants printing; a function that returns can be used anywhere, including by a test. The rule of thumb is that a function should compute or act, not both, and the ones that compute should return.',
      keyPoints: [
        'Returning lets the caller decide what happens next',
        'A printing function cannot be tested without capturing output',
        'Separating computing from displaying keeps both simpler',
        'The harness here calls your function and reads its return value',
      ],
      hints: ['What could a test do with a function that only prints?'],
      explanation:
        'This is the reasoning behind every testable codebase you will work in. Compare with the model answer and mark your own.',
    },
  ],
};

const building: Unit<ProgExercise> = {
  id: 'prog-u2',
  title: 'Repetition and structure',
  summary: 'Loops, functions, recursion, and why returning beats printing.',
  lessons: [loops, functions],
};

/* ------------------------------------------------------------------ Unit 3 */

const collections: ProgLesson = {
  id: 'prog-05-collections',
  title: 'Lists and dictionaries',
  objective: 'Choose between a list and a dictionary, and use each correctly.',
  provenance: AUTHOR,
  starter:
    'counts = {}\nfor word in ["a", "b", "a"]:\n    counts[word] = counts.get(word, 0) + 1\nprint(counts)',
  blocks: [
    {
      kind: 'prose',
      body:
        'A **list** holds values in order, reached by position: `items[0]` is the first. A **dictionary** holds values under keys, reached by name: `ages["ada"]`. The question is never which is better but which matches the question you will ask of the data.',
    },
    {
      kind: 'prose',
      body:
        'If you will ask *what is the third one*, use a list. If you will ask *what is the value for this key*, use a dictionary. Searching a list for a key means looking through it; a dictionary goes straight there — the same distinction the Data Structures studio measures.',
    },
    {
      kind: 'example',
      body:
        'The starter is the counting pattern. `counts.get(word, 0)` gives the current count or 0 if the word is new, so the first occurrence needs no special case. It prints `{"a": 2, "b": 1}`.',
    },
    {
      kind: 'caution',
      body:
        'Positions start at **0**, and the last position of a list of 3 is **2**. Asking for `items[3]` is an error naming the length, not a quiet `None` — a wrong answer that looks like data is far worse than a stop.',
    },
    {
      kind: 'prose',
      body:
        'Lists are changed in place: `items.append(x)` adds to the end, `items.pop()` removes it, `items.remove(x)` removes by value. Because they are changed in place, passing a list to a function lets that function change yours — which is useful and occasionally surprising.',
    },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'prog-05-x1',
      prompt: 'After `a = [1, 2, 3]` and `a.pop()`, what does `len(a)` give?',
      unit: 'items',
      expected: curated(2, MEASURED),
      tolerance: 0,
      hints: ['`pop` removes the last item and hands it back.'],
      explanation:
        'Two. `pop` both removes and returns, which is why it is the natural operation for a stack.',
    },
    {
      kind: 'write-program',
      id: 'prog-05-x2',
      prompt:
        'Write `largest(items)` returning the biggest number in a list, without using `max`.',
      goal: 'A function that walks the list and keeps the best so far.',
      starter: 'def largest(items):\n    ',
      cases: cases([
        {
          name: 'mixed values',
          check: { kind: 'call', fn: 'largest', args: [[3, 9, 2]], expect: '9' },
        },
        {
          name: 'all negative',
          check: { kind: 'call', fn: 'largest', args: [[-5, -2, -9]], expect: '-2' },
        },
        {
          name: 'one item',
          check: { kind: 'call', fn: 'largest', args: [[7]], expect: '7' },
        },
      ]),
      hints: [
        'Start with the first item as the best so far, then compare each of the rest.',
        'Starting at 0 is a trap: every number in the list might be negative.',
      ],
      explanation:
        'Starting the "best so far" at 0 rather than at the first item is the classic bug, and it only shows up on all-negative input.',
    },
    {
      kind: 'choice',
      id: 'prog-05-x3',
      prompt:
        'You are storing how many times each word appears in a document. List or dictionary?',
      options: [
        { id: 'a', label: 'A dictionary, keyed by the word' },
        { id: 'b', label: 'A list of words, counted by scanning it each time' },
        { id: 'c', label: 'Two lists, one of words and one of counts, kept in step' },
        { id: 'd', label: 'A list, because order matters' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'That works and gets slower with every word, because each lookup walks the whole list. It is the right answer to a different question — one where you need the order words appeared in.',
        c: 'Two containers that must be kept in step is two chances to get it wrong. The moment you find yourself doing this, you want a dictionary.',
        d: 'Order does not matter for counting. If it did, you would want both — a dictionary for the counts and a list for the order.',
      },
      hints: ['What question will you ask of this data, over and over?'],
      explanation:
        'The question is *how many times did this word appear*, which is a lookup by name. That is what a dictionary is for, and the counting pattern in the example is the idiom.',
    },
  ],
};

const objects: ProgLesson = {
  id: 'prog-06-objects',
  title: 'Objects: data and behaviour together',
  objective:
    'Define a class, create objects from it, and say when a class is better than loose variables.',
  provenance: AUTHOR,
  starter:
    'class Counter:\n    def __init__(self):\n        self.n = 0\n    def bump(self):\n        self.n = self.n + 1\nc = Counter()\nc.bump()\nc.bump()\nprint(c.n)',
  blocks: [
    {
      kind: 'prose',
      body:
        'A class is a template. It says what data each object of that kind holds and what it can do. `Counter()` creates one object; `c.bump()` asks that object to do something to its own data.',
    },
    {
      kind: 'prose',
      body:
        '`__init__` runs when an object is created and is where its fields are set. `self` is the object the method was called on — it is the first parameter of every method, and the thing that lets two Counters count independently.',
    },
    {
      kind: 'example',
      body:
        'The starter prints **2**. Create a second counter and bump it once: the first still says 2. Each object has its own `n`, which is the whole point.',
    },
    {
      kind: 'prose',
      body:
        'A class can **inherit** from another with `class Dog(Animal):`, taking its methods and adding or replacing some. Inheritance is useful and easy to overuse: it couples the two classes permanently, so reach for it when one thing genuinely *is* a kind of another, not merely when it would save typing.',
    },
    {
      kind: 'caution',
      body:
        'A class with one method and no state is usually a function wearing a costume. Classes earn their complexity when data and the operations on it belong together and there is more than one of them — the Low-Level Design studio is about telling those cases apart.',
    },
  ],
  exercises: [
    {
      kind: 'write-program',
      id: 'prog-06-x1',
      prompt:
        'Write a `BankAccount` class with a starting balance, `deposit(amount)`, `withdraw(amount)` and `balance`. Withdrawing more than the balance must change nothing.',
      goal: 'An object that protects its own data.',
      starter:
        'class BankAccount:\n    def __init__(self, start):\n        self.balance = start\n    def deposit(self, amount):\n        ',
      cases: cases([
        {
          name: 'deposit then withdraw',
          driver: [
            'a = BankAccount(100)',
            'a.deposit(20)',
            'print(a.balance)',
            'a.withdraw(50)',
            'print(a.balance)',
          ].join('\n'),
          check: { kind: 'output', expect: ['120', '70'] },
        },
        {
          name: 'an over-withdrawal changes nothing',
          driver: ['b = BankAccount(10)', 'b.withdraw(999)', 'print(b.balance)'].join('\n'),
          check: { kind: 'output', expect: ['10'] },
        },
      ]),
      hints: [
        'The harness creates the account and prints the balance itself; print nothing yourself.',
        'For the test to pass, `deposit` and `withdraw` must change `self.balance`.',
        'Guard the withdrawal with an `if` rather than letting the balance go negative.',
      ],
      explanation:
        'The point is the guard. An object that lets any code set its balance to anything is a dictionary with extra steps; one that enforces its own rule is worth the class.',
    },
    {
      kind: 'choice',
      id: 'prog-06-x2',
      prompt: 'Why does every method take `self` as its first parameter?',
      options: [
        {
          id: 'a',
          label: 'So the method can reach the data of the particular object it was called on',
        },
        { id: 'b', label: 'So the method can be called without creating an object' },
        { id: 'c', label: 'It is a naming convention with no effect' },
        { id: 'd', label: 'So the class can inherit from another class' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'The opposite: `self` is what ties the call to an object. A method without one would have no object to work on.',
        c: 'The name is a convention, but the parameter is not. Remove it and the method cannot touch the object at all.',
        d: 'Inheritance is `class Dog(Animal):`, and is unrelated.',
      },
      hints: ['Two Counter objects share their methods but not their data. How does a method know which one it is working on?'],
      explanation:
        'Methods are shared by every object of the class; the data is not. `self` is how one shared method reaches one object’s own fields.',
    },
  ],
};

const organising: Unit<ProgExercise> = {
  id: 'prog-u3',
  title: 'Organising data',
  summary: 'Lists, dictionaries, and putting data together with the behaviour that belongs to it.',
  lessons: [collections, objects],
};

/* ------------------------------------------------------------------ Unit 4 */

const errors: ProgLesson = {
  id: 'prog-07-errors',
  title: 'When it goes wrong',
  objective: 'Read an error, locate its cause from the call stack, and handle the ones you expect.',
  provenance: AUTHOR,
  starter:
    'def average(numbers):\n    return sum(numbers) / len(numbers)\nprint(average([1, 2, 3]))\nprint(average([]))',
  blocks: [
    {
      kind: 'prose',
      body:
        'Errors are not failures of character. They are the most specific information you will get all day, and learning to read one is worth more than learning to avoid them.',
    },
    {
      kind: 'prose',
      body:
        'Ody reports three things: **what** went wrong, **where** — the line — and **a next action**. The Stack panel shows which function was running and which function called it, innermost last. The line that failed is often not the line with the bug: here the division fails inside `average`, but the mistake is the empty list passed on the line below.',
    },
    {
      kind: 'example',
      body:
        'Run the starter. The first call prints 2. The second stops with `Division by zero.` at line 2, and the stack shows `<program>` then `average` — so you know the bad value came from the caller.',
    },
    {
      kind: 'prose',
      body:
        'Two broad kinds. A **syntax fault** means Ody could not read your program and **nothing ran at all** — no output, however much of the program looked fine. A **runtime fault** means it ran until it could not continue, so the output before it is real and is evidence.',
    },
    {
      kind: 'caution',
      body:
        '`try:` / `except:` handles errors you expect and can do something about. Wrapping everything in one is how a program becomes impossible to debug: it turns a precise message into silence. Catch the case you planned for, and let the rest reach you.',
    },
  ],
  exercises: [
    {
      kind: 'choice',
      id: 'prog-07-x1',
      prompt:
        'A program prints two lines and then stops with an error on line 9. What do the two printed lines tell you?',
      options: [
        {
          id: 'a',
          label: 'The program really did run that far, so the fault is after what they show',
        },
        { id: 'b', label: 'Nothing — output before an error is unreliable' },
        { id: 'c', label: 'That lines 1 and 2 are correct' },
        { id: 'd', label: 'That the error is on line 3' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'It is entirely reliable. Those lines were printed because the program printed them, and they are evidence about how far it got and what the values were.',
        c: 'They ran without stopping, which is not the same as being correct — they could be printing the wrong thing perfectly happily.',
        d: 'The error reports its own line. Printed output tells you about progress, not location.',
      },
      hints: ['Output appears when the program produces it, not at the end.'],
      explanation:
        'Printing to find out where a program got to, and what its values were, is the oldest debugging technique there is and still one of the best. Odyssey keeps the output produced before a fault for exactly this reason.',
    },
    {
      kind: 'write-program',
      id: 'prog-07-x2',
      prompt:
        'Fix `average` so that an empty list gives 0 instead of an error, leaving the normal case unchanged.',
      goal: 'A function that handles the case it can predict.',
      starter:
        'def average(numbers):\n    return sum(numbers) / len(numbers)\n',
      cases: cases([
        {
          name: 'the ordinary case still works',
          check: { kind: 'call', fn: 'average', args: [[1, 2, 3]], expect: '2' },
        },
        {
          name: 'an empty list gives 0',
          check: { kind: 'call', fn: 'average', args: [[]], expect: '0' },
        },
      ]),
      hints: [
        'Check the length before dividing.',
        'An `if` guard is clearer here than a `try` — you can see the bad case coming.',
        'Return 0 for the empty case.',
      ],
      explanation:
        'A guard you can predict beats a `try` you cannot. `try` is for the things you genuinely cannot check in advance.',
    },
    {
      kind: 'explain',
      id: 'prog-07-x3',
      prompt:
        'A colleague wraps their whole program in one `try: ... except: pass`. What will that cost them?',
      modelAnswer:
        'Every error becomes silence. The program no longer stops when something goes wrong, so it carries on with wrong values and produces wrong output instead of an error — and wrong output is far more expensive to diagnose than a crash, because nothing points at the cause. They have also thrown away the line number and the stack, which is the information that would have fixed it in seconds. Catching should be narrow and deliberate: the specific case you expect, handled in a way that makes sense.',
      keyPoints: [
        'Silent failure is worse than a crash because nothing points at the cause',
        'The line and stack are the useful part of an error, and are discarded',
        'The program continues with wrong values',
        'Catch narrowly, where you can actually do something',
      ],
      hints: ['What information does an error carry, and where does it go?'],
      explanation:
        'Compare with the model answer and mark your own. This single habit causes more hard-to-find bugs than any other.',
    },
  ],
};

const testing: ProgLesson = {
  id: 'prog-08-testing',
  title: 'Proving it works',
  objective: 'Write cases that could fail, and explain why a passing test is not proof of much.',
  provenance: AUTHOR,
  starter:
    'def is_even(n):\n    return n % 2 == 0\nprint(is_even(4))\nprint(is_even(7))\nprint(is_even(0))\nprint(is_even(-3))',
  blocks: [
    {
      kind: 'prose',
      body:
        'Every exercise in this studio is marked by running your program against cases, which is also how real code is checked. A test is just a program that runs your program and compares what came out with what should have.',
    },
    {
      kind: 'prose',
      body:
        'The useful question about a test is not *does it pass* but **could it have failed**. A single case is a target to hard-code against. Several cases that disagree with each other are a problem you have to actually solve.',
    },
    {
      kind: 'example',
      body:
        'Run the starter: True, False, True, False. Zero and the negative number are there deliberately — they are where `is_even` implementations usually break, and a test with only 4 and 7 in it would have missed both.',
    },
    {
      kind: 'prose',
      body:
        'Good cases come from the edges: the empty list, zero, one item, negative numbers, the largest value you expect, and the value just past the boundary. If you can only think of cases in the middle, you do not yet know what the function is supposed to do at the edges — which is itself the finding.',
    },
    {
      kind: 'caution',
      body:
        'Passing tests prove your program is right **about the cases you thought of**. They are evidence, not proof, and the gap between those two words is where most production bugs live. The same caution applies to this studio: a green run means the cases passed, and nothing more.',
    },
  ],
  exercises: [
    {
      kind: 'write-program',
      id: 'prog-08-x1',
      prompt:
        'Write `clamp(value, low, high)` returning the value held between the two bounds inclusive.',
      goal: 'A function correct at and beyond both boundaries.',
      starter: 'def clamp(value, low, high):\n    ',
      cases: cases([
        {
          name: 'inside the range',
          check: { kind: 'call', fn: 'clamp', args: [5, 1, 10], expect: '5' },
        },
        {
          name: 'below the bottom',
          check: { kind: 'call', fn: 'clamp', args: [-4, 1, 10], expect: '1' },
        },
        {
          name: 'above the top',
          check: { kind: 'call', fn: 'clamp', args: [99, 1, 10], expect: '10' },
        },
        {
          name: 'exactly on the boundary',
          check: { kind: 'call', fn: 'clamp', args: [10, 1, 10], expect: '10' },
        },
      ]),
      hints: [
        'Three outcomes: below the bottom, above the top, or unchanged.',
        'Inclusive means the value exactly equal to a bound is left alone.',
        'If the boundary case fails, check whether you used `<` where you needed `<=`.',
      ],
      explanation:
        'The fourth case is the one that matters. A version using `<` instead of `<=` passes the first three and fails only on the boundary, which is exactly how this bug reaches production.',
    },
    {
      kind: 'explain',
      id: 'prog-08-x4',
      prompt:
        'You are asked to test a function that returns the number of days in a month. Which cases would you choose, and why?',
      modelAnswer:
        'An ordinary month like April for 30 and July for 31, so the common path is covered. Then the edges, which is where the bugs are: February in an ordinary year for 28, February in a leap year for 29, February in 1900 for 28 and in 2000 for 29 — because the century rule is the part everyone gets wrong. Then invalid input: month 0, month 13, a negative year. I would choose them by asking where the behaviour *changes*, because a case in the middle of a range tells me almost nothing that its neighbours do not.',
      keyPoints: [
        'Cover the ordinary path, briefly',
        'Spend the effort on boundaries and rule changes',
        '1900 and 2000 distinguish the century rule from a naive leap-year test',
        'Invalid input is behaviour too, and needs a defined answer',
        'Choose cases where the behaviour changes',
      ],
      hints: ['Where does the answer change as the input moves?'],
      explanation:
        'Compare with the model answer and mark your own. "Where does the behaviour change" is the single most useful question in testing.',
    },
  ],
};

const quality: Unit<ProgExercise> = {
  id: 'prog-u4',
  title: 'Errors and evidence',
  summary: 'Reading failures, handling the predictable ones, and testing in a way that could fail.',
  lessons: [errors, testing],
};

export const PROG_CURRICULUM: Curriculum<ProgExercise> = {
  /** Matches the registry entry's id, which the shell routes on. Lesson ids use `prog-`. */
  studioId: 'programming',
  title: 'Programming',
  units: [fundamentals, building, organising, quality],
};

export const PROG_CONTENT_VERSION = 'prog-v0.1.0';
