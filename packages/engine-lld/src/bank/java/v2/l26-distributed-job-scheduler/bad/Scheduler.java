// Planted bug: heartbeat checks only that the job is running, not who holds it, so any worker can keep another worker's lease alive.
import java.util.ArrayList;
import java.util.List;

public class Scheduler {
  private final List<Worker> workers = new ArrayList<>();
  private final List<Job> jobs = new ArrayList<>();
  private long clock = 0;
  private final WorkerSelector selector;
  private final RetryPolicy retry;

  Scheduler(WorkerSelector selector, RetryPolicy retry) {
    this.selector = selector;
    this.retry = retry;
  }

  public String addWorker(String id, long slots, boolean whole) {
    for (Worker w : workers) if (w.id.equals(id)) throw new IllegalArgumentException("Duplicate worker " + id);
    if (!whole || slots < 1) throw new IllegalArgumentException("Slots must be a positive whole number");
    workers.add(new Worker(id, slots));
    return id + ": " + slots + " slot(s)";
  }

  public String submit(Job job, boolean wholeAttempts) {
    for (Job j : jobs) if (j.id.equals(job.id)) throw new IllegalArgumentException("Duplicate job " + job.id);
    if (!wholeAttempts || job.maxAttempts < 1) throw new IllegalArgumentException("maxAttempts must be at least 1");
    jobs.add(job);
    return job.id + " queued for " + job.runAt + " (priority " + job.priority + ")" + (job.every == null ? "" : " every " + job.every);
  }

  public String tick(long at, boolean whole) {
    advance(at, whole);
    List<String> parts = new ArrayList<>();
    // 1. Leases that ran out: the worker may be dead or stuck. The attempt is spent; the job goes back in the queue.
    List<Job> expired = new ArrayList<>();
    for (Job x : jobs) if (x.state == Job.State.RUNNING && x.leaseUntil <= at) expired.add(x);
    for (Job j : expired) {
      String holder = j.worker != null ? j.worker.id : "?";
      j.release();
      if (j.attempts >= j.maxAttempts) {
        j.state = Job.State.DEAD;
        parts.add(j.id + " dead after " + j.attempts + " attempts");
      } else {
        j.state = Job.State.WAITING;
        j.runAt = at;
        parts.add(j.id + " lease expired on " + holder + "; requeued");
      }
    }
    // 2. Dispatch due jobs: higher priority first, then earlier runAt, then id.
    List<Job> due = new ArrayList<>();
    for (Job j : jobs) if (j.state == Job.State.WAITING && j.runAt <= at) due.add(j);
    due.sort((a, b) -> {
      if (a.priority != b.priority) return Long.compare(b.priority, a.priority);
      if (a.runAt != b.runAt) return Long.compare(a.runAt, b.runAt);
      return a.id.compareTo(b.id);
    });
    for (Job j : due) {
      Worker w = selector.pick(workers);
      if (w == null) {
        parts.add(j.id + " waiting (no free worker)");
        continue;
      }
      j.lease(w, at);
      parts.add(j.id + " → " + w.id);
    }
    return parts.isEmpty() ? "nothing to do" : String.join("; ", parts);
  }

  public String finish(String jobId, String workerId, boolean ok, long at, boolean whole) {
    advance(at, whole);
    worker(workerId);
    Job j = job(jobId);
    // Fencing: only the current lease holder may report. A worker whose lease expired is ignored.
    if (j.state != Job.State.RUNNING || j.worker == null || !j.worker.id.equals(workerId)) return "refused: " + workerId + " does not hold " + jobId;
    j.release();
    if (ok) {
      if (j.every == null) {
        j.state = Job.State.DONE;
        return jobId + " done";
      }
      j.slot += j.every;
      j.runAt = j.slot;
      j.attempts = 0;
      j.state = Job.State.WAITING;
      return jobId + " done; next run at " + j.runAt;
    }
    if (j.attempts >= j.maxAttempts) {
      j.state = Job.State.DEAD;
      return jobId + " dead after " + j.attempts + " attempts";
    }
    j.state = Job.State.WAITING;
    j.runAt = at + retry.delay(j.attempts);
    return jobId + " failed (attempt " + j.attempts + " of " + j.maxAttempts + "); retry at " + j.runAt;
  }

  public String heartbeat(String jobId, String workerId, long at, boolean whole) {
    advance(at, whole);
    worker(workerId);
    Job j = job(jobId);
    if (j.state != Job.State.RUNNING) return "refused: " + workerId + " does not hold " + jobId;
    j.renew(at);
    return jobId + " lease extended to " + j.leaseUntil;
  }

  public String crash(String workerId, long at, boolean whole) {
    advance(at, whole);
    Worker w = worker(workerId);
    w.alive = false;
    return workerId + " down; " + w.load() + " job(s) wait for lease expiry";
  }

  private void advance(long at, boolean whole) {
    if (!whole || at < clock) throw new IllegalArgumentException("Time must not go backwards");
    clock = at;
  }

  private Worker worker(String id) {
    for (Worker w : workers) if (w.id.equals(id)) return w;
    throw new IllegalArgumentException("Unknown worker " + id);
  }

  private Job job(String id) {
    for (Job j : jobs) if (j.id.equals(id)) return j;
    throw new IllegalArgumentException("Unknown job " + id);
  }
}
