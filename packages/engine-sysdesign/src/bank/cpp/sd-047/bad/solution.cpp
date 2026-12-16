// Planted bug: the score is the raw dot product, not normalised by the vector lengths.
// sd-047 Cosine nearest neighbours: score by cosine similarity, highest first, ties by id.
#include <algorithm>
#include <cmath>
#include <string>
#include <utility>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

static double norm(const std::vector<Value>& v) {
  double s = 0;
  for (const Value& x : v) s += odyssey::num(x) * odyssey::num(x);
  return std::sqrt(s);
}

Value solve(const Value& input) {
  const auto& query = odyssey::items(odyssey::at(input, "query"));
  double qn = norm(query);
  if (qn == 0) odyssey::refuse("The query vector is all zeros; cosine similarity is undefined");
  const Value& kRaw = odyssey::at(input, "k");
  if (!odyssey::isWhole(kRaw) || odyssey::num(kRaw) < 1) odyssey::refuse("k must be a whole number ≥ 1");
  double k = odyssey::num(kRaw);
  std::vector<std::pair<std::string, double>> scored;
  for (const Value& item : odyssey::items(odyssey::at(input, "items"))) {
    const std::string& id = odyssey::str(odyssey::at(item, "id"));
    const auto& vector = odyssey::items(odyssey::at(item, "vector"));
    if (vector.size() != query.size()) odyssey::refuse(id + ": dimension " + std::to_string(vector.size()) + " ≠ query dimension " + std::to_string(query.size()));
    double vn = norm(vector);
    if (vn == 0) odyssey::refuse(id + " is all zeros");
    double dot = 0;
    for (size_t i = 0; i < vector.size(); i++) dot += odyssey::num(vector[i]) * odyssey::num(query[i]);
    scored.push_back({id, dot / qn});
  }
  std::stable_sort(scored.begin(), scored.end(), [](const auto& a, const auto& b) { return a.second != b.second ? a.second > b.second : a.first < b.first; });
  Value out = odyssey::list();
  for (size_t i = 0; i < scored.size() && static_cast<double>(i) < k; i++)
    out.items.push_back(odyssey::obj({{"id", odyssey::text(scored[i].first)}, {"score", odyssey::num_value(scored[i].second)}}));
  return out;
}
