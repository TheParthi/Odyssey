# Planted bug: heartbeat checks only that the job is running, not who holds it, so any worker can keep another worker's lease alive.
# Distributed Job Scheduler (lld-26): the reference design in Python.
from abc import ABC, abstractmethod

LEASE = 30


def is_int(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and float(x).is_integer()


def locale_key(s):
    return (s.casefold(), s.swapcase())


class Worker:
    def __init__(self, id_, slots):
        self.alive = True
        self.running = set()
        self.id = id_
        self.slots = slots

    def has_room(self):
        return self.alive and len(self.running) < self.slots


class Job:
    def __init__(self, id_, run_at, priority, every, max_attempts):
        self.state = "waiting"
        self.attempts = 0
        self.worker = None
        self.lease_until = 0
        self.id = id_
        self.run_at = run_at
        self.priority = priority
        self.every = every
        self.max_attempts = max_attempts
        # The scheduled slot of this occurrence; retries move run_at, never slot.
        self.slot = run_at

    def lease(self, worker, at):
        self.state = "running"
        self.attempts += 1
        self.worker = worker
        self.lease_until = at + LEASE
        worker.running.add(self.id)

    def renew(self, at):
        """A heartbeat from the holder: the lease runs a full LEASE from now."""
        self.lease_until = at + LEASE

    def release(self):
        if self.worker is not None:
            self.worker.running.discard(self.id)
        self.worker = None


class WorkerSelector(ABC):
    @abstractmethod
    def pick(self, workers): ...


class LeastLoaded(WorkerSelector):
    def pick(self, workers):
        open_ = sorted((w for w in workers if w.has_room()), key=lambda w: (len(w.running), locale_key(w.id)))
        return open_[0] if open_ else None


class RetryPolicy(ABC):
    @abstractmethod
    def delay(self, attempts): ...


class ExponentialBackoff(RetryPolicy):
    def __init__(self, base):
        self.base = base

    def delay(self, attempts):
        return self.base * 2 ** (attempts - 1)


class Scheduler:
    def __init__(self, selector, retry):
        self.workers = []
        self.jobs = []
        self.clock = 0
        self.selector = selector
        self.retry = retry

    def add_worker(self, id_, slots):
        if any(w.id == id_ for w in self.workers):
            raise ValueError(f"Duplicate worker {id_}")
        if not is_int(slots) or slots < 1:
            raise ValueError("Slots must be a positive whole number")
        self.workers.append(Worker(id_, slots))
        return f"{id_}: {slots} slot(s)"

    def submit(self, job):
        if any(j.id == job.id for j in self.jobs):
            raise ValueError(f"Duplicate job {job.id}")
        if not is_int(job.max_attempts) or job.max_attempts < 1:
            raise ValueError("maxAttempts must be at least 1")
        self.jobs.append(job)
        every = "" if job.every is None else f" every {job.every}"
        return f"{job.id} queued for {job.run_at} (priority {job.priority}){every}"

    def tick(self, at):
        self.advance(at)
        parts = []
        # 1. Leases that ran out: the worker may be dead or stuck. The attempt is spent; the job goes back in the queue.
        for j in [x for x in self.jobs if x.state == "running" and x.lease_until <= at]:
            holder = j.worker.id if j.worker is not None else "?"
            j.release()
            if j.attempts >= j.max_attempts:
                j.state = "dead"
                parts.append(f"{j.id} dead after {j.attempts} attempts")
            else:
                j.state = "waiting"
                j.run_at = at
                parts.append(f"{j.id} lease expired on {holder}; requeued")
        # 2. Dispatch due jobs: higher priority first, then earlier run_at, then id.
        due = sorted((j for j in self.jobs if j.state == "waiting" and j.run_at <= at),
                     key=lambda j: (-j.priority, j.run_at, locale_key(j.id)))
        for j in due:
            w = self.selector.pick(self.workers)
            if w is None:
                parts.append(f"{j.id} waiting (no free worker)")
                continue
            j.lease(w, at)
            parts.append(f"{j.id} → {w.id}")
        return "nothing to do" if not parts else "; ".join(parts)

    def heartbeat(self, job_id, worker_id, at):
        self.advance(at)
        self.worker(worker_id)
        j = self.job(job_id)
        if j.state != "running":
            return f"refused: {worker_id} does not hold {job_id}"
        j.renew(at)
        return f"{job_id} lease extended to {j.lease_until}"

    def finish(self, job_id, worker_id, ok, at):
        self.advance(at)
        self.worker(worker_id)
        j = self.job(job_id)
        # Fencing: only the current lease holder may report. A worker whose lease expired is ignored.
        if j.state != "running" or j.worker is None or j.worker.id != worker_id:
            return f"refused: {worker_id} does not hold {job_id}"
        j.release()
        if ok:
            if j.every is None:
                j.state = "done"
                return f"{job_id} done"
            j.slot += j.every
            j.run_at = j.slot
            j.attempts = 0
            j.state = "waiting"
            return f"{job_id} done; next run at {j.run_at}"
        if j.attempts >= j.max_attempts:
            j.state = "dead"
            return f"{job_id} dead after {j.attempts} attempts"
        j.state = "waiting"
        j.run_at = at + self.retry.delay(j.attempts)
        return f"{job_id} failed (attempt {j.attempts} of {j.max_attempts}); retry at {j.run_at}"

    def crash(self, worker_id, at):
        self.advance(at)
        w = self.worker(worker_id)
        w.alive = False
        return f"{worker_id} down; {len(w.running)} job(s) wait for lease expiry"

    def advance(self, at):
        if not is_int(at) or at < self.clock:
            raise ValueError("Time must not go backwards")
        self.clock = at

    def worker(self, id_):
        w = next((x for x in self.workers if x.id == id_), None)
        if w is None:
            raise ValueError(f"Unknown worker {id_}")
        return w

    def job(self, id_):
        j = next((x for x in self.jobs if x.id == id_), None)
        if j is None:
            raise ValueError(f"Unknown job {id_}")
        return j


def simulate(ops):
    s = Scheduler(LeastLoaded(), ExponentialBackoff(10))
    out = []
    for o in ops:
        op = o.get("op")
        if op == "worker":
            out.append(s.add_worker(o.get("id"), o.get("slots")))
        elif op == "submit":
            out.append(s.submit(Job(o.get("id"), o.get("runAt"), o.get("priority"), o.get("every"), o.get("maxAttempts"))))
        elif op == "tick":
            out.append(s.tick(o.get("at")))
        elif op == "heartbeat":
            out.append(s.heartbeat(o.get("job"), o.get("worker"), o.get("at")))
        elif op == "finish":
            out.append(s.finish(o.get("job"), o.get("worker"), o.get("ok"), o.get("at")))
        elif op == "crash":
            out.append(s.crash(o.get("worker"), o.get("at")))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
