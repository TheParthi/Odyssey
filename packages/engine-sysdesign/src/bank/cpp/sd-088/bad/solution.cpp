// Planted bug: on receive the merged clock is not ticked for the receiving node.
// sd-088 Vector clock on receive: merge entry-wise max, then tick your own entry.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <map>

#include "odyssey.hpp"

using odyssey::Value;

namespace {
std::string js(double d) {
  if (d == 0) return "0";
  char b[40];
  if (d == std::floor(d) && std::fabs(d) < 1e21) { std::snprintf(b, sizeof b, "%.0f", d); return b; }
  for (int p = 1; p <= 17; p++) { std::snprintf(b, sizeof b, "%.*g", p, d); if (std::strtod(b, nullptr) == d) break; }
  return b;
}
}  // namespace

Value solve(const Value& input) {
  const std::string& node = odyssey::str(odyssey::at(input, "node"));
  std::map<std::string, double> clock;
  for (const auto& f : odyssey::at(input, "clock").fields) clock[f.first] = odyssey::num(f.second);
  Value out = odyssey::list();
  for (const Value& e : odyssey::items(odyssey::at(input, "events"))) {
    if (e.kind != Value::Str) {
      const Value& recv = odyssey::at(e, "recv");
      const Value* theirs = recv.get(node);
      if ((theirs == nullptr ? 0 : odyssey::num(*theirs)) > clock[node])
        odyssey::refuse("Message claims more of " + node + "'s own entry than " + node + " has produced");
      for (const auto& f : recv.fields) clock[f.first] = std::max(clock[f.first], odyssey::num(f.second));
    }
    if (e.kind == Value::Str) clock[node] += 1;
    std::string s;
    for (const auto& kv : clock) {
      if (!(kv.second > 0)) continue;
      if (!s.empty()) s += ',';
      s += kv.first + ":" + js(kv.second);
    }
    out.items.push_back(odyssey::text(s));
  }
  return out;
}
