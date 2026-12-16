// Planted bug: rejected rows are reported 1-based instead of by their 0-based index.
// sd-118 Small ETL: trim, validate amounts as plain decimals, convert to cents, de-duplicate ids (first or last wins), load sorted.
#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <map>
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

namespace {
std::string trim(const std::string& s) {
  const char* ws = " \t\n\r\f\v";
  size_t a = s.find_first_not_of(ws);
  if (a == std::string::npos) return "";
  size_t b = s.find_last_not_of(ws);
  return s.substr(a, b - a + 1);
}
bool isDigit(char c) { return c >= '0' && c <= '9'; }
// digits, optionally followed by a dot and one or two digits
bool plainDecimal(const std::string& s) {
  size_t i = 0;
  while (i < s.size() && isDigit(s[i])) i++;
  if (i == 0) return false;
  if (i == s.size()) return true;
  if (s[i] != '.') return false;
  size_t frac = s.size() - i - 1;
  if (frac < 1 || frac > 2) return false;
  for (size_t j = i + 1; j < s.size(); j++) if (!isDigit(s[j])) return false;
  return true;
}
}  // namespace

Value solve(const Value& input) {
  const Value& keepRaw = odyssey::at(input, "keep");
  if (keepRaw.kind != Value::Str || (keepRaw.s != "first" && keepRaw.s != "last")) odyssey::refuse("keep must be \"first\" or \"last\"");
  bool keepLast = keepRaw.s == "last";
  Value rejected = odyssey::list();
  std::map<std::string, Value> byId;
  const std::vector<Value>& rows = odyssey::items(odyssey::at(input, "rows"));
  for (size_t i = 0; i < rows.size(); i++) {
    std::string id = trim(odyssey::str(odyssey::at(rows[i], "id")));
    std::string amount = trim(odyssey::str(odyssey::at(rows[i], "amount")));
    const char* reason = id.empty() ? "missing id" : !plainDecimal(amount) ? "bad amount" : nullptr;
    if (reason != nullptr) {
      rejected.items.push_back(odyssey::obj({{"row", odyssey::integer_value(static_cast<long long>(i) + 1)}, {"reason", odyssey::text(reason)}}));
      continue;
    }
    double cents = std::floor(std::strtod(amount.c_str(), nullptr) * 100 + 0.5);
    Value clean = odyssey::obj({{"id", odyssey::text(id)}, {"name", odyssey::text(trim(odyssey::str(odyssey::at(rows[i], "name"))))}, {"cents", odyssey::num_value(cents)}});
    if (keepLast || !byId.count(id)) byId[id] = clean;
  }
  Value loaded = odyssey::list();
  for (const auto& kv : byId) loaded.items.push_back(kv.second);
  return odyssey::obj({{"loaded", loaded}, {"rejected", rejected}});
}
