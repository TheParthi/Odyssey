// Planted bug: cancelling a reservation does not return its stock.
// sd-103 Idempotent reservation: each saga reserves once; cancel returns stock; confirm locks it; repeats are harmless.
#include <map>

#include "odyssey.hpp"

using odyssey::Value;

namespace {
struct Saga {
  std::string state;
  long long qty = 0;
};
}  // namespace

Value solve(const Value& input) {
  const Value& stockRaw = odyssey::at(input, "stock");
  if (!odyssey::isWhole(stockRaw) || odyssey::num(stockRaw) < 0) odyssey::refuse("Stock must be a non-negative integer");
  long long available = odyssey::integer(stockRaw);
  std::map<std::string, Saga> sagas;
  Value log = odyssey::list();
  for (const Value& c : odyssey::items(odyssey::at(input, "commands"))) {
    const std::string& id = odyssey::str(odyssey::at(c, "saga"));
    const std::string& cmd = odyssey::str(odyssey::at(c, "cmd"));
    auto it = sagas.find(id);
    Saga* s = it == sagas.end() ? nullptr : &it->second;
    std::string out;
    if (cmd == "reserve") {
      const Value& qtyRaw = odyssey::at(c, "qty");
      if (!odyssey::isWhole(qtyRaw) || odyssey::num(qtyRaw) < 1) odyssey::refuse("Quantity must be a positive integer");
      long long qty = odyssey::integer(qtyRaw);
      if (s == nullptr) {
        if (qty <= available) {
          available -= qty;
          sagas[id] = Saga{"reserved", qty};
          out = "reserved";
        } else {
          sagas[id] = Saga{"rejected", 0};
          out = "rejected: insufficient (" + std::to_string(available) + " < " + std::to_string(qty) + ")";
        }
      } else out = s->state == "cancelled" ? "ignored: cancelled" : "already " + s->state;
    } else if (cmd == "cancel") {
      if (s == nullptr) {
        sagas[id] = Saga{"cancelled", 0};
        out = "cancelled (nothing reserved)";
      } else if (s->state == "reserved") {
        s->state = "cancelled";
        out = "cancelled";
      } else if (s->state == "confirmed") out = "refused: confirmed";
      else out = "already " + s->state;
    } else if (s != nullptr && s->state == "reserved") {
      s->state = "confirmed";
      out = "confirmed";
    } else out = s != nullptr && s->state == "confirmed" ? "already confirmed" : "refused: " + (s == nullptr ? std::string("unknown") : s->state);
    log.items.push_back(odyssey::text(out));
  }
  return odyssey::obj({{"log", log}, {"available", odyssey::integer_value(available)}});
}
