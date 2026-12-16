// Planted bug: heartbeat checks only that the job is running, not who holds it, so any worker can keep another worker's lease alive.
// Distributed Job Scheduler (lld-26), v2: requirement change "Long jobs (hours)."
// A heartbeat op lets the lease holder extend its lease while it is alive; fencing is unchanged.

const LEASE = 30;

class Worker {
  constructor(id, slots) {
    this.alive = true;
    this.running = new Set();
    this.id = id;
    this.slots = slots;
  }
  hasRoom() {
    return this.alive && this.running.size < this.slots;
  }
}

class Job {
  constructor(id, runAt, priority, every, maxAttempts) {
    this.state = 'waiting';
    this.attempts = 0;
    this.worker = null;
    this.leaseUntil = 0;
    this.id = id;
    this.runAt = runAt;
    this.priority = priority;
    this.every = every;
    this.maxAttempts = maxAttempts;
    // The scheduled slot of this occurrence; retries move runAt, never slot.
    this.slot = runAt;
  }
  lease(worker, at) {
    this.state = 'running';
    this.attempts += 1;
    this.worker = worker;
    this.leaseUntil = at + LEASE;
    worker.running.add(this.id);
  }
  renew(at) {
    this.leaseUntil = at + LEASE;
  }
  release() {
    this.worker?.running.delete(this.id);
    this.worker = null;
  }
}

class LeastLoaded {
  pick(workers) {
    const open = workers.filter((w) => w.hasRoom());
    open.sort((a, b) => a.running.size - b.running.size || a.id.localeCompare(b.id));
    return open[0] ?? null;
  }
}

class ExponentialBackoff {
  constructor(base) {
    this.base = base;
  }
  delay(attempts) {
    return this.base * 2 ** (attempts - 1);
  }
}

class Scheduler {
  constructor(selector, retry) {
    this.workers = [];
    this.jobs = [];
    this.clock = 0;
    this.selector = selector;
    this.retry = retry;
  }
  addWorker(id, slots) {
    if (this.workers.some((w) => w.id === id)) throw new Error(`Duplicate worker ${id}`);
    if (!Number.isInteger(slots) || slots < 1) throw new Error('Slots must be a positive whole number');
    this.workers.push(new Worker(id, slots));
    return `${id}: ${slots} slot(s)`;
  }
  submit(job) {
    if (this.jobs.some((j) => j.id === job.id)) throw new Error(`Duplicate job ${job.id}`);
    if (!Number.isInteger(job.maxAttempts) || job.maxAttempts < 1) throw new Error('maxAttempts must be at least 1');
    this.jobs.push(job);
    return `${job.id} queued for ${job.runAt} (priority ${job.priority})${job.every === null ? '' : ` every ${job.every}`}`;
  }
  tick(at) {
    this.advance(at);
    const parts = [];
    // 1. Leases that ran out: the worker may be dead or stuck. The attempt is spent; the job goes back in the queue.
    for (const j of this.jobs.filter((x) => x.state === 'running' && x.leaseUntil <= at)) {
      const holder = j.worker?.id ?? '?';
      j.release();
      if (j.attempts >= j.maxAttempts) {
        j.state = 'dead';
        parts.push(`${j.id} dead after ${j.attempts} attempts`);
      } else {
        j.state = 'waiting';
        j.runAt = at;
        parts.push(`${j.id} lease expired on ${holder}; requeued`);
      }
    }
    // 2. Dispatch due jobs: higher priority first, then earlier runAt, then id.
    const due = this.jobs.filter((j) => j.state === 'waiting' && j.runAt <= at);
    due.sort((a, b) => b.priority - a.priority || a.runAt - b.runAt || a.id.localeCompare(b.id));
    for (const j of due) {
      const w = this.selector.pick(this.workers);
      if (w === null) {
        parts.push(`${j.id} waiting (no free worker)`);
        continue;
      }
      j.lease(w, at);
      parts.push(`${j.id} → ${w.id}`);
    }
    return parts.length === 0 ? 'nothing to do' : parts.join('; ');
  }
  finish(jobId, workerId, ok, at) {
    this.advance(at);
    this.worker(workerId);
    const j = this.job(jobId);
    // Fencing: only the current lease holder may report. A worker whose lease expired is ignored.
    if (j.state !== 'running' || j.worker?.id !== workerId) return `refused: ${workerId} does not hold ${jobId}`;
    j.release();
    if (ok) {
      if (j.every === null) {
        j.state = 'done';
        return `${jobId} done`;
      }
      j.slot += j.every;
      j.runAt = j.slot;
      j.attempts = 0;
      j.state = 'waiting';
      return `${jobId} done; next run at ${j.runAt}`;
    }
    if (j.attempts >= j.maxAttempts) {
      j.state = 'dead';
      return `${jobId} dead after ${j.attempts} attempts`;
    }
    j.state = 'waiting';
    j.runAt = at + this.retry.delay(j.attempts);
    return `${jobId} failed (attempt ${j.attempts} of ${j.maxAttempts}); retry at ${j.runAt}`;
  }
  heartbeat(jobId, workerId, at) {
    this.advance(at);
    this.worker(workerId);
    const j = this.job(jobId);
    if (j.state !== 'running') return `refused: ${workerId} does not hold ${jobId}`;
    j.renew(at);
    return `${jobId} lease extended to ${j.leaseUntil}`;
  }
  crash(workerId, at) {
    this.advance(at);
    const w = this.worker(workerId);
    w.alive = false;
    return `${workerId} down; ${w.running.size} job(s) wait for lease expiry`;
  }
  advance(at) {
    if (!Number.isInteger(at) || at < this.clock) throw new Error('Time must not go backwards');
    this.clock = at;
  }
  worker(id) {
    const w = this.workers.find((x) => x.id === id);
    if (w === undefined) throw new Error(`Unknown worker ${id}`);
    return w;
  }
  job(id) {
    const j = this.jobs.find((x) => x.id === id);
    if (j === undefined) throw new Error(`Unknown job ${id}`);
    return j;
  }
}

function simulate(ops) {
  const s = new Scheduler(new LeastLoaded(), new ExponentialBackoff(10));
  return ops.map((o) => {
    switch (o.op) {
      case 'worker': return s.addWorker(o.id, o.slots);
      case 'submit': return s.submit(new Job(o.id, o.runAt, o.priority, o.every, o.maxAttempts));
      case 'tick': return s.tick(o.at);
      case 'finish': return s.finish(o.job, o.worker, o.ok, o.at);
      case 'crash': return s.crash(o.worker, o.at);
      case 'heartbeat': return s.heartbeat(o.job, o.worker, o.at);
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
