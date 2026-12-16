public class Job {
  /** Where a job is in its life. */
  enum State { WAITING, RUNNING, DONE, DEAD }

  static final long LEASE = 30;

  State state = State.WAITING;
  long attempts = 0;
  Worker worker = null;
  long leaseUntil = 0;
  final String id;
  long runAt;
  final long priority;
  final Long every;
  final long maxAttempts;
  /** The scheduled slot of this occurrence; retries move runAt, never slot. */
  long slot;

  Job(String id, long runAt, long priority, Long every, long maxAttempts) {
    this.id = id;
    this.runAt = runAt;
    this.priority = priority;
    this.every = every;
    this.maxAttempts = maxAttempts;
    this.slot = runAt;
  }

  void lease(Worker w, long at) {
    state = State.RUNNING;
    attempts += 1;
    worker = w;
    leaseUntil = at + LEASE;
    w.take(id);
  }

  /** A heartbeat from the holder: the lease runs a full LEASE from now. */
  void renew(long at) {
    leaseUntil = at + LEASE;
  }

  void release() {
    if (worker != null) worker.free(id);
    worker = null;
  }
}
