// Planted bug: the assignee can approve their own review, because the approval check reuses canBeChangedBy instead of canApprove.
// Task Management System (lld-38), v2: requirement change "Add a review step."
// The workflow table gains an in-review status; only the creator may approve a review to done.
// The workflow is data (MOVES); an activity log listens to every change; sort orders are strategies.

// Which moves are legal from each status.
const MOVES = {
  todo: ['in-progress'],
  'in-progress': ['todo', 'in-review', 'done'],
  'in-review': ['done', 'in-progress'],
  done: ['todo'],
};

class Task {
  constructor(id, title, creator, priority, due, dependsOn) {
    this.id = id;
    this.title = title;
    this.creator = creator;
    this.priority = priority;
    this.due = due;
    this.dependsOn = dependsOn;
    this.status = 'todo';
    this.assignee = null;
  }
  canBeChangedBy(user) {
    return user === this.creator || user === this.assignee;
  }
  // Approving a review is the creator's call alone.
  canApprove(user) {
    return user === this.creator;
  }
  waitingFor() {
    return this.dependsOn.find((d) => d.status !== 'done');
  }
  summary() {
    return `${this.id} [${this.status}, ${this.priority}, due ${this.due}]`;
  }
}

class ActivityLog {
  constructor() {
    this.entries = new Map();
  }
  onChange(task, entry) {
    this.entries.set(task.id, [...(this.entries.get(task.id) ?? []), entry]);
  }
  of(task) {
    return this.entries.get(task.id) ?? [];
  }
}

class ByDue {
  compare(a, b) {
    return a.due - b.due || a.id.localeCompare(b.id);
  }
}

class ByPriority {
  static rank = { high: 0, medium: 1, low: 2 };
  compare(a, b) {
    return ByPriority.rank[a.priority] - ByPriority.rank[b.priority] || a.due - b.due || a.id.localeCompare(b.id);
  }
}

class TaskBoard {
  constructor(log, listeners) {
    this.log = log;
    this.listeners = listeners;
    this.tasks = [];
  }

  create(id, title, creator, priority, due, deps) {
    if (this.tasks.some((x) => x.id === id)) throw new Error(`Duplicate task ${id}`);
    if (!Number.isInteger(due) || due < 0) throw new Error('Due day must be a whole number');
    // Dependencies must already exist, so a cycle can never be created.
    const task = new Task(id, title, creator, priority, due, deps.map((d) => this.task(d)));
    this.tasks.push(task);
    this.emit(task, `created by ${creator}`);
    return `${id}: ${title} (${priority}, due ${due})${deps.length > 0 ? ` after ${deps.join(', ')}` : ''}`;
  }

  assign(id, to, by) {
    const task = this.task(id);
    if (by !== task.creator) return `refused: only ${task.creator} can assign ${id}`;
    task.assignee = to;
    this.emit(task, `${by}: assigned to ${to}`);
    return `${id} assigned to ${to}`;
  }

  move(id, to, by) {
    if (!(to in MOVES)) throw new Error(`Unknown status ${to}`);
    const task = this.task(id);
    if (!task.canBeChangedBy(by)) return `refused: ${by} cannot change ${id}`;
    if (!MOVES[task.status].includes(to)) return `refused: ${id} cannot go from ${task.status} to ${to}`;
    if (task.status === 'in-review' && to === 'done' && !task.canBeChangedBy(by)) return `refused: only ${task.creator} can approve ${id}`;
    const blocker = task.waitingFor();
    if (to === 'in-progress' && blocker !== undefined) return `refused: ${id} waits for ${blocker.id}`;
    const from = task.status;
    task.status = to;
    this.emit(task, `${by}: ${from} → ${to}`);
    const unblocked = to === 'done' ? this.tasks.filter((x) => x.status === 'todo' && x.dependsOn.includes(task) && x.waitingFor() === undefined).map((x) => `${x.id} unblocked`) : [];
    return [`${id}: ${from} → ${to}`, ...unblocked].join(' | ');
  }

  list(assignee, status, order) {
    const hits = this.tasks.filter((x) => (assignee === undefined || x.assignee === assignee) && (status === undefined || x.status === status));
    return hits.length === 0 ? 'no tasks' : [...hits].sort((a, b) => order.compare(a, b)).map((x) => x.summary()).join(', ');
  }

  overdue(day) {
    const late = this.tasks.filter((x) => x.status !== 'done' && x.due < day).sort((a, b) => new ByDue().compare(a, b));
    return late.length === 0 ? `nothing overdue on day ${day}` : `overdue on day ${day}: ${late.map((x) => `${x.id} (due ${x.due})`).join(', ')}`;
  }

  history(id) {
    const task = this.task(id);
    return `${id}: ${this.log.of(task).join('; ')}`;
  }

  emit(task, entry) {
    for (const l of this.listeners) l.onChange(task, entry);
  }
  task(id) {
    const x = this.tasks.find((y) => y.id === id);
    if (x === undefined) throw new Error(`Unknown task ${id}`);
    return x;
  }
}

function simulate(script) {
  const log = new ActivityLog();
  const board = new TaskBoard(log, [log]);
  return script.map((o) => {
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
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
