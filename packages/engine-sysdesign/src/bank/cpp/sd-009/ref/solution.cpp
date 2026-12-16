// sd-009 Session guarantees: find reads that break read-your-writes or monotonic reads.
#include <algorithm>
#include <map>

#include "odyssey.hpp"

using odyssey::Value;

static Value violation(long long index, const std::string& session, const std::string& key, const std::string& rule, long long saw, long long required) {
  return odyssey::obj({{"index", odyssey::integer_value(index)}, {"session", odyssey::text(session)}, {"key", odyssey::text(key)}, {"rule", odyssey::text(rule)}, {"saw", odyssey::integer_value(saw)}, {"required", odyssey::integer_value(required)}});
}

Value solve(const Value& input) {
  std::map<std::string, long long> wrote, read;
  Value violations = odyssey::list();
  const std::vector<Value>& history = odyssey::items(input);
  for (size_t index = 0; index < history.size(); index++) {
    const Value& op = history[index];
    const Value& v = odyssey::at(op, "version");
    if (!odyssey::isWhole(v) || odyssey::num(v) < 0) odyssey::refuse("Operation " + std::to_string(index) + ": version must be a whole number ≥ 0");
    long long version = odyssey::integer(v);
    const std::string& session = odyssey::str(odyssey::at(op, "session"));
    const std::string& key = odyssey::str(odyssey::at(op, "key"));
    std::string slot = session + std::string(1, '\0') + key;
    if (odyssey::str(odyssey::at(op, "type")) == "write") {
      wrote[slot] = std::max(wrote[slot], version);
      continue;
    }
    long long mustSeeOwn = wrote[slot];
    long long mustNotGoBack = read[slot];
    long long i = static_cast<long long>(index);
    if (version < mustSeeOwn) violations.items.push_back(violation(i, session, key, "read-your-writes", version, mustSeeOwn));
    if (version < mustNotGoBack) violations.items.push_back(violation(i, session, key, "monotonic-reads", version, mustNotGoBack));
    read[slot] = std::max(mustNotGoBack, version);
  }
  return violations;
}
