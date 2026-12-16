// Planted bug: the factory forgets the client's plan for the sliding log and builds it with the default limit.
// Rate Limiter (lld-20): the reference design in C++.
// Time is passed in, never read from a clock, so every decision is exact and testable.
#include <algorithm>
#include <cmath>
#include <deque>
#include <map>
#include <memory>
#include <string>
#include <vector>

#include "odyssey.hpp"

using std::string;
using std::to_string;

static bool isInteger(double x) { return std::isfinite(x) && x == std::floor(x); }

static long long floorDiv(long long a, long long b) {
  long long q = a / b;
  if ((a % b != 0) && ((a < 0) != (b < 0))) q -= 1;
  return q;
}

struct Decision {
  bool allowed;
  long long remaining;
  long long retryInMs;
  string toString() const {
    return allowed ? "allowed (remaining " + to_string(remaining) + ")" : "rejected (retry in " + to_string(retryInMs) + " ms)";
  }
};

/** Decides one request at a time. */
class LimiterAlgorithm {
 public:
  virtual ~LimiterAlgorithm() = default;
  virtual Decision tryAcquire(long long at) = 0;
};

class FixedWindow : public LimiterAlgorithm {
 public:
  FixedWindow(long long limit, long long w) : limit(limit), w(w) {}
  Decision tryAcquire(long long at) override {
    long long current = floorDiv(at, w);
    if (current != window) {
      window = current;
      count = 0;
    }
    if (count >= limit) return Decision{false, 0, (current + 1) * w - at};
    count += 1;
    return Decision{true, limit - count, 0};
  }

 private:
  long long limit;
  long long w;
  long long window = -1;
  long long count = 0;
};

class SlidingLog : public LimiterAlgorithm {
 public:
  SlidingLog(long long limit, long long w) : limit(limit), w(w) {}
  Decision tryAcquire(long long at) override {
    // Keep only requests inside the last w milliseconds: (at - w, at].
    while (!log.empty() && log.front() <= at - w) log.pop_front();
    if (static_cast<long long>(log.size()) >= limit) return Decision{false, 0, log.front() + w - at};
    log.push_back(at);
    return Decision{true, limit - static_cast<long long>(log.size()), 0};
  }

 private:
  long long limit;
  long long w;
  std::deque<long long> log;
};

/** Tokens are stored multiplied by w so refills stay whole numbers: one token = w units, refill = limit units per ms. */
class TokenBucket : public LimiterAlgorithm {
 public:
  TokenBucket(long long limit, long long w) : limit(limit), w(w), units(limit * w) {}
  Decision tryAcquire(long long at) override {
    if (hasLast) units = std::min(limit * w, units + (at - last) * limit);
    last = at;
    hasLast = true;
    if (units < w) return Decision{false, 0, (w - units + limit - 1) / limit};
    units -= w;
    return Decision{true, units / w, 0};
  }

 private:
  long long limit;
  long long w;
  long long units;
  long long last = 0;
  bool hasLast = false;
};

class LimiterFactory {
 public:
  LimiterFactory(const string& algorithm, double limitD, double windowD) : algorithm(algorithm) {
    if (algorithm != "fixed" && algorithm != "sliding" && algorithm != "bucket") odyssey::refuse("Unknown algorithm " + algorithm);
    if (!isInteger(limitD) || limitD < 1 || !isInteger(windowD) || windowD < 1) odyssey::refuse("Limit and window must be positive whole numbers");
    limit = static_cast<long long>(limitD);
    windowMs = static_cast<long long>(windowD);
  }
  void setPlan(const string& client, double limitD) {
    if (!isInteger(limitD) || limitD < 1) odyssey::refuse("Limit and window must be positive whole numbers");
    plans[client] = static_cast<long long>(limitD);
  }
  long long window() const { return windowMs; }
  std::unique_ptr<LimiterAlgorithm> create(const string& client) const {
    auto plan = plans.find(client);
    long long lim = plan == plans.end() ? limit : plan->second;
    if (algorithm == "fixed") return std::make_unique<FixedWindow>(lim, windowMs);
    if (algorithm == "sliding") return std::make_unique<SlidingLog>(limit, windowMs);
    return std::make_unique<TokenBucket>(lim, windowMs);
  }
  string describe() const { return algorithm + ": " + to_string(limit) + " per " + to_string(windowMs) + " ms"; }

 private:
  string algorithm;
  long long limit = 0;
  long long windowMs = 0;
  std::map<string, long long> plans;  // a client's own limit (its plan)
};

class RateLimiter {
 public:
  explicit RateLimiter(LimiterFactory factory) : factory(std::move(factory)) {}
  string plan(const string& client, double limitD) {
    for (auto& e : perClient)
      if (e.client == client) odyssey::refuse("Plan must be set before " + client + "'s first request");
    factory.setPlan(client, limitD);
    return client + ": " + to_string(static_cast<long long>(limitD)) + " per " + to_string(factory.window()) + " ms";
  }
  string request(const string& client, long long at) {
    Entry* entry = nullptr;
    for (auto& e : perClient)
      if (e.client == client) entry = &e;
    if (entry == nullptr) {
      perClient.push_back(Entry{client, factory.create(client), at});
      entry = &perClient.back();
    }
    if (at < entry->last) odyssey::refuse("Time went backwards for " + client);
    entry->last = at;
    return client + "@" + to_string(at) + ": " + entry->limiter->tryAcquire(at).toString();
  }

 private:
  struct Entry {
    string client;
    std::unique_ptr<LimiterAlgorithm> limiter;
    long long last;
  };
  LimiterFactory factory;
  std::deque<Entry> perClient;  // in first-seen order; a deque keeps pointers stable
};

std::vector<string> simulate(const std::vector<odyssey::Op>& script) {
  std::unique_ptr<RateLimiter> rl;
  std::vector<string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "config") {
      LimiterFactory factory(o.str("algorithm"), o.dbl("limit"), o.dbl("windowMs"));
      string text = factory.describe();
      rl = std::make_unique<RateLimiter>(std::move(factory));
      out.push_back(text);
    } else if (o.op == "plan") {
      if (!rl) odyssey::refuse("Configure the limiter first");
      out.push_back(rl->plan(o.str("client"), o.dbl("limit")));
    } else if (o.op == "request") {
      if (!rl) odyssey::refuse("Configure the limiter first");
      out.push_back(rl->request(o.str("client"), o.num("at")));
    } else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
