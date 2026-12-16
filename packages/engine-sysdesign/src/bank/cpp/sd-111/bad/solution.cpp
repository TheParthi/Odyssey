// Planted bug: two documents become candidates only if every band matches, not any band.
// sd-111 MinHash + LSH banding: documents sharing any identical signature band become candidate pairs.
#include <algorithm>
#include <cmath>
#include <map>
#include <set>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

namespace {
double round3(double x) { return std::floor(x * 1000 + 0.5) / 1000; }
}  // namespace

Value solve(const Value& input) {
  const Value& docs = odyssey::at(input, "docs");
  const std::vector<Value>& hashes = odyssey::items(odyssey::at(input, "hashes"));
  double p = odyssey::num(odyssey::at(input, "p"));
  double bandsD = odyssey::num(odyssey::at(input, "bands"));
  double rowsD = static_cast<double>(hashes.size()) / bandsD;
  if (!(std::isfinite(rowsD) && rowsD == std::floor(rowsD)) || rowsD < 1) odyssey::refuse("The number of hashes must be a multiple of bands");
  size_t rows = static_cast<size_t>(rowsD);
  size_t bands = static_cast<size_t>(bandsD);
  std::vector<std::string> ids;
  for (const auto& f : docs.fields) ids.push_back(f.first);
  std::sort(ids.begin(), ids.end());
  std::map<std::string, std::vector<double>> sig;
  std::map<std::string, std::set<double>> sets;
  for (const std::string& id : ids) {
    std::vector<double> s;
    for (const Value& h : hashes) {
      double a = odyssey::num(odyssey::items(h).at(0));
      double b = odyssey::num(odyssey::items(h).at(1));
      double m = INFINITY;
      for (const Value& x : odyssey::items(odyssey::at(docs, id))) m = std::min(m, std::fmod(a * odyssey::num(x) + b, p));
      s.push_back(m);
    }
    sig[id] = s;
    for (const Value& x : odyssey::items(odyssey::at(docs, id))) sets[id].insert(odyssey::num(x));
  }
  Value out = odyssey::list();
  for (size_t i = 0; i < ids.size(); i++) {
    for (size_t j = i + 1; j < ids.size(); j++) {
      const std::vector<double>& sx = sig[ids[i]];
      const std::vector<double>& sy = sig[ids[j]];
      bool candidate = true;
      for (size_t k = 0; k < bands && candidate; k++) {
        bool same = true;
        for (size_t r = k * rows; r < (k + 1) * rows; r++) if (sx[r] != sy[r]) same = false;
        candidate = same;
      }
      if (!candidate) continue;
      size_t agree = 0;
      for (size_t r = 0; r < sx.size(); r++) if (sx[r] == sy[r]) agree++;
      const std::set<double>& setX = sets[ids[i]];
      const std::set<double>& setY = sets[ids[j]];
      size_t inter = 0;
      for (double v : setX) if (setY.count(v)) inter++;
      size_t uni = setX.size() + setY.size() - inter;
      out.items.push_back(odyssey::obj({{"a", odyssey::text(ids[i])},
                                        {"b", odyssey::text(ids[j])},
                                        {"estimate", odyssey::num_value(round3(static_cast<double>(agree) / static_cast<double>(sx.size())))},
                                        {"jaccard", odyssey::num_value(round3(static_cast<double>(inter) / static_cast<double>(uni)))}}));
    }
  }
  return out;
}
