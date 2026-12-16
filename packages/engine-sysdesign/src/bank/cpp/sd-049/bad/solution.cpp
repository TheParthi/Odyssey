// Planted bug: documents scoring zero (terms in every document) are kept in the results.
// sd-049 Inverted index search: score = sum over query terms of tf × ln(N / df); zero scores dropped.
#include <algorithm>
#include <cmath>
#include <map>
#include <string>
#include <utility>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

static std::vector<std::string> tokens(const std::string& text) {
  std::vector<std::string> out;
  std::string cur;
  for (size_t i = 0; i <= text.size(); i++) {
    char c = i < text.size() ? text[i] : ' ';
    if (c >= 'A' && c <= 'Z') c = static_cast<char>(c - 'A' + 'a');
    if ((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9')) cur += c;
    else if (!cur.empty()) {
      out.push_back(cur);
      cur.clear();
    }
  }
  return out;
}

// A small insertion-ordered map, like a JS Map.
template <typename V>
struct Ordered {
  std::vector<std::pair<std::string, V>> entries;
  V* find(const std::string& k) {
    for (auto& e : entries)
      if (e.first == k) return &e.second;
    return nullptr;
  }
  V& operator[](const std::string& k) {
    if (V* v = find(k)) return *v;
    entries.push_back({k, V{}});
    return entries.back().second;
  }
};

Value solve(const Value& input) {
  const auto& docs = odyssey::items(odyssey::at(input, "docs"));
  std::map<std::string, Ordered<long long>> index;
  for (const Value& d : docs) {
    const std::string& id = odyssey::str(odyssey::at(d, "id"));
    for (const auto& t : tokens(odyssey::str(odyssey::at(d, "text")))) index[t][id]++;
  }
  double n = static_cast<double>(docs.size());
  Ordered<double> scores;
  std::vector<std::string> seen;
  for (const auto& term : tokens(odyssey::str(odyssey::at(input, "query")))) {
    if (std::find(seen.begin(), seen.end(), term) != seen.end()) continue;
    seen.push_back(term);
    auto it = index.find(term);
    if (it == index.end()) continue;
    double idf = std::log(n / static_cast<double>(it->second.entries.size()));
    for (auto& [doc, tf] : it->second.entries) scores[doc] += static_cast<double>(tf) * idf;
  }
  std::vector<std::pair<std::string, double>> ranked;
  for (auto& e : scores.entries)
    if (e.second >= 0) ranked.push_back(e);
  std::stable_sort(ranked.begin(), ranked.end(), [](const auto& a, const auto& b) { return a.second != b.second ? a.second > b.second : a.first < b.first; });
  Value out = odyssey::list();
  for (auto& r : ranked) out.items.push_back(odyssey::obj({{"id", odyssey::text(r.first)}, {"score", odyssey::num_value(r.second)}}));
  return out;
}
