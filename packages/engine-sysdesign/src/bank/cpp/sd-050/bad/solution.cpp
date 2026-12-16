// Planted bug: the words are not lower-cased, so capitalised words never match the phrase.
// sd-050 Phrase query: a positional index; the phrase starts at p when word i sits at p + i in the same doc.
#include <algorithm>
#include <map>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

static std::vector<std::string> words(const std::string& text) {
  std::vector<std::string> out;
  std::string cur;
  for (size_t i = 0; i <= text.size(); i++) {
    char c = i < text.size() ? text[i] : ' ';
    if ((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9')) cur += c;
    else if (!cur.empty()) {
      out.push_back(cur);
      cur.clear();
    }
  }
  return out;
}

Value solve(const Value& input) {
  auto q = words(odyssey::str(odyssey::at(input, "phrase")));
  if (q.empty()) odyssey::refuse("The phrase has no words");
  // word -> doc -> positions (docs ordered by id, which is the order the output needs)
  std::map<std::string, std::map<std::string, std::vector<long long>>> index;
  for (const auto& [doc, text] : odyssey::at(input, "docs").fields) {
    auto ws = words(odyssey::str(text));
    for (size_t pos = 0; pos < ws.size(); pos++) index[ws[pos]][doc].push_back(static_cast<long long>(pos));
  }
  Value out = odyssey::list();
  auto first = index.find(q[0]);
  if (first == index.end()) return out;
  for (const auto& [doc, starts] : first->second) {
    Value positions = odyssey::list();
    for (long long p : starts) {
      bool all = true;
      for (size_t i = 0; i < q.size() && all; i++) {
        auto w = index.find(q[i]);
        if (w == index.end() || w->second.count(doc) == 0) { all = false; break; }
        const auto& at = w->second.at(doc);
        all = std::find(at.begin(), at.end(), p + static_cast<long long>(i)) != at.end();
      }
      if (all) positions.items.push_back(odyssey::integer_value(p));
    }
    if (!positions.items.empty()) out.items.push_back(odyssey::obj({{"doc", odyssey::text(doc)}, {"positions", positions}}));
  }
  return out;
}
