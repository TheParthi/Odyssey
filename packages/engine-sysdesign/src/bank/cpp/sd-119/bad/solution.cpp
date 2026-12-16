// Planted bug: words are not lower-cased, so "The" and "the" are counted separately.
// sd-119 MapReduce word count with a combiner: each mapper pre-sums its words; the reducer finds the top word (ties alphabetical).
#include <map>
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

namespace {
bool isWordChar(char c) { return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c == '\''; }
}  // namespace

Value solve(const Value& input) {
  const std::vector<Value>& splits = odyssey::items(odyssey::at(input, "splits"));
  if (splits.empty()) odyssey::refuse("At least one split (mapper) is needed");
  Value perMapper = odyssey::list();
  std::map<std::string, long long> totals;
  for (const Value& split : splits) {
    std::map<std::string, long long> local;
    for (const Value& doc : odyssey::items(split)) {
      std::string text = odyssey::str(doc);
      size_t i = 0;
      while (i < text.size()) {
        size_t j = i;
        while (j < text.size() && isWordChar(text[j])) j++;
        if (j > i) {
          local[text.substr(i, j - i)]++;
          i = j;
        } else i++;
      }
    }
    perMapper.items.push_back(odyssey::integer_value(static_cast<long long>(local.size())));
    for (const auto& kv : local) totals[kv.first] += kv.second;
  }
  Value word = odyssey::null_value();
  long long count = 0;
  for (const auto& kv : totals) {
    if (kv.second > count) {
      word = odyssey::text(kv.first);
      count = kv.second;
    }
  }
  return odyssey::obj({{"word", word}, {"count", odyssey::integer_value(count)}, {"perMapper", perMapper}});
}
