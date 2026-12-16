// Planted bug: heartbeat checks only that the job is running, not who holds it, so any worker can keep another worker's lease alive.
// Distributed Job Scheduler (lld-26): the reference design in C++.
#include <algorithm>
#include <memory>
#include <optional>
#include <string>
#include <vector>

#include "odyssey.hpp"

using std::to_string;

const long long LEASE = 30;

struct Worker {
  bool alive = true;
  std::vector<std::string> running;
  std::string id;
  long long slots;
  Worker(std::string i, long long s) : id(std::move(i)), slots(s) {}
  bool hasRoom() const { return alive && static_cast<long long>(running.size()) < slots; }
  void remove(const std::string& job) { running.erase(std::remove(running.begin(), running.end(), job), running.end()); }
};

struct Job {
  std::string state = "waiting";
  long long attempts = 0;
  Worker* worker = nullptr;
  long long leaseUntil = 0;
  std::string id;
  long long runAt;
  long long priority;
  std::optional<long long> every;
  long long maxAttempts;
  // The scheduled slot of this occurrence; retries move runAt, never slot.
  long long slot;
  Job(std::string i, long long r, long long p, std::optional<long long> e, long long m)
      : id(std::move(i)), runAt(r), priority(p), every(e), maxAttempts(m), slot(r) {}
  void lease(Worker* w, long long at) {
    state = "running";
    attempts += 1;
    worker = w;
    leaseUntil = at + LEASE;
    w->running.push_back(id);
  }
  // A heartbeat from the holder: the lease runs a full LEASE from now.
  void renew(long long at) { leaseUntil = at + LEASE; }
  void release() {
    if (worker != nullptr) worker->remove(id);
    worker = nullptr;
  }
};

// Chooses a worker with room for one more job.
class WorkerSelector {
 public:
  virtual ~WorkerSelector() = default;
  virtual Worker* pick(const std::vector<std::unique_ptr<Worker>>& workers) = 0;
};

class LeastLoaded : public WorkerSelector {
 public:
  Worker* pick(const std::vector<std::unique_ptr<Worker>>& workers) override {
    std::vector<Worker*> open;
    for (const auto& w : workers) if (w->hasRoom()) open.push_back(w.get());
    std::stable_sort(open.begin(), open.end(), [](Worker* a, Worker* b) {
      if (a->running.size() != b->running.size()) return a->running.size() < b->running.size();
      return a->id < b->id;
    });
    return open.empty() ? nullptr : open[0];
  }
};

// How long to wait before retry number n (n = attempts so far).
class RetryPolicy {
 public:
  virtual ~RetryPolicy() = default;
  virtual long long delay(long long attempts) = 0;
};

class ExponentialBackoff : public RetryPolicy {
 public:
  explicit ExponentialBackoff(long long b) : base(b) {}
  long long delay(long long attempts) override { return base * (1LL << (attempts - 1)); }

 private:
  long long base;
};

class Scheduler {
 public:
  Scheduler(WorkerSelector& s, RetryPolicy& r) : selector(s), retry(r) {}

  std::string addWorker(const std::string& id, long long slots, bool whole) {
    for (const auto& w : workers) if (w->id == id) odyssey::refuse("Duplicate worker " + id);
    if (!whole || slots < 1) odyssey::refuse("Slots must be a positive whole number");
    workers.push_back(std::make_unique<Worker>(id, slots));
    return id + ": " + to_string(slots) + " slot(s)";
  }

  std::string submit(std::unique_ptr<Job> job, bool wholeAttempts) {
    for (const auto& j : jobs) if (j->id == job->id) odyssey::refuse("Duplicate job " + job->id);
    if (!wholeAttempts || job->maxAttempts < 1) odyssey::refuse("maxAttempts must be at least 1");
    std::string line = job->id + " queued for " + to_string(job->runAt) + " (priority " + to_string(job->priority) + ")" +
                       (job->every ? " every " + to_string(*job->every) : "");
    jobs.push_back(std::move(job));
    return line;
  }

  std::string tick(long long at, bool whole) {
    advance(at, whole);
    std::vector<std::string> parts;
    // 1. Leases that ran out: the worker may be dead or stuck. The attempt is spent; the job goes back in the queue.
    std::vector<Job*> expired;
    for (const auto& x : jobs) if (x->state == "running" && x->leaseUntil <= at) expired.push_back(x.get());
    for (Job* j : expired) {
      std::string holder = j->worker != nullptr ? j->worker->id : "?";
      j->release();
      if (j->attempts >= j->maxAttempts) {
        j->state = "dead";
        parts.push_back(j->id + " dead after " + to_string(j->attempts) + " attempts");
      } else {
        j->state = "waiting";
        j->runAt = at;
        parts.push_back(j->id + " lease expired on " + holder + "; requeued");
      }
    }
    // 2. Dispatch due jobs: higher priority first, then earlier runAt, then id.
    std::vector<Job*> due;
    for (const auto& j : jobs) if (j->state == "waiting" && j->runAt <= at) due.push_back(j.get());
    std::stable_sort(due.begin(), due.end(), [](Job* a, Job* b) {
      if (a->priority != b->priority) return a->priority > b->priority;
      if (a->runAt != b->runAt) return a->runAt < b->runAt;
      return a->id < b->id;
    });
    for (Job* j : due) {
      Worker* w = selector.pick(workers);
      if (w == nullptr) {
        parts.push_back(j->id + " waiting (no free worker)");
        continue;
      }
      j->lease(w, at);
      parts.push_back(j->id + " \xE2\x86\x92 " + w->id);
    }
    if (parts.empty()) return "nothing to do";
    std::string out;
    for (size_t k = 0; k < parts.size(); k++) out += (k ? "; " : "") + parts[k];
    return out;
  }

  std::string heartbeat(const std::string& jobId, const std::string& workerId, long long at, bool whole) {
    advance(at, whole);
    worker(workerId);
    Job& j = job(jobId);
    if (j.state != "running") return "refused: " + workerId + " does not hold " + jobId;
    j.renew(at);
    return jobId + " lease extended to " + std::to_string(j.leaseUntil);
  }

  std::string finish(const std::string& jobId, const std::string& workerId, bool ok, long long at, bool whole) {
    advance(at, whole);
    worker(workerId);
    Job& j = job(jobId);
    // Fencing: only the current lease holder may report. A worker whose lease expired is ignored.
    if (j.state != "running" || j.worker == nullptr || j.worker->id != workerId) return "refused: " + workerId + " does not hold " + jobId;
    j.release();
    if (ok) {
      if (!j.every) {
        j.state = "done";
        return jobId + " done";
      }
      j.slot += *j.every;
      j.runAt = j.slot;
      j.attempts = 0;
      j.state = "waiting";
      return jobId + " done; next run at " + to_string(j.runAt);
    }
    if (j.attempts >= j.maxAttempts) {
      j.state = "dead";
      return jobId + " dead after " + to_string(j.attempts) + " attempts";
    }
    j.state = "waiting";
    j.runAt = at + retry.delay(j.attempts);
    return jobId + " failed (attempt " + to_string(j.attempts) + " of " + to_string(j.maxAttempts) + "); retry at " + to_string(j.runAt);
  }

  std::string crash(const std::string& workerId, long long at, bool whole) {
    advance(at, whole);
    Worker& w = worker(workerId);
    w.alive = false;
    return workerId + " down; " + to_string(w.running.size()) + " job(s) wait for lease expiry";
  }

 private:
  std::vector<std::unique_ptr<Worker>> workers;
  std::vector<std::unique_ptr<Job>> jobs;
  long long clock = 0;
  WorkerSelector& selector;
  RetryPolicy& retry;

  void advance(long long at, bool whole) {
    if (!whole || at < clock) odyssey::refuse("Time must not go backwards");
    clock = at;
  }
  Worker& worker(const std::string& id) {
    for (const auto& w : workers) if (w->id == id) return *w;
    odyssey::refuse("Unknown worker " + id);
  }
  Job& job(const std::string& id) {
    for (const auto& j : jobs) if (j->id == id) return *j;
    odyssey::refuse("Unknown job " + id);
  }
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  LeastLoaded selector;
  ExponentialBackoff retry(10);
  Scheduler s(selector, retry);
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "worker") out.push_back(s.addWorker(o.str("id"), o.num("slots"), o.isWhole("slots")));
    else if (o.op == "submit") {
      std::optional<long long> every;
      if (o.has("every")) every = o.num("every");
      out.push_back(s.submit(std::make_unique<Job>(o.str("id"), o.num("runAt"), o.num("priority"), every, o.num("maxAttempts")), o.isWhole("maxAttempts")));
    } else if (o.op == "tick") out.push_back(s.tick(o.num("at"), o.isWhole("at")));
    else if (o.op == "finish") out.push_back(s.finish(o.str("job"), o.str("worker"), o.boolean("ok"), o.num("at"), o.isWhole("at")));
    else if (o.op == "heartbeat") out.push_back(s.heartbeat(o.str("job"), o.str("worker"), o.num("at"), o.isWhole("at")));
    else if (o.op == "crash") out.push_back(s.crash(o.str("worker"), o.num("at"), o.isWhole("at")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
