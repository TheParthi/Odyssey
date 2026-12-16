// Planted bug: children are visited even when their bounding box misses the query.
// sd-108 R-tree range query: descend only into children whose bounding box overlaps the query.
#include <algorithm>
#include <array>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

namespace {
using Box = std::array<double, 4>;
Box box(const Value& b) {
  return {odyssey::num(odyssey::at(b, "minX")), odyssey::num(odyssey::at(b, "minY")), odyssey::num(odyssey::at(b, "maxX")), odyssey::num(odyssey::at(b, "maxY"))};
}
bool valid(const Box& b) { return b[0] <= b[2] && b[1] <= b[3]; }
struct Query {
  Box q;
  std::vector<std::string> matches;
  Value visited = odyssey::list();
  bool hits(const Box& b) const { return b[0] <= q[2] && q[0] <= b[2] && b[1] <= q[3] && q[1] <= b[3]; }
  void visit(const Value& n) {
    visited.items.push_back(odyssey::text(odyssey::str(odyssey::at(n, "name"))));
    const Value* entries = n.get("entries");
    if (entries != nullptr && entries->kind != Value::Null)
      for (const Value& e : odyssey::items(*entries))
        if (hits(box(odyssey::at(e, "box")))) matches.push_back(odyssey::str(odyssey::at(e, "id")));
    const Value* children = n.get("children");
    if (children != nullptr && children->kind != Value::Null)
      for (const Value& c : odyssey::items(*children)) {
        Box mbr = box(odyssey::at(c, "mbr"));
        if (!valid(mbr)) odyssey::refuse("Node " + odyssey::str(odyssey::at(c, "name")) + " has an invalid box");
        visit(c);
      }
  }
};
}  // namespace

Value solve(const Value& input) {
  Query s;
  s.q = box(odyssey::at(input, "query"));
  if (!valid(s.q)) odyssey::refuse("A box needs min ≤ max on both axes");
  s.visit(odyssey::at(input, "root"));
  std::sort(s.matches.begin(), s.matches.end());
  Value matches = odyssey::list();
  for (const std::string& m : s.matches) matches.items.push_back(odyssey::text(m));
  return odyssey::obj({{"matches", matches}, {"visited", s.visited}});
}
