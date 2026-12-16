# Planted bug: the assignee can approve their own review, because the approval check reuses canBeChangedBy instead of canApprove.
# Task Management System (lld-38): the reference design in Python.
# The workflow is data (MOVES); an activity log listens to every change; sort orders are strategies.
from abc import ABC, abstractmethod

# Which moves are legal from each status.
MOVES = {
    "todo": ["in-progress"],
    "in-progress": ["todo", "in-review", "done"],
    "in-review": ["done", "in-progress"],
    "done": ["todo"],
}


def is_int(n):
    return isinstance(n, (int, float)) and not isinstance(n, bool) and float(n).is_integer()


class Task:
    def __init__(self, id, title, creator, priority, due, depends_on):
        self.id = id
        self.title = title
        self.creator = creator
        self.priority = priority
        self.due = due
        self.depends_on = depends_on
        self.status = "todo"
        self.assignee = None

    def can_approve(self, user):
        """Approving a review is the creator's call alone."""
        return user == self.creator

    def can_be_changed_by(self, user):
        return user == self.creator or user == self.assignee

    def waiting_for(self):
        return next((d for d in self.depends_on if d.status != "done"), None)

    def summary(self):
        return f"{self.id} [{self.status}, {self.priority}, due {self.due}]"


class TaskListener(ABC):
    @abstractmethod
    def on_change(self, task, entry): ...


class ActivityLog(TaskListener):
    def __init__(self):
        self.entries = {}

    def on_change(self, task, entry):
        self.entries.setdefault(task.id, []).append(entry)

    def of(self, task):
        return self.entries.get(task.id, [])


class SortOrder(ABC):
    @abstractmethod
    def key(self, task): ...


class ByDue(SortOrder):
    def key(self, task):
        return (task.due, task.id)


class ByPriority(SortOrder):
    RANK = {"high": 0, "medium": 1, "low": 2}

    def key(self, task):
        return (ByPriority.RANK[task.priority], task.due, task.id)


class TaskBoard:
    def __init__(self, log, listeners):
        self.log = log
        self.listeners = listeners
        self.tasks = []

    def create(self, id, title, creator, priority, due, deps):
        if any(x.id == id for x in self.tasks):
            raise ValueError(f"Duplicate task {id}")
        if not is_int(due) or due < 0:
            raise ValueError("Due day must be a whole number")
        # Dependencies must already exist, so a cycle can never be created.
        task = Task(id, title, creator, priority, due, [self.task(d) for d in deps])
        self.tasks.append(task)
        self.emit(task, f"created by {creator}")
        after = f" after {', '.join(deps)}" if deps else ""
        return f"{id}: {title} ({priority}, due {due}){after}"

    def assign(self, id, to, by):
        task = self.task(id)
        if by != task.creator:
            return f"refused: only {task.creator} can assign {id}"
        task.assignee = to
        self.emit(task, f"{by}: assigned to {to}")
        return f"{id} assigned to {to}"

    def move(self, id, to, by):
        if to not in MOVES:
            raise ValueError(f"Unknown status {to}")
        task = self.task(id)
        if not task.can_be_changed_by(by):
            return f"refused: {by} cannot change {id}"
        if to not in MOVES[task.status]:
            return f"refused: {id} cannot go from {task.status} to {to}"
        if task.status == "in-review" and to == "done" and not task.can_be_changed_by(by):
            return f"refused: only {task.creator} can approve {id}"
        blocker = task.waiting_for()
        if to == "in-progress" and blocker is not None:
            return f"refused: {id} waits for {blocker.id}"
        frm = task.status
        task.status = to
        self.emit(task, f"{by}: {frm} → {to}")
        unblocked = []
        if to == "done":
            unblocked = [
                f"{x.id} unblocked"
                for x in self.tasks
                if x.status == "todo" and task in x.depends_on and x.waiting_for() is None
            ]
        return " | ".join([f"{id}: {frm} → {to}", *unblocked])

    def list(self, assignee, status, order):
        hits = [x for x in self.tasks if (assignee is None or x.assignee == assignee) and (status is None or x.status == status)]
        if not hits:
            return "no tasks"
        return ", ".join(x.summary() for x in sorted(hits, key=order.key))

    def overdue(self, day):
        late = sorted((x for x in self.tasks if x.status != "done" and x.due < day), key=ByDue().key)
        if not late:
            return f"nothing overdue on day {day}"
        return f"overdue on day {day}: {', '.join(f'{x.id} (due {x.due})' for x in late)}"

    def history(self, id):
        task = self.task(id)
        return f"{id}: {'; '.join(self.log.of(task))}"

    def emit(self, task, entry):
        for l in self.listeners:
            l.on_change(task, entry)

    def task(self, id):
        x = next((y for y in self.tasks if y.id == id), None)
        if x is None:
            raise ValueError(f"Unknown task {id}")
        return x


def simulate(script):
    log = ActivityLog()
    board = TaskBoard(log, [log])
    out = []
    for o in script:
        op = o["op"]
        if op == "create":
            out.append(board.create(o["id"], o["title"], o["creator"], o["priority"], o.get("due"), o["dependsOn"]))
        elif op == "assign":
            out.append(board.assign(o["task"], o["to"], o["by"]))
        elif op == "move":
            out.append(board.move(o["task"], o["to"], o["by"]))
        elif op == "list":
            order = ByDue() if o.get("sort") == "due" else ByPriority()
            out.append(board.list(o.get("assignee"), o.get("status"), order))
        elif op == "overdue":
            out.append(board.overdue(o["day"]))
        elif op == "history":
            out.append(board.history(o["task"]))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
