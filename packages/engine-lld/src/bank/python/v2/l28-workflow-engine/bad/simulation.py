# Planted bug: AlwaysRun never waits, so the cleanup step runs in the first round before the steps it follows have finished.
# Workflow Engine (lld-28): the reference design in Python.
from abc import ABC, abstractmethod
from dataclasses import dataclass


def is_int(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and float(x).is_integer()


@dataclass
class Decision:
    kind: str  # "wait", "run" or "skip"
    reason: str = ""


class RunCondition(ABC):
    @abstractmethod
    def decide(self, deps): ...


class AllDepsOk(RunCondition):
    def decide(self, deps):
        if any(s == "pending" for _, s in deps):
            return Decision("wait")
        bad = next(((d, s) for d, s in deps if s != "ok"), None)
        return Decision("run") if bad is None else Decision("skip", f"{bad[0]} not ok")


class AlwaysRun(RunCondition):
    """A cleanup step: once everything it follows is finished, it runs, whatever the outcome."""

    def decide(self, deps):
        return Decision("run")


class AnyDepFailed(RunCondition):
    """A compensation step: runs only if something it follows failed."""

    def decide(self, deps):
        if any(s == "pending" for _, s in deps):
            return Decision("wait")
        return Decision("run") if any(s == "failed" for _, s in deps) else Decision("skip", "nothing failed")


class StepDefinition:
    def __init__(self, id_, after, retries, condition):
        self.id = id_
        self.after = after
        self.retries = retries
        self.condition = condition

    def depends_on(self, other):
        return other in self.after


class WorkflowDefinition:
    def __init__(self, name, steps):
        self.levels = []
        self.name = name
        self.steps = steps
        ids = set()
        for s in steps:
            if s.id in ids:
                raise ValueError(f"Duplicate step {s.id}")
            ids.add(s.id)
        for s in steps:
            for d in s.after:
                if d not in ids:
                    raise ValueError(f"Step {s.id} depends on unknown step {d}")
        # Kahn's algorithm, one level at a time: a level holds the steps whose dependencies are all in earlier levels.
        placed = set()
        while len(placed) < len(steps):
            level = [s.id for s in steps if s.id not in placed and all(d in placed for d in s.after)]
            if not level:
                rest = ", ".join(s.id for s in steps if s.id not in placed)
                raise ValueError(f"Cycle in {name} among {rest}")
            placed.update(level)
            self.levels.append(level)

    def describe(self):
        return f"{self.name}: {' → '.join(', '.join(l) for l in self.levels)}"


class StepExecutor(ABC):
    @abstractmethod
    def execute(self, step_id): ...


class ScriptedExecutor(StepExecutor):
    def __init__(self, outcomes):
        self.queues = {k: list(v) for k, v in outcomes.items()}

    def execute(self, step_id):
        q = self.queues.get(step_id)
        return q.pop(0) if q else "ok"


class WorkflowRun:
    def __init__(self, id_, definition, executor):
        self.states = {}
        self.failures = {}
        self.round = 0
        self.id = id_
        self.definition = definition
        self.executor = executor
        for s in definition.steps:
            self.states[s.id] = "pending"
            self.failures[s.id] = 0

    def state(self, id_):
        return self.states.get(id_, "pending")

    def decide(self, s):
        return s.condition.decide([(d, self.state(d)) for d in s.after])

    def finished(self):
        return all(s != "pending" for s in self.states.values())

    def result(self):
        if not self.finished():
            return "running"
        failed = [s.id for s in self.definition.steps if self.state(s.id) == "failed"]
        return "succeeded" if not failed else f"failed ({', '.join(failed)})"

    def advance(self):
        """One round: every step that is ready now runs once; then skips cascade until nothing changes."""
        self.round += 1
        ready = [s for s in self.definition.steps if self.state(s.id) == "pending" and self.decide(s).kind == "run"]
        ran = []
        for s in ready:
            if self.executor.execute(s.id) == "ok":
                self.states[s.id] = "ok"
                ran.append(f"{s.id} ok")
                continue
            n = self.failures.get(s.id, 0) + 1
            self.failures[s.id] = n
            if n <= s.retries:
                ran.append(f"{s.id} failed, retrying ({n} of {s.retries})")
                continue
            self.states[s.id] = "failed"
            ran.append(f"{s.id} failed")
        skipped = []
        changed = True
        while changed:
            changed = False
            for s in self.definition.steps:
                if self.state(s.id) != "pending":
                    continue
                d = self.decide(s)
                if d.kind == "skip":
                    self.states[s.id] = "skipped"
                    skipped.append(f"{s.id} skipped ({d.reason})")
                    changed = True
        body = "; ".join([", ".join(ran), *([", ".join(skipped)] if skipped else [])])
        tail = f" | {self.id} {self.result()}" if self.finished() else ""
        return f"{self.id} round {self.round}: {body}{tail}"

    def status(self):
        steps = ", ".join(f"{s.id} {self.state(s.id)}" for s in self.definition.steps)
        return f"{self.id} {self.result().split(' ')[0]} — {steps}"


class WorkflowEngine:
    def __init__(self):
        self.defs = {}
        self.runs = {}

    def define(self, name, specs):
        steps = []
        for s in specs:
            retries = s.get("retries")
            if not is_int(retries) or retries < 0:
                raise ValueError("Retries must be a whole number of at least 0")
            cond = AnyDepFailed() if s.get("runIf") == "any-failed" else AlwaysRun() if s.get("runIf") == "always" else AllDepsOk()
            steps.append(StepDefinition(s.get("id"), s.get("after"), int(retries), cond))
        d = WorkflowDefinition(name, steps)
        self.defs[name] = d
        return d.describe()

    def start(self, run_id, workflow, outcomes):
        d = self.defs.get(workflow)
        if d is None:
            raise ValueError(f"Unknown workflow {workflow}")
        for k in outcomes:
            if not any(s.id == k for s in d.steps):
                raise ValueError(f"Unknown step {k} in outcomes")
        if run_id in self.runs:
            return f"refused: run {run_id} already exists"
        self.runs[run_id] = WorkflowRun(run_id, d, ScriptedExecutor(outcomes))
        return f"{run_id} started ({workflow})"

    def step(self, run_id):
        run = self.run(run_id)
        if run.finished():
            return f"refused: {run_id} already finished"
        return run.advance()

    def status(self, run_id):
        return self.run(run_id).status()

    def run(self, id_):
        r = self.runs.get(id_)
        if r is None:
            raise ValueError(f"Unknown run {id_}")
        return r


def simulate(ops):
    engine = WorkflowEngine()
    out = []
    for o in ops:
        op = o.get("op")
        if op == "define":
            out.append(engine.define(o.get("workflow"), o.get("steps")))
        elif op == "start":
            out.append(engine.start(o.get("run"), o.get("workflow"), o.get("outcomes")))
        elif op == "step":
            out.append(engine.step(o.get("run")))
        elif op == "status":
            out.append(engine.status(o.get("run")))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
