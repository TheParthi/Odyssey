// Planted bug: overlapping children are summed instead of merged, so shared time is subtracted twice.
// sd-146 Span exclusive (self) time: duration minus the union of its children's intervals, clipped to the span.
#include <algorithm>
#include <cmath>
#include <utility>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const std::vector<Value>& spans = odyssey::items(odyssey::at(input, "spans"));
  for (const Value& s : spans)
    if (odyssey::num(odyssey::at(s, "end")) < odyssey::num(odyssey::at(s, "start"))) odyssey::refuse("Span " + odyssey::str(odyssey::at(s, "name")) + " ends before it starts");
  Value out = odyssey::list();
  for (const Value& s : spans) {
    double start = odyssey::num(odyssey::at(s, "start"));
    double end = odyssey::num(odyssey::at(s, "end"));
    const std::string& id = odyssey::str(odyssey::at(s, "id"));
    std::vector<std::pair<double, double>> kids;
    for (const Value& c : spans) {
      const Value* parent = c.get("parent");
      if (parent == nullptr || parent->kind != Value::Str || parent->s != id) continue;
      double a = std::max(odyssey::num(odyssey::at(c, "start")), start);
      double b = std::min(odyssey::num(odyssey::at(c, "end")), end);
      if (b > a) kids.push_back({a, b});
    }
    std::stable_sort(kids.begin(), kids.end(), [](const auto& x, const auto& y) { return x.first < y.first; });
    double covered = 0, curStart = -INFINITY, curEnd = -INFINITY;
    for (const auto& k : kids) {
      if (k.first > curEnd) {
        if (curEnd > curStart) covered += curEnd - curStart;
        curStart = k.first;
        curEnd = k.second;
      } else {
        covered += curEnd - curStart;
        curStart = k.first;
        curEnd = k.second;
      }
    }
    if (curEnd > curStart) covered += curEnd - curStart;
    out.items.push_back(odyssey::list({odyssey::text(odyssey::str(odyssey::at(s, "name"))), odyssey::num_value(end - start - covered)}));
  }
  return out;
}
