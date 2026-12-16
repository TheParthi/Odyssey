import { libraryApi } from './project-api.js';
import { libraryTool } from './project-library.js';
import { AUTHOR, type PlannedProject, type Project } from './project-types.js';

export type {
  DecisionPrompt,
  EngineKind,
  Milestone,
  PartStatus,
  PlannedProject,
  Project,
  ProjectPart,
  Work,
} from './project-types.js';

/**
 * The Project Engineering Lab (M10).
 *
 * `phase0.5/04-project-engineering-lab.md` fixes the shape: ten candidate projects, the same
 * **twelve-part structure** for each, an evaluation gate before project four, and a decision
 * journal as the module's core mechanic. All of that is preserved here.
 *
 * **Three projects are implemented** — the ceiling `04` §R23 sets with *"2–3 projects well at
 * v1.0, not ten"*. Each runs on a different engine, which is why there are three rather than
 * one long one: project 1 is Ody, project 2 is real PostgreSQL over the `library-v1` dataset,
 * and project 3 is a request handler held to HTTP's rules by `@odyssey/engine-http`. Both
 * capabilities projects 2 and 3 needed were missing and were built; neither was faked, and the
 * part that still cannot be delivered — deployment, in all three — says so by name.
 *
 * **Projects 4 to 10 sit behind the evaluation gate**, which `04` §9 records as not removable.
 * The gate has not been run, because running it needs learners who have finished one of these
 * three and no learner has. The seven are listed so the module's shape is visible and nothing
 * looks finished that is not.
 */

/* --------------------------------------------------------------- project 1 */

const taskTracker: Project = {
  id: 'proj-01-tracker',
  number: 1,
  title: 'A command-line task tracker',
  summary:
    'Build a task tracker end to end: storage, commands, tests, a bug to find and a requirement that changes under you.',
  dependsOn: 'Programming Foundations',
  provenance: AUTHOR,
  engine: 'ody',
  parts: [
    {
      n: 1,
      title: 'Requirements',
      status: 'implemented',
      body: 'A user wants to keep track of things to do. They should be able to add a task, see what is outstanding, and mark one done. That is the whole brief, and it is deliberately incomplete — it says nothing about ordering, duplicates, capitalisation, empty descriptions or what "outstanding" means once something is done. Write down the assumptions you make, because part 9 will test one of them.',
    },
    {
      n: 2,
      title: 'Non-functional requirements',
      status: 'implemented',
      body: 'One person, a few hundred tasks, on their own machine. That tells you what you do **not** need: no concurrency, no network, no index, no pagination. Recognising a constraint that is absent is as useful as recognising one that is present, and most over-engineering starts by assuming scale nobody asked for.',
    },
    {
      n: 3,
      title: 'Architecture',
      status: 'implemented',
      body: 'Small enough that the only real decision is how the data is shaped and where the behaviour lives — which is decision D1 below. Record your answer before you write code; part 9 reopens it.',
    },
    {
      n: 4,
      title: 'Data model',
      status: 'implemented',
      body: 'A task needs a description and whether it is done. It may need an id. Decision D2 asks whether you store a list of dictionaries or parallel lists, and that choice has consequences you will meet rather than be told about.',
    },
    {
      n: 5,
      title: 'API contract',
      status: 'implemented',
      body: 'The functions other code calls: `add(tasks, description)`, `outstanding(tasks)`, `complete(tasks, id)`. Each milestone fixes part of this contract, and the tests call exactly these names — which is itself the lesson that an interface is a promise.',
    },
    {
      n: 6,
      title: 'Milestones',
      status: 'implemented',
      body: 'Four vertical slices, each working on its own and each tested before the next. A slice that does not work is not a slice.',
    },
    {
      n: 7,
      title: 'Tests',
      status: 'implemented',
      body: 'Every milestone is marked by running your code against cases, including edge cases you did not choose. This is not grading — it is the same mechanism you would set up yourself, which is why it is visible rather than hidden.',
    },
    {
      n: 8,
      title: 'Debugging scenario',
      status: 'implemented',
      body: 'A version of `complete` that passes a careless test and is wrong. The symptom is realistic and the cause is not where the symptom is.',
    },
    {
      n: 9,
      title: 'Change request',
      status: 'implemented',
      body: 'A requirement arrives after the design is settled, chosen to interact with the decisions you recorded. Nothing is punished; the point is to see what an earlier choice cost.',
    },
    {
      n: 10,
      title: 'Quality review',
      status: 'implemented',
      body: 'A checklist against the code you actually wrote, to be answered honestly rather than scored.',
    },
    {
      n: 11,
      title: 'Deployment',
      status: 'not-implementable',
      body: 'The twelve-part structure ends with containerising the project, configuring it and running it.',
      absent:
        'Odyssey has no container, process or filesystem capability, and the Git and Tools material on build, containers, CI/CD, deployment and operations is not written yet. Simulating a deployment would teach the ceremony and none of the substance, so this part is absent rather than faked.',
    },
    {
      n: 12,
      title: 'Extensions',
      status: 'implemented',
      body: 'Due dates, priorities, search, undo, tags. Open-ended and unmarked — the point is to keep the design you built standing while it grows.',
    },
  ],
  milestones: [
    {
      id: 'm1',
      engine: 'ody',
      title: 'Add a task',
      goal: '`add(tasks, description)` returns the list with the new task on the end.',
      starter: 'def add(tasks, description):\n    ',
      cases: [
        {
          name: 'adds to an empty list',
          driver: 'print(len(add([], "write the report")))',
          check: { kind: 'output', expect: ['1'] },
        },
        {
          name: 'keeps what was already there',
          driver: 'first = add([], "a")\nprint(len(add(first, "b")))',
          check: { kind: 'output', expect: ['2'] },
        },
        {
          name: 'stores the description it was given',
          driver: 'print(add([], "buy milk")[0]["description"])',
          check: { kind: 'output', expect: ['buy milk'] },
        },
      ],
      hints: [
        'A task is a dictionary with a description and a done flag.',
        'Use `tasks.append(...)` then return the list.',
        'The tests read `task["description"]`, so use that key.',
      ],
    },
    {
      id: 'm2',
      engine: 'ody',
      title: 'List what is outstanding',
      goal: '`outstanding(tasks)` returns only the tasks that are not done.',
      starter:
        'def add(tasks, description):\n    tasks.append({"description": description, "done": False})\n    return tasks\n\ndef outstanding(tasks):\n    ',
      cases: [
        {
          name: 'a new task is outstanding',
          driver: 'print(len(outstanding(add([], "a"))))',
          check: { kind: 'output', expect: ['1'] },
        },
        {
          name: 'a done task is not',
          driver:
            'tasks = add([], "a")\ntasks[0]["done"] = True\nprint(len(outstanding(tasks)))',
          check: { kind: 'output', expect: ['0'] },
        },
        {
          name: 'an empty list has nothing outstanding',
          driver: 'print(len(outstanding([])))',
          check: { kind: 'output', expect: ['0'] },
        },
      ],
      hints: [
        'Build a new list and append the ones where `done` is False.',
        'Do not change the list you were given — the caller still needs it.',
      ],
    },
    {
      id: 'm3',
      engine: 'ody',
      title: 'Complete a task',
      goal: '`complete(tasks, index)` marks the task at that position done and returns the list.',
      starter:
        'def add(tasks, description):\n    tasks.append({"description": description, "done": False})\n    return tasks\n\ndef complete(tasks, index):\n    ',
      cases: [
        {
          name: 'marks the right one',
          driver:
            'tasks = add(add([], "a"), "b")\ncomplete(tasks, 0)\nprint(tasks[0]["done"])\nprint(tasks[1]["done"])',
          check: { kind: 'output', expect: ['True', 'False'] },
        },
        {
          name: 'leaves an out-of-range index alone rather than crashing',
          driver: 'tasks = add([], "a")\ncomplete(tasks, 9)\nprint(len(tasks))',
          check: { kind: 'output', expect: ['1'] },
        },
      ],
      hints: [
        'Check the index is inside the list before using it.',
        'The requirements never said what happens for a bad index — you decided. Write the assumption down.',
      ],
    },
    {
      id: 'm4',
      engine: 'ody',
      title: 'Report',
      goal: '`report(tasks)` returns a line like `2 of 3 done`.',
      starter:
        'def add(tasks, description):\n    tasks.append({"description": description, "done": False})\n    return tasks\n\ndef report(tasks):\n    ',
      cases: [
        {
          name: 'counts both parts',
          driver:
            'tasks = add(add(add([], "a"), "b"), "c")\ntasks[0]["done"] = True\ntasks[1]["done"] = True\nprint(report(tasks))',
          check: { kind: 'output', expect: ['2 of 3 done'] },
        },
        {
          name: 'handles an empty list without dividing by anything',
          driver: 'print(report([]))',
          check: { kind: 'output', expect: ['0 of 0 done'] },
        },
      ],
      hints: [
        'Count the done ones, then use `len` for the total.',
        'Numbers need `str(...)` before joining them to text.',
        'The empty case is there because counting code usually breaks on it.',
      ],
    },
  ],
  decisions: [
    {
      id: 'd1',
      at: 'Part 3 — architecture',
      question: 'Where does the behaviour live?',
      options: [
        'Plain functions over a list of dictionaries',
        'A Task class and a TaskList class',
      ],
      consequence: {
        'Plain functions over a list of dictionaries':
          'The change request adds a field. Your functions keep working because a dictionary takes a new key without complaint — and nothing stops a caller spelling the key wrong, which is the cost you accepted.',
        'A Task class and a TaskList class':
          'The change request adds a field. You edit one constructor and the type carries it everywhere — and you had to write two classes for four functions, which is the cost you accepted.',
      },
    },
    {
      id: 'd2',
      at: 'Part 4 — data model',
      question: 'How is a task stored?',
      options: [
        'One dictionary per task',
        'Two parallel lists, descriptions and flags',
      ],
      consequence: {
        'One dictionary per task':
          'Adding a field is one more key, and nothing can fall out of step. You pay a little memory and a little indirection.',
        'Two parallel lists, descriptions and flags':
          'Adding a field means a third list that must stay the same length as the other two, kept in step by hand on every operation. This is the choice the change request is hardest on, and finding that out is the point.',
      },
    },
  ],
  defect: {
    engine: 'ody',
    symptom:
      'A user reports that completing a task sometimes marks the wrong one. It works when they try it on a fresh list, and goes wrong after they have completed something earlier in the session.',
    starter: [
      'def add(tasks, description):',
      '    tasks.append({"description": description, "done": False})',
      '    return tasks',
      '',
      'def outstanding(tasks):',
      '    out = []',
      '    for t in tasks:',
      '        if t["done"] == False:',
      '            out.append(t)',
      '    return out',
      '',
      '# The bug is in here somewhere.',
      'def complete(tasks, index):',
      '    pending = outstanding(tasks)',
      '    if index < len(pending):',
      '        pending[index]["done"] = True',
      '    return tasks',
    ].join('\n'),
    cases: [
      {
        name: 'completing the first task twice completes two different tasks',
        driver: [
          'tasks = add(add(add([], "a"), "b"), "c")',
          'complete(tasks, 0)',
          'complete(tasks, 0)',
          'print(tasks[0]["done"])',
          'print(tasks[1]["done"])',
          'print(tasks[2]["done"])',
        ].join('\n'),
        check: { kind: 'output', expect: ['True', 'False', 'False'] },
      },
      {
        name: 'the index still refers to the original list',
        driver: [
          'tasks = add(add([], "a"), "b")',
          'complete(tasks, 0)',
          'complete(tasks, 1)',
          'print(tasks[1]["done"])',
        ].join('\n'),
        check: { kind: 'output', expect: ['True'] },
      },
    ],
    hints: [
      'Run it and read the output before changing anything. Which task actually got completed?',
      'What does `index` mean to the caller, and what does it mean inside `complete`?',
      '`outstanding` returns a shorter list after something is done. The positions have shifted.',
    ],
    explanation:
      'The index means a position in the **whole** list to the caller, and a position in the **outstanding** list inside `complete`. They agree until something is completed, and then they silently diverge — which is why it works on a fresh list. The fix is to index `tasks` directly. The deeper lesson is that the bug is in an assumption shared between two functions, not in a line of either.',
  },
  change: {
    engine: 'ody',
    request:
      'The user now wants to see tasks in priority order: high first, then normal. Existing tasks should count as normal. Add `priority` to a task and make `outstanding(tasks)` return high-priority tasks before normal ones, preserving the order within each group.',
    starter: [
      'def add(tasks, description):',
      '    tasks.append({"description": description, "done": False})',
      '    return tasks',
      '',
      'def outstanding(tasks):',
      '    out = []',
      '    for t in tasks:',
      '        if t["done"] == False:',
      '            out.append(t)',
      '    return out',
    ].join('\n'),
    cases: [
      {
        name: 'a task with no priority still works, and counts as normal',
        driver: 'tasks = add([], "a")\nprint(len(outstanding(tasks)))',
        check: { kind: 'output', expect: ['1'] },
      },
      {
        name: 'high priority comes first',
        driver: [
          'tasks = add(add([], "normal one"), "urgent one")',
          'tasks[1]["priority"] = "high"',
          'print(outstanding(tasks)[0]["description"])',
        ].join('\n'),
        check: { kind: 'output', expect: ['urgent one'] },
      },
      {
        name: 'order within a group is preserved',
        driver: [
          'tasks = add(add(add([], "a"), "b"), "c")',
          'tasks[2]["priority"] = "high"',
          'result = outstanding(tasks)',
          'print(result[1]["description"])',
          'print(result[2]["description"])',
        ].join('\n'),
        check: { kind: 'output', expect: ['a', 'b'] },
      },
    ],
    hints: [
      'Existing tasks have no `priority` key at all. `t.get("priority", "normal")` handles that.',
      'Two passes is simplest: collect the high ones, then the normal ones, then join the lists.',
      'Now reopen your journal. Did D1 and D2 make this easy or fiddly? That is the whole exercise.',
    ],
  },
  review: [
    'Does every function do one thing you can name without using "and"?',
    'Does any function change a list its caller still owns, without saying so?',
    'What happens on an empty list, a missing key, and an index out of range — and did you decide those, or did they just happen?',
    'Would your tests have caught the defect in part 8 before a user did?',
    'Which assumption from part 1 did the change request break?',
    'If you came back in six months, which decision would you most want the journal entry for?',
  ],
};

/* ------------------------------------------------------- the rest of M10 */

/**
 * The evaluation gate, from `04-project-engineering-lab.md` §9.
 *
 * It sits between project 3 and project 4 and it is **not removable**: the point of building
 * two or three projects first is to find out whether the twelve-part structure teaches anything
 * before another seven are written to the same pattern. The three conditions below are what the
 * gate asks. None of them can be answered by engineering — each needs a learner who has
 * finished a project — so all three are open, and `docs/validation/18-external-validation-register.md`
 * carries them with the other person-dependent gates rather than leaving them here to be
 * mistaken for a to-do list.
 */
export const EVALUATION_GATE: ReadonlyArray<{
  readonly id: string;
  readonly question: string;
  readonly evidenceNeeded: string;
}> = [
  {
    id: 'G1',
    question:
      'Did learners finish a project, and did the twelve parts carry them or get in the way?',
    evidenceNeeded:
      'At least three learners through one project end to end, with the parts they skipped recorded.',
  },
  {
    id: 'G2',
    question: 'Did the decision journal change what a learner did, or was it a form to fill in?',
    evidenceNeeded:
      'Journal entries from real learners, and what they said at part 9 when the consequence appeared.',
  },
  {
    id: 'G3',
    question: 'Is the absent deployment part a gap learners notice and mind?',
    evidenceNeeded: 'Learner reports naming it, rather than our assumption that it matters.',
  },
];

export interface PlannedProjectEntry extends PlannedProject {
  readonly behindGate: boolean;
}

/**
 * The seven candidates from `04-project-engineering-lab.md` §4 that are not implemented.
 *
 * Every one of them is behind the evaluation gate, and the reason each is not built is the
 * reason, not a placeholder: four and five need the gate, six and seven need M06, and so on.
 */
export const PLANNED_PROJECTS: ReadonlyArray<PlannedProjectEntry> = [
  {
    number: 4,
    title: 'Authentication and authorisation',
    dependsOn: 'Git and Tools: HTTP and APIs',
    why: 'Waits for the first projects to be evaluated with learners. What it needs to run exists; a fourth project in this pattern is not written until then.',
    behindGate: true,
  },
  {
    number: 5,
    title: 'E-commerce backend',
    dependsOn: 'SQL, Low-Level Design',
    why: 'Waits for that evaluation. Both engines it needs are built, so it is the first candidate afterwards.',
    behindGate: true,
  },
  {
    number: 6,
    title: 'Food-delivery order service',
    dependsOn: 'Low-Level Design',
    why: 'Waits for that evaluation.',
    behindGate: true,
  },
  {
    number: 7,
    title: 'Chat service',
    dependsOn: 'System Design',
    why: 'Waits for that evaluation, and concurrency is not in the first release.',
    behindGate: true,
  },
  {
    number: 8,
    title: 'Notification system',
    dependsOn: 'System Design',
    why: 'Waits for that evaluation, and concurrency is not in the first release.',
    behindGate: true,
  },
  {
    number: 9,
    title: 'Ride-booking matching',
    dependsOn: 'System Design',
    why: 'Waits for that evaluation, and concurrency is not in the first release.',
    behindGate: true,
  },
  {
    number: 10,
    title: 'Distributed service split',
    dependsOn: 'System Design, Git and Tools',
    why: 'Waits for that evaluation, and it needs the Git and Tools material on deployment and operations, which is not written yet.',
    behindGate: true,
  },
];

export const PROJECTS: ReadonlyArray<Project> = [taskTracker, libraryTool, libraryApi];
export const PROJECTS_CONTENT_VERSION = 'proj-v0.3.0';
