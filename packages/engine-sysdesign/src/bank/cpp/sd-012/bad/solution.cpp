// Planted bug: an entry is still served at exactly its expiry time (< instead of <=).
// sd-012 DNS TTL cache: entries expire at put time + TTL; when full, evict the entry closest to expiry.
#include <cmath>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

struct Entry {
  std::string name;
  std::string address;
  double expiresAt;
};

static std::string lower(std::string s) {
  for (char& c : s)
    if (c >= 'A' && c <= 'Z') c = static_cast<char>(c - 'A' + 'a');
  return s;
}

Value solve(const Value& input) {
  const Value& cap = odyssey::at(input, "capacity");
  if (!odyssey::isWhole(cap) || odyssey::num(cap) < 1) odyssey::refuse("capacity must be a whole number ≥ 1");
  double capacity = odyssey::num(cap);
  std::vector<Entry> entries;  // insertion order, like a JS Map
  Value results = odyssey::list();
  double now = -INFINITY;
  for (const Value& op : odyssey::items(odyssey::at(input, "ops"))) {
    const std::string& kind = odyssey::str(odyssey::at(op, "op"));
    double at = odyssey::num(odyssey::at(op, "at"));
    if (at < now) odyssey::refuse("Time went backwards at " + kind + " " + odyssey::str(odyssey::at(op, "name")));
    now = at;
    std::string name = lower(odyssey::str(odyssey::at(op, "name")));
    std::erase_if(entries, [now](const Entry& e) { return e.expiresAt < now; });
    auto find = [&entries](const std::string& n) {
      for (size_t k = 0; k < entries.size(); k++)
        if (entries[k].name == n) return static_cast<long>(k);
      return -1L;
    };
    if (kind == "put") {
      double ttl = odyssey::num(odyssey::at(op, "ttl"));
      if (!(ttl >= 0)) odyssey::refuse("TTL for " + name + " must not be negative");
      if (ttl == 0) continue;
      long existing = find(name);
      if (existing < 0 && static_cast<double>(entries.size()) >= capacity) {
        long victim = -1;
        double soonest = INFINITY;
        for (size_t k = 0; k < entries.size(); k++)
          if (entries[k].expiresAt < soonest) { soonest = entries[k].expiresAt; victim = static_cast<long>(k); }
        if (victim >= 0) entries.erase(entries.begin() + victim);
      }
      const std::string& address = odyssey::str(odyssey::at(op, "address"));
      if (existing >= 0) {
        entries[existing].address = address;
        entries[existing].expiresAt = now + ttl;
      } else {
        entries.push_back({name, address, now + ttl});
      }
    } else {
      long hit = find(name);
      results.items.push_back(hit < 0 ? odyssey::null_value() : odyssey::text(entries[hit].address));
    }
  }
  return results;
}
