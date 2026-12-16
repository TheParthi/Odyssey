// Planted bug: an instance expires only strictly after its lease ends, so it is still listed at the expiry instant.
// sd-115 Lease-based service registry: instances expire unless they heartbeat within the ttl.
#include <cmath>
#include <map>

#include "odyssey.hpp"

using odyssey::Value;

namespace {
struct Entry {
  std::string service;
  double until = 0;
};
}  // namespace

Value solve(const Value& input) {
  double ttl = odyssey::num(odyssey::at(input, "ttl"));
  if (!(ttl > 0)) odyssey::refuse("ttl must be positive");
  std::map<std::string, Entry> entries;
  double lastT = -INFINITY;
  Value results = odyssey::list();
  for (const Value& o : odyssey::items(odyssey::at(input, "ops"))) {
    double t = odyssey::num(odyssey::at(o, "t"));
    const std::string& op = odyssey::str(odyssey::at(o, "op"));
    if (t < lastT) odyssey::refuse("Operations must be in time order");
    lastT = t;
    for (auto it = entries.begin(); it != entries.end();) {
      if (t > it->second.until) it = entries.erase(it);
      else ++it;
    }
    std::string out;
    if (op == "register") {
      entries[odyssey::str(odyssey::at(o, "instance"))] = Entry{odyssey::str(odyssey::at(o, "service")), t + ttl};
      out = "ok";
    } else if (op == "heartbeat") {
      auto it = entries.find(odyssey::str(odyssey::at(o, "instance")));
      if (it == entries.end()) out = "expired: re-register";
      else {
        it->second.until = t + ttl;
        out = "ok";
      }
    } else if (op == "deregister") out = entries.erase(odyssey::str(odyssey::at(o, "instance"))) > 0 ? "ok" : "unknown";
    else {
      const std::string& service = odyssey::str(odyssey::at(o, "service"));
      for (const auto& kv : entries)
        if (kv.second.service == service) out += (out.empty() ? "" : ",") + kv.first;
      if (out.empty()) out = "none";
    }
    results.items.push_back(odyssey::text(out));
  }
  return results;
}
