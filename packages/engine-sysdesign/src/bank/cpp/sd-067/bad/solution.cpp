// Planted bug: a waiter whose deadline is exactly now is timed out (<= instead of <), so a zero-timeout request never gets a free connection.
// sd-067 Pool waiters: an event simulation; free connections go to waiters by priority, then arrival, then id.
#include <algorithm>
#include <cmath>
#include <map>
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

struct Req {
  std::string id;
  double at, priority, hold, timeout;
};

// A number as JS String() prints it (whole numbers without a decimal point).
static std::string fmt(double x) { return odyssey::toJson(odyssey::isWhole(odyssey::num_value(x)) ? odyssey::integer_value(static_cast<long long>(x)) : odyssey::num_value(x)); }

static bool better(const Req& a, const Req& b) {
  if (a.priority != b.priority) return a.priority > b.priority;
  if (a.at != b.at) return a.at < b.at;
  return a.id < b.id;
}

Value solve(const Value& input) {
  const Value& sizeRaw = odyssey::at(input, "size");
  if (!odyssey::isWhole(sizeRaw) || odyssey::num(sizeRaw) < 1) odyssey::refuse("Pool size must be a positive integer");
  std::vector<Req> requests;
  std::set<std::string> ids;
  for (const Value& o : odyssey::items(odyssey::at(input, "requests"))) {
    requests.push_back({odyssey::str(odyssey::at(o, "id")), odyssey::num(odyssey::at(o, "at")), odyssey::num(odyssey::at(o, "priority")), odyssey::num(odyssey::at(o, "hold")), odyssey::num(odyssey::at(o, "timeout"))});
    ids.insert(requests.back().id);
  }
  if (ids.size() != requests.size()) odyssey::refuse("Request ids must be unique");
  std::map<std::string, std::string> result;
  std::vector<Req> pending = requests;
  std::stable_sort(pending.begin(), pending.end(), [](const Req& a, const Req& b) { return a.at < b.at; });
  std::vector<double> releases;
  double free = odyssey::num(sizeRaw);
  std::vector<Req> waiting;
  while (!pending.empty() || !releases.empty()) {
    double t = pending.empty() ? INFINITY : pending.front().at;
    for (double r : releases) t = std::min(t, r);
    for (size_t i = releases.size(); i-- > 0;)
      if (releases[i] == t) {
        releases.erase(releases.begin() + static_cast<long>(i));
        free++;
      }
    while (!pending.empty() && pending.front().at == t) {
      waiting.push_back(pending.front());
      pending.erase(pending.begin());
    }
    std::vector<Req> still;
    for (const Req& w : waiting) {
      if (w.at + w.timeout <= t) result[w.id] = "timeout@" + fmt(w.at + w.timeout);
      else still.push_back(w);
    }
    std::stable_sort(still.begin(), still.end(), better);
    waiting = still;
    while (free > 0 && !waiting.empty()) {
      Req w = waiting.front();
      waiting.erase(waiting.begin());
      free--;
      releases.push_back(t + w.hold);
      result[w.id] = "granted@" + fmt(t);
    }
  }
  for (const Req& w : waiting) result[w.id] = "timeout@" + fmt(w.at + w.timeout);
  Value out = odyssey::list();
  for (const Req& r : requests) out.items.push_back(odyssey::text(result.count(r.id) ? result[r.id] : "unknown"));
  return out;
}
