// Planted bug: a key recreated after expiry restarts at version 1 instead of continuing its history.
// sd-052 Versioned KV with TTL and CAS: versions never repeat for a key, even after expiry or delete.
#include <cmath>
#include <map>
#include <optional>
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

struct Entry {
  std::string value;
  long long version;
  std::optional<double> expiresAt;
};

Value solve(const Value& input) {
  std::map<std::string, Entry> live;
  std::map<std::string, long long> lastVersion;
  double lastT = -INFINITY;
  Value out = odyssey::list();
  for (const Value& o : odyssey::items(odyssey::at(input, "ops"))) {
    double t = odyssey::num(odyssey::at(o, "t"));
    if (t < lastT) odyssey::refuse("Operations must be in time order");
    lastT = t;
    const std::string& key = odyssey::str(odyssey::at(o, "key"));
    const std::string& op = odyssey::str(odyssey::at(o, "op"));
    auto it = live.find(key);
    if (it != live.end() && it->second.expiresAt && t >= *it->second.expiresAt) {
      live.erase(it);
      it = live.end();
    }
    std::optional<Entry> e;
    if (it != live.end()) e = it->second;
    long long have = e ? e->version : 0;
    std::string result;
    if (op == "get") {
      result = e ? e->value + "@v" + std::to_string(e->version) : "null";
    } else if (op == "delete") {
      live.erase(key);
      result = e ? "deleted" : "noop";
    } else if (op == "cas" && static_cast<double>(have) != odyssey::num(odyssey::at(o, "expect"))) {
      result = "conflict v" + std::to_string(have);
    } else {
      long long version = have + 1;
      std::optional<double> expiresAt;
      if (op == "put") {
        if (const Value* ttl = o.get("ttl")) expiresAt = t + odyssey::num(*ttl);
      } else if (e) {
        expiresAt = e->expiresAt;
      }
      live[key] = Entry{odyssey::str(odyssey::at(o, "value")), version, expiresAt};
      result = op == "put" ? "v" + std::to_string(version) : "ok v" + std::to_string(version);
    }
    out.items.push_back(odyssey::text(result));
  }
  return out;
}
