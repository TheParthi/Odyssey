// Planted bug: on equal keys the older copy is kept instead of the newer one.
// sd-055 Merge two SSTables: a linear merge where the newer copy of a key wins; tombstones vanish at the bottom.
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

static const std::string& key(const Value& e) { return odyssey::str(odyssey::items(e)[0]); }
static bool tombstone(const Value& e) { return odyssey::items(e).size() < 2 || odyssey::items(e)[1].kind == Value::Null; }

Value solve(const Value& input) {
  const auto& newer = odyssey::items(odyssey::at(input, "newer"));
  const auto& older = odyssey::items(odyssey::at(input, "older"));
  for (size_t j = 1; j < newer.size(); j++)
    if (key(newer[j - 1]) >= key(newer[j])) odyssey::refuse("newer must be sorted with unique keys");
  for (size_t j = 1; j < older.size(); j++)
    if (key(older[j - 1]) >= key(older[j])) odyssey::refuse("older must be sorted with unique keys");
  bool bottommost = odyssey::boolean(odyssey::at(input, "bottommost"));
  Value out = odyssey::list();
  auto emit = [&](const Value& e) {
    if (!(tombstone(e) && bottommost)) out.items.push_back(e);
  };
  size_t i = 0, j = 0;
  long long comparisons = 0;
  while (i < newer.size() && j < older.size()) {
    const std::string& a = key(newer[i]);
    const std::string& b = key(older[j]);
    comparisons++;
    if (a < b) emit(newer[i++]);
    else if (b < a) emit(older[j++]);
    else {
      emit(older[j++]);
      i++;
    }
  }
  for (; i < newer.size(); i++) emit(newer[i]);
  for (; j < older.size(); j++) emit(older[j]);
  return odyssey::obj({{"entries", out}, {"comparisons", odyssey::integer_value(comparisons)}});
}
