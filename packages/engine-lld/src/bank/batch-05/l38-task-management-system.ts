import { lldCredit, t, type LldProblem } from '../types.js';

export type Priority = 'high' | 'medium' | 'low';
export type Status = 'todo' | 'in-progress' | 'done';

export type TaskOp =
  | { readonly op: 'create'; readonly id: string; readonly title: string; readonly creator: string; readonly priority: Priority; readonly due: number; readonly dependsOn: ReadonlyArray<string> }
  | { readonly op: 'assign'; readonly task: string; readonly to: string; readonly by: string }
  | { readonly op: 'move'; readonly task: string; readonly to: Status; readonly by: string }
  | { readonly op: 'list'; readonly assignee?: string; readonly status?: Status; readonly sort: 'due' | 'priority' }
  | { readonly op: 'overdue'; readonly day: number }
  | { readonly op: 'history'; readonly task: string };

/** The workflow as data: which moves are legal from each status. */
const MOVES: Readonly<Record<Status, ReadonlyArray<Status>>> = {
  todo: ['in-progress'],
  'in-progress': ['todo', 'done'],
  done: ['todo'],
};

class Task {
  status: Status = 'todo';
  assignee: string | null = null;
  constructor(readonly id: string, readonly title: string, readonly creator: string, readonly priority: Priority, readonly due: number, readonly dependsOn: ReadonlyArray<Task>) {}
  canBeChangedBy(user: string): boolean {
    return user === this.creator || user === this.assignee;
  }
  waitingFor(): Task | undefined {
    return this.dependsOn.find((d) => d.status !== 'done');
  }
  summary(): string {
    return `${this.id} [${this.status}, ${this.priority}, due ${String(this.due)}]`;
  }
}

/** Observer: hears every change to a task. */
interface TaskListener {
  onChange(task: Task, entry: string): void;
}

class ActivityLog implements TaskListener {
  private readonly entries = new Map<string, string[]>();
  onChange(task: Task, entry: string): void {
    this.entries.set(task.id, [...(this.entries.get(task.id) ?? []), entry]);
  }
  of(task: Task): ReadonlyArray<string> {
    return this.entries.get(task.id) ?? [];
  }
}

interface TaskOrder {
  compare(a: Task, b: Task): number;
}

class ByDue implements TaskOrder {
  compare(a: Task, b: Task): number {
    return a.due - b.due || a.id.localeCompare(b.id);
  }
}

class ByPriority implements TaskOrder {
  private static readonly rank: Readonly<Record<Priority, number>> = { high: 0, medium: 1, low: 2 };
  compare(a: Task, b: Task): number {
    return ByPriority.rank[a.priority] - ByPriority.rank[b.priority] || a.due - b.due || a.id.localeCompare(b.id);
  }
}

class TaskBoard {
  private readonly tasks: Task[] = [];
  constructor(readonly log: ActivityLog, private readonly listeners: ReadonlyArray<TaskListener>) {}

  create(id: string, title: string, creator: string, priority: Priority, due: number, deps: ReadonlyArray<string>): string {
    if (this.tasks.some((x) => x.id === id)) throw new Error(`Duplicate task ${id}`);
    if (!Number.isInteger(due) || due < 0) throw new Error('Due day must be a whole number');
    // Dependencies must already exist, so a cycle can never be created.
    const task = new Task(id, title, creator, priority, due, deps.map((d) => this.task(d)));
    this.tasks.push(task);
    this.emit(task, `created by ${creator}`);
    return `${id}: ${title} (${priority}, due ${String(due)})${deps.length > 0 ? ` after ${deps.join(', ')}` : ''}`;
  }

  assign(id: string, to: string, by: string): string {
    const task = this.task(id);
    if (by !== task.creator) return `refused: only ${task.creator} can assign ${id}`;
    task.assignee = to;
    this.emit(task, `${by}: assigned to ${to}`);
    return `${id} assigned to ${to}`;
  }

  move(id: string, to: Status, by: string): string {
    if (!(to in MOVES)) throw new Error(`Unknown status ${to}`);
    const task = this.task(id);
    if (!task.canBeChangedBy(by)) return `refused: ${by} cannot change ${id}`;
    if (!MOVES[task.status].includes(to)) return `refused: ${id} cannot go from ${task.status} to ${to}`;
    const blocker = task.waitingFor();
    if (to === 'in-progress' && blocker !== undefined) return `refused: ${id} waits for ${blocker.id}`;
    const from = task.status;
    task.status = to;
    this.emit(task, `${by}: ${from} → ${to}`);
    const unblocked = to === 'done' ? this.tasks.filter((x) => x.status === 'todo' && x.dependsOn.includes(task) && x.waitingFor() === undefined).map((x) => `${x.id} unblocked`) : [];
    return [`${id}: ${from} → ${to}`, ...unblocked].join(' | ');
  }

  list(assignee: string | undefined, status: Status | undefined, order: TaskOrder): string {
    const hits = this.tasks.filter((x) => (assignee === undefined || x.assignee === assignee) && (status === undefined || x.status === status));
    return hits.length === 0 ? 'no tasks' : [...hits].sort((a, b) => order.compare(a, b)).map((x) => x.summary()).join(', ');
  }

  overdue(day: number): string {
    const late = this.tasks.filter((x) => x.status !== 'done' && x.due < day).sort((a, b) => new ByDue().compare(a, b));
    return late.length === 0 ? `nothing overdue on day ${String(day)}` : `overdue on day ${String(day)}: ${late.map((x) => `${x.id} (due ${String(x.due)})`).join(', ')}`;
  }

  history(id: string): string {
    const task = this.task(id);
    return `${id}: ${this.log.of(task).join('; ')}`;
  }

  private emit(task: Task, entry: string): void {
    for (const l of this.listeners) l.onChange(task, entry);
  }
  private task(id: string): Task {
    const x = this.tasks.find((y) => y.id === id);
    if (x === undefined) throw new Error(`Unknown task ${id}`);
    return x;
  }
}

function simulate(ops: ReadonlyArray<TaskOp>): string[] {
  const log = new ActivityLog();
  const board = new TaskBoard(log, [log]);
  return ops.map((o) => {
    switch (o.op) {
      case 'create':
        return board.create(o.id, o.title, o.creator, o.priority, o.due, o.dependsOn);
      case 'assign':
        return board.assign(o.task, o.to, o.by);
      case 'move':
        return board.move(o.task, o.to, o.by);
      case 'list':
        return board.list(o.assignee, o.status, o.sort === 'due' ? new ByDue() : new ByPriority());
      case 'overdue':
        return board.overdue(o.day);
      case 'history':
        return board.history(o.task);
    }
  });
}

const source = { number: 38, title: 'Task Management System', level: 'Easy', origin: 'added-from-public-list' } as const;
const create = (id: string, title: string, priority: Priority, due: number, dependsOn: string[] = []): TaskOp => ({ op: 'create', id, title, creator: 'ana', priority, due, dependsOn });
const move = (task: string, to: Status, by: string): TaskOp => ({ op: 'move', task, to, by });

export const l38: LldProblem<ReadonlyArray<TaskOp>, string[]> = {
  id: 'lld-38',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — task management system', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/task-management-system.md' },
    { label: 'techinterview.org — LLD task management system', url: 'https://techinterview.org/lld-task-management-system/' },
  ]),
  statement:
    'Design a small task tracker for a team: tasks have a title, creator, assignee, priority, due day and dependencies on earlier tasks. Tasks move through todo → in progress → done (and can go back), but cannot start while a dependency is unfinished; finishing a task announces which tasks it unblocked. Only the creator assigns; only the creator or assignee moves a task. Lists can be filtered and sorted, overdue work reported, and every change is kept in a history.',
  functional: ['Create tasks with priority, due day and dependencies.', 'Assign (creator only); move by allowed transitions (creator or assignee).', 'Refuse starting a task whose dependency is not done; report unblocked tasks.', 'List with filters and sort orders; report overdue tasks.', 'Show a task’s history.'],
  nonFunctional: ['Workflow rules are data, easy to change.', 'No dependency cycles possible.', 'History is complete and ordered.'],
  clarifying: [
    { question: 'Can done tasks reopen?', assumption: 'Yes, back to todo.' },
    { question: 'What is overdue?', assumption: 'Not done and due before the given day.' },
    { question: 'How are cycles prevented?', assumption: 'Dependencies may only name tasks that already exist.' },
  ],
  entities: [
    { name: 'TaskBoard', responsibility: 'Facade: create, assign, move, list, overdue, history.' },
    { name: 'Task', responsibility: 'Fields, permission check, first unfinished dependency.' },
    { name: 'TaskListener', responsibility: 'Hears every change.' },
    { name: 'ActivityLog', responsibility: 'Keeps history per task.' },
    { name: 'TaskOrder', responsibility: 'Sort order for lists.' },
    { name: 'ByDue', responsibility: 'Earliest due first.' },
    { name: 'ByPriority', responsibility: 'High first, then due.' },
  ],
  relationships: [
    { from: 'TaskBoard', to: 'Task', kind: 'composition', multiplicity: '1 → 0..*', why: 'Every task on the board.' },
    { from: 'Task', to: 'Task', kind: 'association', multiplicity: '0..* → 0..* (depends on)', why: 'Ordering between tasks.' },
    { from: 'TaskBoard', to: 'TaskListener', kind: 'aggregation', multiplicity: '1 → 0..*', why: 'Told about changes.' },
    { from: 'ActivityLog', to: 'TaskListener', kind: 'realization', multiplicity: '', why: 'One reaction to changes.' },
    { from: 'ByDue', to: 'TaskOrder', kind: 'realization', multiplicity: '', why: 'One sort order.' },
    { from: 'ByPriority', to: 'TaskOrder', kind: 'realization', multiplicity: '', why: 'One sort order.' },
    { from: 'TaskBoard', to: 'TaskOrder', kind: 'dependency', multiplicity: '', why: 'Chosen per list call.' },
  ],
  model: {
    types: [
      t('board', 'TaskBoard', 'class', ['create:tasks', 'assign:tasks', 'move:tasks', 'list:tasks', 'overdue:tasks', 'history:tasks'], [['tasks', 'task'], ['listeners', 'lis']]),
      t('task', 'Task', 'class', ['canBeChangedBy:task', 'waitingFor:task', 'summary:task'], [['dependsOn', null]]),
      t('lis', 'TaskListener', 'interface', ['onChange:history']),
      t('log', 'ActivityLog', 'class', ['onChange:history', 'of:history'], [], ['lis']),
      t('order', 'TaskOrder', 'interface', ['compare:sorting']),
      t('due', 'ByDue', 'class', ['compare:sorting'], [], ['order']),
      t('prio', 'ByPriority', 'class', ['compare:sorting'], [], ['order']),
    ],
  },
  patterns: [
    { name: 'State machine as a table', where: 'MOVES', why: 'Adding a status (e.g. review) is a data change.' },
    { name: 'Observer', where: 'TaskListener / ActivityLog', why: 'History, notifications and metrics subscribe to changes without the board knowing them.' },
    { name: 'Strategy', where: 'TaskOrder', why: 'Each view chooses its own sort.' },
  ],
  simulate,
  code: [
    { src: "  'in-progress': ['todo', 'done'],", what: 'Allowed moves from in progress.', why: 'The workflow is visible in one place.', how: 'move() checks membership.' },
    { src: '// Dependencies must already exist, so a cycle can never be created.', what: 'Cycle prevention by construction.', why: 'No graph search needed.', how: 'Dependencies are resolved at creation.' },
    { src: 'if (!task.canBeChangedBy(by)) return `refused: ${by} cannot change ${id}`;', what: 'Only creator or assignee may move.', why: 'Stops accidental edits by others.', how: 'Checked before the workflow rules.' },
    { src: "if (to === 'in-progress' && blocker !== undefined) return `refused: ${id} waits for ${blocker.id}`;", what: 'Dependency gate.', why: 'Starting early causes rework.', how: 'Names the first unfinished dependency.' },
    { src: "const unblocked = to === 'done' ? this.tasks.filter((x) => x.status === 'todo' && x.dependsOn.includes(task) && x.waitingFor() === undefined).map((x) => `${x.id} unblocked`) : [];", what: 'Announce newly startable tasks.', why: 'People waiting should know at once.', how: 'Only tasks with every dependency done.' },
  ],
  sample: [create('T1', 'Design schema', 'high', 5), create('T2', 'Build API', 'medium', 8, ['T1'])],
  cases: [
    {
      name: 'dependencies, unblocking, sorted lists',
      kind: 'example',
      input: [create('T1', 'Design schema', 'high', 5), create('T2', 'Build API', 'medium', 8, ['T1']), create('T3', 'Write docs', 'low', 6), { op: 'assign', task: 'T1', to: 'bo', by: 'ana' }, { op: 'assign', task: 'T2', to: 'bo', by: 'ana' }, move('T2', 'in-progress', 'bo'), move('T1', 'in-progress', 'bo'), move('T1', 'done', 'bo'), move('T2', 'in-progress', 'bo'), { op: 'list', assignee: 'bo', sort: 'priority' }, { op: 'list', sort: 'due' }],
      expected: [
        'T1: Design schema (high, due 5)',
        'T2: Build API (medium, due 8) after T1',
        'T3: Write docs (low, due 6)',
        'T1 assigned to bo',
        'T2 assigned to bo',
        'refused: T2 waits for T1',
        'T1: todo → in-progress',
        'T1: in-progress → done | T2 unblocked',
        'T2: todo → in-progress',
        'T1 [done, high, due 5], T2 [in-progress, medium, due 8]',
        'T1 [done, high, due 5], T3 [todo, low, due 6], T2 [in-progress, medium, due 8]',
      ],
      why: 'T2 cannot start until T1 is done; finishing T1 announces T2.',
    },
    {
      name: 'overdue, reopening, history',
      kind: 'edge',
      input: [create('T1', 'Fix bug', 'high', 3), create('T2', 'Release', 'medium', 4, ['T1']), { op: 'overdue', day: 5 }, move('T1', 'in-progress', 'ana'), move('T1', 'done', 'ana'), { op: 'overdue', day: 5 }, move('T1', 'todo', 'ana'), { op: 'history', task: 'T1' }],
      expected: [
        'T1: Fix bug (high, due 3)',
        'T2: Release (medium, due 4) after T1',
        'overdue on day 5: T1 (due 3), T2 (due 4)',
        'T1: todo → in-progress',
        'T1: in-progress → done | T2 unblocked',
        'overdue on day 5: T2 (due 4)',
        'T1: done → todo',
        'T1: created by ana; ana: todo → in-progress; ana: in-progress → done; ana: done → todo',
      ],
      why: 'Done tasks are never overdue; reopening is a legal move and is recorded.',
    },
    {
      name: 'permissions and illegal moves',
      kind: 'failure',
      input: [create('T1', 'Plan', 'low', 9), { op: 'assign', task: 'T1', to: 'bo', by: 'cy' }, move('T1', 'done', 'ana'), move('T1', 'in-progress', 'cy'), { op: 'list', status: 'done', sort: 'due' }, { op: 'history', task: 'T1' }],
      expected: ['T1: Plan (low, due 9)', 'refused: only ana can assign T1', 'refused: T1 cannot go from todo to done', 'refused: cy cannot change T1', 'no tasks', 'T1: created by ana'],
      why: 'Refusals leave no history entries.',
    },
  ],
  invalid: [
    { name: 'unknown dependency', input: [create('T1', 'x', 'low', 1, ['T9'])], error: 'Unknown task T9', why: 'Dependencies must exist (this also prevents cycles).' },
    { name: 'duplicate id', input: [create('T1', 'x', 'low', 1), create('T1', 'y', 'low', 1)], error: 'Duplicate task', why: 'Ids are unique.' },
    { name: 'unknown status', input: [create('T1', 'x', 'low', 1), { op: 'move', task: 'T1', to: 'review' as Status, by: 'ana' }], error: 'Unknown status', why: 'Not in the workflow.' },
  ],
  edgeCases: ['A task depending on two tasks (unblocked only after both).', 'Reopening a dependency after its dependant started.', 'Equal due days in sorting.', 'Unassigned task moved by its creator.'],
  extensions: ['Subtasks that roll up progress.', 'A review status between in progress and done.', 'Notifications to the assignee as a second listener.', 'Recurring tasks.'],
  alternatives: [
    { name: 'State classes per status', tradeoff: 'Good when statuses carry behaviour; heavier than a table for plain transitions.' },
    { name: 'Allow arbitrary dependency edits with cycle detection', tradeoff: 'More flexible; needs graph checks on every edit.' },
  ],
  tradeoffs: [
    { decision: 'Workflow', chose: 'Transition table', gaveUp: 'Per-status behaviour hooks.' },
    { decision: 'Dependencies', chose: 'Only existing tasks, fixed at creation', gaveUp: 'Adding dependencies later.' },
  ],
  hints: ['Write the allowed moves between statuses as a table.', 'How can you guarantee dependencies never form a cycle without searching?', 'A Task with dependencies, a transition table, permission and dependency checks in move(), an observer log, and sort strategies.'],
  rubric: [
    { dimension: 'Workflow', weak: 'Any status allowed.', solid: 'Some checks.', strong: 'Explicit table with clear refusals.' },
    { dimension: 'Dependencies', weak: 'None.', solid: 'Checked.', strong: 'Checked, cycle-free by construction, unblock notices.' },
    { dimension: 'Permissions', weak: 'Anyone.', solid: 'Creator only.', strong: 'Assign vs move separated.' },
    { dimension: 'Views', weak: 'Unsorted dump.', solid: 'Filters.', strong: 'Filters, sort strategies, overdue report, history.' },
  ],
  requirementChanges: [
    { change: 'Add a review step.', impact: 'New status.', response: 'MOVES gains review: in-progress → review → done/in-progress.' },
    { change: 'Email the assignee on every change.', impact: 'New reaction.', response: 'An EmailListener added to listeners.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'T3 depends on T1 and T2. T1 is done. T2 moves to done. Output?', options: ['T2: in-progress → done | T3 unblocked', 'T2: in-progress → done', 'refused'], answer: 0, why: 'Both dependencies are now done.' },
    { competency: 'conceptual', prompt: 'Why do refused moves not appear in history?', answer: 'History records changes that happened; a refusal changed nothing, so the task’s timeline stays accurate.', why: 'Events follow state changes.' },
  ],
};
