// sd-017 Drain backends: round robin over non-draining backends; a draining backend is removable once idle.
#include <cmath>
#include <map>
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  std::vector<std::string> backends;
  for (const Value& b : odyssey::items(odyssey::at(input, "backends"))) backends.push_back(odyssey::str(b));
  if (std::set<std::string>(backends.begin(), backends.end()).size() != backends.size()) odyssey::refuse("Backend names must be unique");
  std::map<std::string, std::set<std::string>> inFlight;
  for (const auto& b : backends) inFlight[b];
  std::set<std::string> draining;
  Value assignments = odyssey::obj();
  Value refused = odyssey::list();
  Value removableAt = odyssey::obj();
  std::set<std::string> refusedSet;
  long long cursor = 0;
  double last = -INFINITY;
  for (const Value& e : odyssey::items(odyssey::at(input, "events"))) {
    const Value& tRaw = odyssey::at(e, "t");
    double t = odyssey::num(tRaw);
    if (t < last) odyssey::refuse("Events must be in time order");
    last = t;
    const std::string& type = odyssey::str(odyssey::at(e, "type"));
    if (type == "drain") {
      const std::string& backend = odyssey::str(odyssey::at(e, "backend"));
      if (inFlight.count(backend) == 0) odyssey::refuse("Unknown backend " + backend);
      draining.insert(backend);
      if (inFlight[backend].empty()) odyssey::set(removableAt, backend, tRaw);
    } else if (type == "start") {
      const std::string& request = odyssey::str(odyssey::at(e, "request"));
      if (assignments.get(request) != nullptr || refusedSet.count(request) != 0) odyssey::refuse("Request " + request + " started twice");
      std::vector<std::string> active;
      for (const auto& b : backends)
        if (draining.count(b) == 0) active.push_back(b);
      if (active.empty()) {
        refused.items.push_back(odyssey::text(request));
        refusedSet.insert(request);
        continue;
      }
      std::string backend = active[static_cast<size_t>(cursor % static_cast<long long>(active.size()))];
      cursor++;
      odyssey::set(assignments, request, odyssey::text(backend));
      inFlight[backend].insert(request);
    } else {
      const std::string& request = odyssey::str(odyssey::at(e, "request"));
      const Value* assigned = assignments.get(request);
      if (assigned == nullptr) odyssey::refuse("Request " + request + " ended without starting");
      std::string backend = assigned->s;
      inFlight[backend].erase(request);
      if (draining.count(backend) != 0 && inFlight[backend].empty() && removableAt.get(backend) == nullptr) odyssey::set(removableAt, backend, tRaw);
    }
  }
  return odyssey::obj({{"assignments", assignments}, {"refused", refused}, {"removableAt", removableAt}});
}
