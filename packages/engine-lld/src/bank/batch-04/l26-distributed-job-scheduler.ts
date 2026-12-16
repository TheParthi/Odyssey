import { lldCredit, t, type LldProblem } from '../types.js';

export type JobOp =
  | { readonly op: 'worker'; readonly id: string; readonly slots: number }
  | { readonly op: 'submit'; readonly id: string; readonly runAt: number; readonly priority: number; readonly every: number | null; readonly maxAttempts: number }
  | { readonly op: 'tick'; readonly at: number }
  | { readonly op: 'finish'; readonly job: string; readonly worker: string; readonly ok: boolean; readonly at: number }
  | { readonly op: 'crash'; readonly worker: string; readonly at: number };

const LEASE = 30;

class Worker {
  alive = true;
  readonly running = new Set<string>();
  constructor(readonly id: string, readonly slots: number) {}
  hasRoom(): boolean {
    return this.alive && this.running.size < this.slots;
  }
}

type JobState = 'waiting' | 'running' | 'done' | 'dead';

class Job {
  state: JobState = 'waiting';
  attempts = 0;
  worker: Worker | null = null;
  leaseUntil = 0;
  /** The scheduled slot of this occurrence; retries move runAt, never slot. */
  slot: number;
  constructor(readonly id: string, public runAt: number, readonly priority: number, readonly every: number | null, readonly maxAttempts: number) {
    this.slot = runAt;
  }
  lease(worker: Worker, at: number): void {
    this.state = 'running';
    this.attempts += 1;
    this.worker = worker;
    this.leaseUntil = at + LEASE;
    worker.running.add(this.id);
  }
  release(): void {
    this.worker?.running.delete(this.id);
    this.worker = null;
  }
}

/** Chooses a worker with room for one more job. */
interface WorkerSelector {
  pick(workers: ReadonlyArray<Worker>): Worker | null;
}

class LeastLoaded implements WorkerSelector {
  pick(workers: ReadonlyArray<Worker>): Worker | null {
    const open = workers.filter((w) => w.hasRoom());
    open.sort((a, b) => a.running.size - b.running.size || a.id.localeCompare(b.id));
    return open[0] ?? null;
  }
}

/** How long to wait before retry number n (n = attempts so far). */
interface RetryPolicy {
  delay(attempts: number): number;
}

class ExponentialBackoff implements RetryPolicy {
  constructor(private readonly base: number) {}
  delay(attempts: number): number {
    return this.base * 2 ** (attempts - 1);
  }
}

class Scheduler {
  private readonly workers: Worker[] = [];
  private readonly jobs: Job[] = [];
  private clock = 0;
  constructor(private readonly selector: WorkerSelector, private readonly retry: RetryPolicy) {}

  addWorker(id: string, slots: number): string {
    if (this.workers.some((w) => w.id === id)) throw new Error(`Duplicate worker ${id}`);
    if (!Number.isInteger(slots) || slots < 1) throw new Error('Slots must be a positive whole number');
    this.workers.push(new Worker(id, slots));
    return `${id}: ${String(slots)} slot(s)`;
  }

  submit(job: Job): string {
    if (this.jobs.some((j) => j.id === job.id)) throw new Error(`Duplicate job ${job.id}`);
    if (!Number.isInteger(job.maxAttempts) || job.maxAttempts < 1) throw new Error('maxAttempts must be at least 1');
    this.jobs.push(job);
    return `${job.id} queued for ${String(job.runAt)} (priority ${String(job.priority)})${job.every === null ? '' : ` every ${String(job.every)}`}`;
  }

  tick(at: number): string {
    this.advance(at);
    const parts: string[] = [];
    // 1. Leases that ran out: the worker may be dead or stuck. The attempt is spent; the job goes back in the queue.
    for (const j of this.jobs.filter((x) => x.state === 'running' && x.leaseUntil <= at)) {
      const holder = j.worker?.id ?? '?';
      j.release();
      if (j.attempts >= j.maxAttempts) {
        j.state = 'dead';
        parts.push(`${j.id} dead after ${String(j.attempts)} attempts`);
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

  finish(jobId: string, workerId: string, ok: boolean, at: number): string {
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
      return `${jobId} done; next run at ${String(j.runAt)}`;
    }
    if (j.attempts >= j.maxAttempts) {
      j.state = 'dead';
      return `${jobId} dead after ${String(j.attempts)} attempts`;
    }
    j.state = 'waiting';
    j.runAt = at + this.retry.delay(j.attempts);
    return `${jobId} failed (attempt ${String(j.attempts)} of ${String(j.maxAttempts)}); retry at ${String(j.runAt)}`;
  }

  crash(workerId: string, at: number): string {
    this.advance(at);
    const w = this.worker(workerId);
    w.alive = false;
    return `${workerId} down; ${String(w.running.size)} job(s) wait for lease expiry`;
  }

  private advance(at: number): void {
    if (!Number.isInteger(at) || at < this.clock) throw new Error('Time must not go backwards');
    this.clock = at;
  }
  private worker(id: string): Worker {
    const w = this.workers.find((x) => x.id === id);
    if (w === undefined) throw new Error(`Unknown worker ${id}`);
    return w;
  }
  private job(id: string): Job {
    const j = this.jobs.find((x) => x.id === id);
    if (j === undefined) throw new Error(`Unknown job ${id}`);
    return j;
  }
}

function simulate(ops: ReadonlyArray<JobOp>): string[] {
  const s = new Scheduler(new LeastLoaded(), new ExponentialBackoff(10));
  return ops.map((o) => {
    switch (o.op) {
      case 'worker':
        return s.addWorker(o.id, o.slots);
      case 'submit':
        return s.submit(new Job(o.id, o.runAt, o.priority, o.every, o.maxAttempts));
      case 'tick':
        return s.tick(o.at);
      case 'finish':
        return s.finish(o.job, o.worker, o.ok, o.at);
      case 'crash':
        return s.crash(o.worker, o.at);
    }
  });
}

const source = { number: 26, title: 'Distributed Job Scheduler', level: 'Advanced', origin: 'owner-brief' } as const;
const worker = (id: string, slots: number): JobOp => ({ op: 'worker', id, slots });
const submit = (id: string, runAt: number, priority: number, every: number | null, maxAttempts: number): JobOp => ({ op: 'submit', id, runAt, priority, every, maxAttempts });
const tick = (at: number): JobOp => ({ op: 'tick', at });
const finish = (job: string, w: string, ok: boolean, at: number): JobOp => ({ op: 'finish', job, worker: w, ok, at });

export const l26: LldProblem<ReadonlyArray<JobOp>, string[]> = {
  id: 'lld-26',
  source,
  credit: lldCredit(source, [
    { label: 'Software Engineering Mastery Handbook — machine-coding job scheduler', url: 'https://ankur-glitchtracer.github.io/docs/machine_coding/distributed/job_scheduler/PROBLEM' },
    { label: 'techinterview.org — LLD distributed scheduler', url: 'https://www.techinterview.org/post/3233469520/lld-distributed-scheduler/' },
    { label: 'techinterview.org — LLD job scheduler', url: 'https://www.techinterview.org/post/3233465349/lld-job-scheduler/' },
  ]),
  statement:
    'Design the coordinator of a job scheduler that hands jobs to a pool of workers: jobs have a run time, a priority, an optional repeat interval and a maximum number of attempts. Each assignment is a lease: if the worker does not report before the lease runs out (it may have crashed), the job is re-queued. Failed runs retry with exponential backoff until they die. A worker whose lease expired must not be able to report a result later.',
  functional: [
    'Register workers with a number of slots.',
    'Submit one-off or recurring jobs with priority and max attempts.',
    'On each tick: expire leases, then dispatch due jobs by priority to the least-loaded live worker.',
    'Workers report success or failure; failures retry with backoff, then die.',
    'Recurring jobs schedule their next slot on success.',
    'Crashed workers keep their jobs until the leases expire.',
  ],
  nonFunctional: ['At-least-once execution: a job may run twice, never zero times while attempts remain.', 'Stale reports are rejected (fencing).', 'Selection and retry rules are replaceable.'],
  clarifying: [
    { question: 'How is a crash detected?', assumption: 'Only by lease expiry (30 time units); a crash report just marks the worker unusable for new work.' },
    { question: 'Does an expired lease count as an attempt?', assumption: 'Yes — the attempt was spent.' },
    { question: 'Recurring job after a retry: when is the next run?', assumption: 'One interval after its scheduled slot, not after the retry.' },
    { question: 'Exactly-once?', assumption: 'No; jobs must be idempotent. Exactly-once needs a deduplicating sink.' },
  ],
  entities: [
    { name: 'Scheduler', responsibility: 'Coordinator: queue, leases, dispatch, results, clock.' },
    { name: 'Job', responsibility: 'Schedule, priority, attempts, state and current lease.' },
    { name: 'Worker', responsibility: 'Slots, liveness and running jobs.' },
    { name: 'WorkerSelector', responsibility: 'Chooses a worker for the next job.' },
    { name: 'LeastLoaded', responsibility: 'Fewest running jobs, ties by id.' },
    { name: 'RetryPolicy', responsibility: 'Delay before the next attempt.' },
    { name: 'ExponentialBackoff', responsibility: 'base × 2^(attempts − 1).' },
  ],
  relationships: [
    { from: 'Scheduler', to: 'Job', kind: 'composition', multiplicity: '1 → 0..*', why: 'The queue and history of jobs.' },
    { from: 'Scheduler', to: 'Worker', kind: 'aggregation', multiplicity: '1 → 1..*', why: 'Workers join and crash independently.' },
    { from: 'Job', to: 'Worker', kind: 'association', multiplicity: '0..* → 0..1', why: 'The current lease holder.' },
    { from: 'Scheduler', to: 'WorkerSelector', kind: 'association', multiplicity: '1 → 1', why: 'Placement rule.' },
    { from: 'Scheduler', to: 'RetryPolicy', kind: 'association', multiplicity: '1 → 1', why: 'Backoff rule.' },
    { from: 'LeastLoaded', to: 'WorkerSelector', kind: 'realization', multiplicity: '', why: 'One placement rule.' },
    { from: 'ExponentialBackoff', to: 'RetryPolicy', kind: 'realization', multiplicity: '', why: 'One backoff rule.' },
  ],
  model: {
    types: [
      t('sch', 'Scheduler', 'class', ['addWorker:scheduling', 'submit:scheduling', 'tick:scheduling', 'finish:scheduling', 'crash:scheduling'], [['jobs', 'job'], ['workers', 'wk'], ['selector', 'sel'], ['retry', 'rp']]),
      t('job', 'Job', 'class', ['lease:leasing', 'release:leasing'], [['worker', 'wk']]),
      t('wk', 'Worker', 'class', ['hasRoom:capacity']),
      t('sel', 'WorkerSelector', 'interface', ['pick:placement']),
      t('ll', 'LeastLoaded', 'class', ['pick:placement'], [], ['sel']),
      t('rp', 'RetryPolicy', 'interface', ['delay:retry']),
      t('exp', 'ExponentialBackoff', 'class', ['delay:retry'], [], ['rp']),
    ],
  },
  patterns: [
    { name: 'Lease with fencing', where: 'Job.lease / Scheduler.finish', why: 'A coordinator cannot tell a dead worker from a slow one; time-limited ownership plus an owner check makes both safe.' },
    { name: 'Strategy', where: 'WorkerSelector and RetryPolicy', why: 'Placement (least-loaded, affinity) and backoff (fixed, exponential, jitter) are tuned separately from the core loop.' },
    { name: 'State machine', where: 'Job.state', why: 'waiting → running → done/dead, with retries and recurrence returning to waiting.' },
  ],
  simulate,
  code: [
    { src: '/** The scheduled slot of this occurrence; retries move runAt, never slot. */', what: 'Two times per job.', why: 'Recurring jobs must not drift because of retries.', how: 'Next run = slot + every.' },
    { src: 'return this.base * 2 ** (attempts - 1);', what: 'Exponential backoff.', why: 'Gives a failing dependency time to recover.', how: '10, 20, 40, …' },
    { src: '// 1. Leases that ran out: the worker may be dead or stuck. The attempt is spent; the job goes back in the queue.', what: 'Crash recovery by timeout.', why: 'There is no reliable crash signal in a distributed system.', how: 'Runs before dispatch so the job can be placed in the same tick.' },
    { src: 'due.sort((a, b) => b.priority - a.priority || a.runAt - b.runAt || a.id.localeCompare(b.id));', what: 'Dispatch order.', why: 'Urgent work first, fairness within a priority.', how: 'Deterministic ties by id.' },
    { src: '// Fencing: only the current lease holder may report. A worker whose lease expired is ignored.', what: 'Stale-result rejection.', why: 'Otherwise a slow worker could overwrite the result of the re-run.', how: 'Compares the reporting worker to the lease holder.' },
  ],
  sample: [worker('w1', 1), submit('J1', 0, 1, null, 3), tick(0)],
  cases: [
    {
      name: 'priority dispatch, retry with backoff, recurring job',
      kind: 'example',
      input: [worker('w1', 1), worker('w2', 1), submit('J1', 0, 1, null, 3), submit('J2', 0, 5, null, 3), submit('J3', 0, 1, 60, 3), tick(0), finish('J2', 'w1', true, 5), finish('J1', 'w2', false, 6), tick(10), finish('J3', 'w1', true, 12), tick(16), finish('J1', 'w1', true, 17)],
      expected: [
        'w1: 1 slot(s)',
        'w2: 1 slot(s)',
        'J1 queued for 0 (priority 1)',
        'J2 queued for 0 (priority 5)',
        'J3 queued for 0 (priority 1) every 60',
        'J2 → w1; J1 → w2; J3 waiting (no free worker)',
        'J2 done',
        'J1 failed (attempt 1 of 3); retry at 16',
        'J3 → w1',
        'J3 done; next run at 60',
        'J1 → w1',
        'J1 done',
      ],
      why: 'J2 has the highest priority; J1 beats J3 on id. J1’s first retry waits 10. J3’s next slot is 0 + 60.',
    },
    {
      name: 'crash, lease expiry, stale report fenced off',
      kind: 'edge',
      input: [worker('w1', 1), worker('w2', 1), submit('J1', 0, 1, null, 2), tick(0), { op: 'crash', worker: 'w1', at: 5 }, tick(20), tick(30), finish('J1', 'w1', true, 31), finish('J1', 'w2', true, 32)],
      expected: [
        'w1: 1 slot(s)',
        'w2: 1 slot(s)',
        'J1 queued for 0 (priority 1)',
        'J1 → w1',
        'w1 down; 1 job(s) wait for lease expiry',
        'nothing to do',
        'J1 lease expired on w1; requeued; J1 → w2',
        'refused: w1 does not hold J1',
        'J1 done',
      ],
      why: 'The lease taken at 0 expires at 30; the job moves to w2 in the same tick. w1’s late “success” is ignored.',
    },
    {
      name: 'attempts exhausted, no live worker',
      kind: 'failure',
      input: [worker('w1', 1), submit('J1', 0, 1, null, 2), tick(0), finish('J1', 'w1', false, 1), tick(5), tick(11), finish('J1', 'w1', false, 12), finish('J1', 'w1', true, 13), { op: 'crash', worker: 'w1', at: 14 }, submit('J2', 14, 1, null, 1), tick(14)],
      expected: [
        'w1: 1 slot(s)',
        'J1 queued for 0 (priority 1)',
        'J1 → w1',
        'J1 failed (attempt 1 of 2); retry at 11',
        'nothing to do',
        'J1 → w1',
        'J1 dead after 2 attempts',
        'refused: w1 does not hold J1',
        'w1 down; 0 job(s) wait for lease expiry',
        'J2 queued for 14 (priority 1)',
        'J2 waiting (no free worker)',
      ],
      why: 'Two attempts are allowed; a dead job accepts no reports; with every worker down, due jobs wait.',
    },
  ],
  invalid: [
    { name: 'time goes backwards', input: [worker('w1', 1), tick(10), tick(5)], error: 'Time must not go backwards', why: 'One clock.' },
    { name: 'unknown worker reports', input: [worker('w1', 1), submit('J1', 0, 1, null, 1), tick(0), finish('J1', 'w9', true, 1)], error: 'Unknown worker', why: 'Not registered.' },
    { name: 'zero attempts', input: [submit('J1', 0, 1, null, 0)], error: 'maxAttempts must be at least 1', why: 'The job could never run.' },
  ],
  edgeCases: ['A worker reports exactly at lease expiry.', 'A recurring job whose run overlaps its next slot.', 'All workers crash with jobs running.', 'Two due jobs with equal priority and runAt.'],
  extensions: ['Heartbeats that renew the lease for long jobs.', 'Multiple coordinators with leader election.', 'Job dependencies (run B after A).', 'Jitter in backoff to avoid synchronized retries.'],
  alternatives: [
    { name: 'Workers pull jobs from a queue', tradeoff: 'Simpler coordinator; placement control and priority across workers get harder.' },
    { name: 'Exactly-once via transactions', tradeoff: 'Strong guarantee; needs idempotent or transactional side effects anyway.' },
  ],
  tradeoffs: [
    { decision: 'Failure detection', chose: 'Lease timeout', gaveUp: 'Fast detection (waits up to 30 units).' },
    { decision: 'Delivery', chose: 'At-least-once', gaveUp: 'Never running a job twice.' },
  ],
  hints: [
    'The coordinator sent a job to a worker and hears nothing. What does it know?',
    'The old worker finally answers after the job was given to someone else. Whose answer counts?',
    'Jobs with attempts and a lease, a tick that first expires leases then dispatches by priority, a selector and a retry policy, and an owner check on finish.',
  ],
  rubric: [
    { dimension: 'Failure handling', weak: 'Assumes workers never die.', solid: 'Timeouts.', strong: 'Leases, attempts spent, fencing of stale reports.' },
    { dimension: 'Scheduling', weak: 'FIFO only.', solid: 'Priority.', strong: 'Priority, runAt, deterministic ties, recurring slots without drift.' },
    { dimension: 'Retries', weak: 'Immediate loops.', solid: 'Fixed delay.', strong: 'Backoff policy with a cap on attempts.' },
    { dimension: 'Design', weak: 'One big loop.', solid: 'Some classes.', strong: 'Strategies for placement and retry; clear job state machine.' },
  ],
  requirementChanges: [
    { change: 'GPU jobs must run on GPU workers.', impact: 'Placement depends on the job.', response: 'pick(workers, job) and a CapabilityAware selector filtering by tags.' },
    { change: 'Long jobs (hours).', impact: 'Leases would expire mid-run.', response: 'Heartbeat op that extends leaseUntil while the holder is alive.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'Backoff base 10. Attempts 1 and 2 failed at times 5 and 30. When is attempt 3?', options: ['50', '40', '70'], answer: 0, why: 'After attempt 2 the delay is 20: 30 + 20 = 50.' },
    { competency: 'diagnostic', prompt: 'A job’s result was written twice with different values. Which mechanism was missing?', answer: 'Fencing: the stale worker’s report was accepted after its lease had moved to another worker.', why: 'Leases alone do not stop late writers.' },
  ],
};
