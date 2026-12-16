// Planted bug: a gap exactly equal to the limit starts a new session.
// sd-122 Session windows: per user, sorted events split into sessions wherever the gap exceeds the limit.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <map>
#include <vector>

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
  double gap = odyssey::num(odyssey::at(input, "gap"));
  if (!(gap > 0)) odyssey::refuse("gap must be positive");
  std::map<std::string, std::vector<double>> byUser;
  for (const Value& e : odyssey::items(odyssey::at(input, "events"))) byUser[odyssey::str(odyssey::at(e, "user"))].push_back(odyssey::num(odyssey::at(e, "t")));
  Value out = odyssey::list();
  for (auto& kv : byUser) {
    std::vector<double>& ts = kv.second;
    std::stable_sort(ts.begin(), ts.end());
    double start = ts[0];
    double prev = start;
    long long n = 0;
    for (double t : ts) {
      if (n > 0 && t - prev >= gap) {
        out.items.push_back(odyssey::text(kv.first + ": " + js(start) + "-" + js(prev) + " (" + std::to_string(n) + ")"));
        start = t;
        n = 0;
      }
      prev = t;
      n++;
    }
    out.items.push_back(odyssey::text(kv.first + ": " + js(start) + "-" + js(prev) + " (" + std::to_string(n) + ")"));
  }
  return out;
}
