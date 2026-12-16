// Planted bug: deduplication is keyed on the message content (account and amount) instead of the message id.
// sd-036 Idempotent consumer: apply each message id once; redeliveries are recorded and skipped.
#include <set>
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  std::set<std::string> processed;
  Value balances = odyssey::obj();
  Value duplicates = odyssey::list();
  for (const Value& d : odyssey::items(odyssey::at(input, "deliveries"))) {
    const std::string& id = odyssey::str(odyssey::at(d, "messageId"));
    std::string dedupe = odyssey::str(odyssey::at(d, "account")) + ":" + odyssey::toJson(odyssey::at(d, "amount"));
    const Value& amount = odyssey::at(d, "amount");
    if (!odyssey::isWhole(amount)) odyssey::refuse(id + ": amounts are whole cents");
    if (processed.count(dedupe) != 0) {
      duplicates.items.push_back(odyssey::text(id));
      continue;
    }
    const std::string& account = odyssey::str(odyssey::at(d, "account"));
    const Value* prior = balances.get(account);
    odyssey::set(balances, account, odyssey::integer_value((prior ? prior->i : 0) + odyssey::integer(amount)));
    processed.insert(dedupe);
  }
  return odyssey::obj({{"balances", balances}, {"applied", odyssey::integer_value(static_cast<long long>(processed.size()))}, {"duplicates", duplicates}});
}
