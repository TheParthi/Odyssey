// Planted bug: an overlapping segment is delivered whole, repeating bytes already delivered.
// sd-016 TCP reassembly: deliver contiguous bytes from the ISN, buffer (merged) ranges beyond the gap.
#include <algorithm>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

struct Segment {
  long long seq;
  std::string data;
};

Value solve(const Value& input) {
  std::vector<Segment> segs;
  for (const Value& s : odyssey::items(odyssey::at(input, "segments"))) {
    const std::string& data = odyssey::str(odyssey::at(s, "data"));
    const Value& seq = odyssey::at(s, "seq");
    if (data.empty() || !odyssey::isWhole(seq)) odyssey::refuse("Segments need a whole sequence number and non-empty data");
    segs.push_back({odyssey::integer(seq), data});
  }
  std::stable_sort(segs.begin(), segs.end(), [](const Segment& a, const Segment& b) { return a.seq < b.seq; });
  long long cursor = odyssey::integer(odyssey::at(input, "isn"));
  std::string delivered;
  bool progress = true;
  while (progress) {
    progress = false;
    for (const Segment& s : segs) {
      long long end = s.seq + static_cast<long long>(s.data.size());
      if (s.seq <= cursor && end > cursor) {
        delivered += s.data;
        cursor = end;
        progress = true;
      }
    }
  }
  std::vector<std::pair<long long, long long>> buffered;
  for (const Segment& s : segs) {
    if (s.seq <= cursor) continue;
    long long a = s.seq, b = s.seq + static_cast<long long>(s.data.size());
    if (!buffered.empty() && a <= buffered.back().second) buffered.back().second = std::max(buffered.back().second, b);
    else buffered.push_back({a, b});
  }
  Value ranges = odyssey::list();
  for (auto& r : buffered) ranges.items.push_back(odyssey::list({odyssey::integer_value(r.first), odyssey::integer_value(r.second)}));
  return odyssey::obj({{"delivered", odyssey::text(delivered)}, {"nextExpected", odyssey::integer_value(cursor)}, {"buffered", ranges}});
}
