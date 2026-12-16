// Planted bug: a quadrant holding exactly capacity points still splits (< instead of <=).
// sd-107 Point quadtree: split a quadrant holding more than capacity points into four, until maxDepth.
#include <algorithm>
#include <array>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

namespace {
using Pt = std::array<double, 2>;
struct Tree {
  long long capacity = 0;
  long long maxDepth = 0;
  long long leaves = 0;
  long long nonEmptyLeaves = 0;
  long long depth = 0;
  long long overfull = 0;
  void build(double x, double y, double s, long long d, const std::vector<Pt>& pts) {
    long long n = static_cast<long long>(pts.size());
    if (n < capacity || d == maxDepth) {
      leaves++;
      if (n > 0) nonEmptyLeaves++;
      if (n > capacity) overfull++;
      depth = std::max(depth, d);
      return;
    }
    double h = s / 2;
    double mx = x + h;
    double my = y + h;
    std::vector<Pt> q[4];
    for (const Pt& p : pts) q[(p[1] < my ? 0 : 2) + (p[0] < mx ? 0 : 1)].push_back(p);
    build(x, y, h, d + 1, q[0]);
    build(mx, y, h, d + 1, q[1]);
    build(x, my, h, d + 1, q[2]);
    build(mx, my, h, d + 1, q[3]);
  }
};
}  // namespace

Value solve(const Value& input) {
  double x0 = odyssey::num(odyssey::at(input, "x0"));
  double y0 = odyssey::num(odyssey::at(input, "y0"));
  double size = odyssey::num(odyssey::at(input, "size"));
  const Value& capRaw = odyssey::at(input, "capacity");
  const Value& depthRaw = odyssey::at(input, "maxDepth");
  if (!(size > 0) || !odyssey::isWhole(capRaw) || odyssey::num(capRaw) < 1 || !odyssey::isWhole(depthRaw) || odyssey::num(depthRaw) < 0)
    odyssey::refuse("size > 0, capacity ≥ 1 and maxDepth ≥ 0 are required");
  std::vector<Pt> points;
  for (const Value& raw : odyssey::items(odyssey::at(input, "points"))) {
    const std::vector<Value>& p = odyssey::items(raw);
    double x = odyssey::num(p.at(0));
    double y = odyssey::num(p.at(1));
    if (x < x0 || x >= x0 + size || y < y0 || y >= y0 + size)
      odyssey::refuse("Point (" + odyssey::toJson(p.at(0)) + ", " + odyssey::toJson(p.at(1)) + ") is outside the region");
    points.push_back({x, y});
  }
  Tree t;
  t.capacity = odyssey::integer(capRaw);
  t.maxDepth = odyssey::integer(depthRaw);
  t.build(x0, y0, size, 0, points);
  return odyssey::obj({{"leaves", odyssey::integer_value(t.leaves)},
                       {"nonEmptyLeaves", odyssey::integer_value(t.nonEmptyLeaves)},
                       {"depth", odyssey::integer_value(t.depth)},
                       {"overfull", odyssey::integer_value(t.overfull)}});
}
