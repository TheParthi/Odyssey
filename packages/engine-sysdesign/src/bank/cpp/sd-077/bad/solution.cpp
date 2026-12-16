// Planted bug: missed beats are rounded up, so a partly elapsed interval already counts as missed.
// sd-077 Missed heartbeats: whole intervals of silence; at least one is suspect, deadAfter or more is dead.
#include <cmath>
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  double interval = odyssey::num(odyssey::at(input, "interval"));
  const Value& deadRaw = odyssey::at(input, "deadAfter");
  double now = odyssey::num(odyssey::at(input, "now"));
  if (!(interval > 0)) odyssey::refuse("interval must be positive");
  if (!odyssey::isWhole(deadRaw) || odyssey::num(deadRaw) < 1) odyssey::refuse("deadAfter must be a whole number ≥ 1");
  double deadAfter = odyssey::num(deadRaw);
  Value out = odyssey::list();
  for (const Value& s : odyssey::items(odyssey::at(input, "lastSeen"))) {
    const std::string& node = odyssey::str(odyssey::at(s, "node"));
    double at = odyssey::num(odyssey::at(s, "at"));
    if (at > now) odyssey::refuse(node + ": last heartbeat is in the future");
    double missed = std::ceil((now - at) / interval);
    const char* status = missed >= deadAfter ? "dead" : missed >= 1 ? "suspect" : "alive";
    out.items.push_back(odyssey::obj({{"node", odyssey::text(node)}, {"missed", odyssey::num_value(missed)}, {"status", odyssey::text(status)}}));
  }
  return out;
}
