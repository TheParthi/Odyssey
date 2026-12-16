import type { Curriculum, Exercise, Lesson, Tagged, Unit } from '@odyssey/contracts';
import type { DesignModel } from '@odyssey/engine-lld';
import { curated } from '@odyssey/provenance';

/**
 * The Low-Level Design curriculum (M05).
 *
 * `phase0.5/02-module-architecture.md` names **diagram↔code consistency** as this module's
 * open risk. The answer taken here is structural: the diagram is the only source, and the code
 * view is generated from it, so there is nothing for them to disagree about.
 *
 * The studio produces **findings, not scores**. "Is this a good design" has no measurable
 * answer, so every finding states the structural fact it came from — how many concerns, how
 * many concrete dependencies, which method is unsupported — and is phrased as something to
 * consider. A studio that graded designs would be inventing authority it does not have.
 */

const AUTHOR = curated(null, 'docs/content/lld', null) as Extract<
  Tagged<null>,
  { provenance: 'curated' }
>;

const MEASURED = 'computed from the lesson model and pinned by lld-answer-keys.test.ts';

export type LldExercise = Exercise;
type LldLesson = Lesson<LldExercise>;

/** The model each lesson opens with. The learner edits it and watches the findings change. */
export const LESSON_MODEL: Readonly<Record<string, DesignModel>> = {
  'lld-01-responsibility': {
    types: [
      {
        id: 'order',
        name: 'Order',
        kind: 'class',
        parents: [],
        fields: [],
        methods: [
          { name: 'total', concern: 'pricing', visibility: 'public' },
          { name: 'applyDiscount', concern: 'pricing', visibility: 'public' },
          { name: 'saveToDatabase', concern: 'persistence', visibility: 'public' },
          { name: 'sendConfirmationEmail', concern: 'notification', visibility: 'public' },
          { name: 'toPdf', concern: 'reporting', visibility: 'public' },
        ],
      },
    ],
  },
  'lld-02-abstractions': {
    types: [
      {
        id: 'pg',
        name: 'PostgresOrders',
        kind: 'class',
        parents: [],
        fields: [],
        methods: [{ name: 'save', concern: 'persistence', visibility: 'public' }],
      },
      {
        id: 'svc',
        name: 'OrderService',
        kind: 'class',
        parents: [],
        fields: [{ name: 'store', type: 'pg' }],
        methods: [{ name: 'place', concern: 'orders', visibility: 'public' }],
      },
    ],
  },
  'lld-03-substitution': {
    types: [
      {
        id: 'bird',
        name: 'Bird',
        kind: 'class',
        parents: [],
        fields: [],
        methods: [
          { name: 'fly', concern: 'movement', visibility: 'public' },
          { name: 'eat', concern: 'movement', visibility: 'public' },
        ],
      },
      {
        id: 'penguin',
        name: 'Penguin',
        kind: 'class',
        parents: ['bird'],
        fields: [],
        methods: [
          { name: 'fly', concern: 'movement', visibility: 'public', unsupported: true },
          { name: 'swim', concern: 'movement', visibility: 'public' },
        ],
      },
    ],
  },
  'lld-04-coupling': {
    types: [
      {
        id: 'order',
        name: 'Order',
        kind: 'class',
        parents: [],
        fields: [{ name: 'customer', type: 'customer' }],
        methods: [{ name: 'total', concern: 'pricing', visibility: 'public' }],
      },
      {
        id: 'customer',
        name: 'Customer',
        kind: 'class',
        parents: [],
        fields: [{ name: 'lastOrder', type: 'order' }],
        methods: [{ name: 'discountRate', concern: 'pricing', visibility: 'public' }],
      },
    ],
  },
};

/* ------------------------------------------------------------------ lessons */

const responsibility: LldLesson = {
  id: 'lld-01-responsibility',
  title: 'One class, one reason to change',
  objective: 'Spot a class doing several jobs, and say what splitting it would buy.',
  provenance: AUTHOR,
  blocks: [
    {
      kind: 'prose',
      body:
        'The single responsibility principle is usually quoted as "a class should do one thing", which is too vague to act on. The sharper version is: **a class should have one reason to change**.',
    },
    {
      kind: 'example',
      body:
        'The opening model is an `Order` with five methods serving **four different concerns**: pricing, persistence, notification and reporting. The Findings pane reports it — and reports the count, so you can check it against the diagram rather than take its word.',
    },
    {
      kind: 'prose',
      body:
        'Four concerns means four separate teams of future circumstances can force this file open: a tax change, a database migration, a new email template, a different report format. Each edit risks the other three, and every one of them has to be re-tested.',
    },
    {
      kind: 'caution',
      body:
        'The opposite mistake is just as common. Split everything into one-method classes and you get a design where nothing is anywhere, and following a single operation means opening nine files. The test is not "how few methods" but **"can I describe what this class is for in one sentence without using *and*"**.',
    },
    {
      kind: 'prose',
      body:
        'Odyssey will not tell you a design is wrong. It counts concerns and shows you the number; the judgement stays yours, which is the honest division of labour between a tool and a designer.',
    },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'lld-01-x1',
      prompt: 'How many distinct concerns does the opening `Order` class declare?',
      unit: 'concerns',
      expected: curated(4, MEASURED),
      tolerance: 0,
      hints: ['Two of the five methods share a concern.', 'Pricing appears twice.'],
      explanation:
        'Four: pricing, persistence, notification and reporting. `total` and `applyDiscount` are both pricing, which is why five methods give four concerns.',
    },
    {
      kind: 'choice',
      id: 'lld-01-x2',
      prompt: 'Which is the best reason to split this class?',
      options: [
        { id: 'a', label: 'Each concern can then change without risking the others' },
        { id: 'b', label: 'Five methods is too many for one class' },
        { id: 'c', label: 'Smaller files are easier to read' },
        { id: 'd', label: 'It is what the principle says to do' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'There is no method count that is correct. A class with twenty methods all serving one concern can be perfectly good.',
        c: 'Often true and not the point — splitting badly produces more files that are each harder to understand because the thing they do is spread across them.',
        d: 'Following a principle because it is a principle is how designs become ceremonial. The reason matters more than the rule.',
      },
      hints: ['What actually goes wrong when a class has several reasons to change?'],
      explanation:
        'Independent change is the payoff, and it is the only one worth the cost of splitting. If two "concerns" always change together, they were one concern.',
    },
  ],
};

const abstractions: LldLesson = {
  id: 'lld-02-abstractions',
  title: 'Depending on an idea instead of a thing',
  objective:
    'Explain what a concrete dependency costs, and when an interface is worth introducing.',
  provenance: AUTHOR,
  blocks: [
    {
      kind: 'prose',
      body:
        'The opening model has `OrderService` holding a `PostgresOrders` directly. It works, and the Findings pane flags it — because that one field decides, permanently, that orders live in Postgres.',
    },
    {
      kind: 'prose',
      body:
        'What it costs is not elegance. It is that `OrderService` can no longer be tested without a database, cannot be reused with a different store, and cannot be understood without understanding Postgres. The dependency points from policy at detail, and detail changes more often than policy.',
    },
    {
      kind: 'example',
      body:
        'Change `PostgresOrders` to an interface in the editor and the finding disappears, because the structural fact it was reporting is gone. Nothing else about the model changed.',
    },
    {
      kind: 'caution',
      body:
        'An interface with exactly one implementation, created in case there is a second, is usually just indirection — it costs a file and a jump for every reader, and buys nothing until the second implementation exists. The test double is the common honest second implementation, and that is often reason enough. The question is what the interface buys *today*.',
    },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'lld-02-x1',
      prompt: 'How many concrete dependencies does the opening `OrderService` hold?',
      unit: 'dependencies',
      expected: curated(1, MEASURED),
      tolerance: 0,
      hints: ['Count its fields that point at a class rather than an interface.'],
      explanation:
        'One — `PostgresOrders`. The metrics panel shows `dependsOn: 1` and `dependsOnConcrete: 1`; change the type to an interface and the second falls to zero.',
    },
    {
      kind: 'explain',
      id: 'lld-02-x2',
      prompt:
        'When is introducing an interface *not* worth it?',
      modelAnswer:
        'When there is one implementation, no prospect of a second, and no test that needs to substitute it. Then the interface adds a file, a layer of indirection and a jump for every reader, in exchange for flexibility nobody is using. The honest version of the rule is that an interface should be introduced when something concrete is needed from it — a second implementation, a test double, a module boundary you actually want to enforce — rather than pre-emptively. Interfaces introduced "in case" tend to be shaped by the single implementation that existed at the time anyway, so they are not even the right abstraction when the second one arrives.',
      keyPoints: [
        'One implementation and no test double means it buys nothing yet',
        'It costs indirection on every read',
        'An interface shaped by one implementation is usually the wrong shape',
        'Introduce it when something concrete needs it',
      ],
      hints: ['What does the reader pay, and what do they get?'],
      explanation:
        'Compare with the model answer and mark your own. The symmetric mistake to under-abstraction is a codebase where every class has an interface and none has a second implementation.',
    },
  ],
};

const substitution: LldLesson = {
  id: 'lld-03-substitution',
  title: 'When a subtype cannot keep the promise',
  objective:
    'Recognise an inheritance relationship that breaks its parent’s contract, and restructure it.',
  provenance: AUTHOR,
  blocks: [
    {
      kind: 'prose',
      body:
        'Inheritance says *this is a kind of that*, and the promise it makes is stronger than it looks: anywhere the parent works, the child must work too. If code holding a `Bird` calls `fly`, every `Bird` must fly.',
    },
    {
      kind: 'example',
      body:
        'The opening model has `Penguin` extending `Bird` and marking `fly` unsupported. The Findings pane reports it, because that is a structural fact rather than an opinion — a method is declared and cannot be honoured.',
    },
    {
      kind: 'prose',
      body:
        'The symptom in real code is a method that throws, or returns null, or quietly does nothing. Every caller then needs to know which subtype it has, which is exactly what inheritance was supposed to avoid.',
    },
    {
      kind: 'prose',
      body:
        'The fix is almost always that the hierarchy is wrong rather than the subtype. A penguin is a bird in biology and not in this type system, because the parent was defined by an ability instead of an identity. Move `fly` to a `FlyingBird` type, or make flight something a bird *has* rather than something every bird *does*.',
    },
    {
      kind: 'caution',
      body:
        'This is the principle most often diagnosed from a smell and fixed by moving the smell. Catching the exception at the call site, or adding `canFly()` for callers to check, removes the error and keeps the broken relationship — and now every caller carries the knowledge.',
    },
  ],
  exercises: [
    {
      kind: 'choice',
      id: 'lld-03-x1',
      prompt: 'What is the real problem with `Penguin extends Bird` here?',
      options: [
        {
          id: 'a',
          label: '`Bird` was defined by an ability that not all birds have',
        },
        { id: 'b', label: 'Penguins should not be modelled at all' },
        { id: 'c', label: '`fly` should throw a clearer exception' },
        { id: 'd', label: 'Inheritance should be avoided generally' },
      ],
      correctId: 'a',
      wrongFeedback: {
        b: 'The penguin is fine. The parent is what is wrong.',
        c: 'A clearer exception is still an exception that callers holding a `Bird` cannot anticipate. It makes the failure nicer rather than removing it.',
        d: 'Inheritance is the right tool when the promise genuinely holds. The lesson is about checking that it does, not about avoiding the mechanism.',
      },
      hints: ['Ask what `Bird` promises, and which birds can keep that promise.'],
      explanation:
        'The hierarchy encoded an ability as an identity. Once `Bird` promises flight, every non-flying bird breaks it — and the fix is in the parent, not the child.',
    },
    {
      kind: 'predict',
      id: 'lld-03-x2',
      prompt: 'How many findings does the opening model produce?',
      unit: 'findings',
      expected: curated(1, MEASURED),
      tolerance: 0,
      hints: [
        'Both classes serve a single concern, and neither holds a field.',
        'Only one structural fact is unusual here.',
      ],
      explanation:
        'One: the unsupported method. There are no concrete dependencies, no cycles and one concern each, so the checker has nothing else to say — which is the point of a checker that only reports facts.',
    },
  ],
};

const coupling: LldLesson = {
  id: 'lld-04-coupling',
  title: 'Two classes that cannot be separated',
  objective: 'Find a dependency cycle and decide which direction the design actually needs.',
  provenance: AUTHOR,
  blocks: [
    {
      kind: 'prose',
      body:
        'The opening model has `Order` holding a `Customer` and `Customer` holding its last `Order`. Each seems reasonable alone. Together they form a **cycle**, and a cycle is a structural fact rather than a matter of taste.',
    },
    {
      kind: 'prose',
      body:
        'Neither class can now be understood, tested, compiled in isolation, or moved to another module without the other. Changes propagate in both directions, and a test for either needs both.',
    },
    {
      kind: 'example',
      body:
        'The Findings pane shows the cycle as a path — `Order → Customer → Order` — computed from the fields you declared. Remove either field in the editor and it disappears.',
    },
    {
      kind: 'prose',
      body:
        'The question to ask is which direction the design needs. An order genuinely needs its customer. Does a customer need its last order, or does something *else* need to ask "what was this customer’s last order" — a query, a repository, a service? Usually the back-reference exists for a reader’s convenience and belongs somewhere else entirely.',
    },
    {
      kind: 'caution',
      body:
        'Cycles are rarely designed. They accumulate one convenient field at a time, each added for a good local reason, and by the time anyone notices they are load-bearing. Checking for them is cheap; unpicking them later is not.',
    },
  ],
  exercises: [
    {
      kind: 'predict',
      id: 'lld-04-x1',
      prompt: 'How many cycles does the opening model contain?',
      unit: 'cycles',
      expected: curated(1, MEASURED),
      tolerance: 0,
      hints: ['Follow the fields from Order and see where you end up.'],
      explanation:
        'One, of length two. The checker reports each cycle once however many of its members you start from.',
    },
    {
      kind: 'explain',
      id: 'lld-04-x2',
      prompt:
        'Your colleague says the cycle is fine because the language compiles it. What would you say?',
      modelAnswer:
        'Compiling is not the bar. The cost of a cycle is paid in every later activity: the two classes cannot be tested independently, cannot be understood separately, cannot be moved to different modules, and a change to either can reach the other. The language permits plenty of things that make a codebase harder to work in. I would also ask what the back-reference is actually for — usually it exists so some third piece of code could reach the order conveniently, and that code can ask a repository instead, which removes the cycle without losing anything.',
      keyPoints: [
        'Compiling is not the standard; maintainability is',
        'Independent testing and understanding are lost',
        'Module boundaries become impossible',
        'Ask what the back-reference is for — usually a query belongs elsewhere',
      ],
      hints: ['What becomes impossible, rather than what becomes illegal?'],
      explanation:
        'Compare with the model answer and mark your own. "The compiler allows it" is true of most design problems, which is why design is a separate skill from programming.',
    },
  ],
};

export const LLD_CURRICULUM: Curriculum<LldExercise> = {
  studioId: 'lld',
  title: 'Low-Level Design',
  units: [
    {
      id: 'lld-u1',
      title: 'Responsibilities and dependencies',
      summary: 'What a class is for, and what it should be allowed to know about.',
      lessons: [responsibility, abstractions],
    },
    {
      id: 'lld-u2',
      title: 'Relationships',
      summary: 'Inheritance that keeps its promise, and dependencies that point one way.',
      lessons: [substitution, coupling],
    },
  ],
};

export const LLD_CONTENT_VERSION = 'lld-v0.1.0';
