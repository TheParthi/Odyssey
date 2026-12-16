// Planted bug: when the message's l wins, the counter restarts at 0 instead of c_m + 1.
// sd-089 Hybrid logical clock: l tracks the largest physical time seen, c breaks ties; drifting messages are rejected.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>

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
  double maxDrift = odyssey::num(odyssey::at(input, "maxDrift"));
  if (!(maxDrift >= 0)) odyssey::refuse("maxDrift must be non-negative");
  double l = odyssey::num(odyssey::at(input, "l"));
  double c = odyssey::num(odyssey::at(input, "c"));
  Value out = odyssey::list();
  for (const Value& e : odyssey::items(odyssey::at(input, "events"))) {
    double pt = odyssey::num(odyssey::at(e, "pt"));
    if (odyssey::str(odyssey::at(e, "type")) == "local") {
      double next = std::max(l, pt);
      c = next == l ? c + 1 : 0;
      l = next;
    } else {
      double ml = odyssey::num(odyssey::at(e, "l"));
      double mc = odyssey::num(odyssey::at(e, "c"));
      if (ml - pt > maxDrift) {
        out.items.push_back(odyssey::text("rejected (drift " + js(ml - pt) + ")"));
        continue;
      }
      double next = std::max({l, ml, pt});
      if (next == l && next == ml) c = std::max(c, mc) + 1;
      else if (next == l) c = c + 1;
      else if (next == ml) c = 0;
      else c = 0;
      l = next;
    }
    out.items.push_back(odyssey::text(js(l) + "." + js(c)));
  }
  return out;
}
