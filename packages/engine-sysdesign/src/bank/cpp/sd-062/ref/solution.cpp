// sd-062 Dictionary encoding: distinct values get codes in first-seen order; codes are 1, 2 or 4 bytes wide.
#include <map>
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  const auto& values = odyssey::items(odyssey::at(input, "values"));
  std::map<std::string, long long> index;
  Value dictionary = odyssey::list(), codes = odyssey::list();
  long long rawBytes = 0, dictBytes = 0;
  for (const Value& o : values) {
    const std::string& v = odyssey::str(o);  // already UTF-8, so size() is the byte count
    rawBytes += static_cast<long long>(v.size());
    auto it = index.find(v);
    long long code;
    if (it == index.end()) {
      code = static_cast<long long>(dictionary.items.size());
      index[v] = code;
      dictionary.items.push_back(odyssey::text(v));
      dictBytes += static_cast<long long>(v.size());
    } else {
      code = it->second;
    }
    codes.items.push_back(odyssey::integer_value(code));
  }
  size_t n = dictionary.items.size();
  long long width = n <= 256 ? 1 : n <= 65536 ? 2 : 4;
  long long encoded = dictBytes + static_cast<long long>(codes.items.size()) * width;
  return odyssey::obj({{"dictionary", dictionary}, {"codes", codes}, {"codeWidth", odyssey::integer_value(width)}, {"rawBytes", odyssey::integer_value(rawBytes)}, {"encodedBytes", odyssey::integer_value(encoded)}});
}
