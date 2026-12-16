// Planted bug: a message is delivered once more than maxReceives before dead-lettering (> instead of >=).
// sd-040 Visibility timeout: a received message hides for a lease; expired leases redeliver; too many receives dead-letter.
#include <cmath>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

struct Msg {
  std::string id;
  double invisibleUntil = -INFINITY;
  long long receives = 0;
  std::string holder;
  bool held = false;
};

static long visible(const std::vector<Msg>& msgs, double t) {
  for (size_t k = 0; k < msgs.size(); k++)
    if (t >= msgs[k].invisibleUntil) return static_cast<long>(k);
  return -1;
}

Value solve(const Value& input) {
  double timeout = odyssey::num(odyssey::at(input, "visibilityTimeout"));
  const Value& maxRaw = odyssey::at(input, "maxReceives");
  if (!(timeout > 0) || !odyssey::isWhole(maxRaw) || odyssey::num(maxRaw) < 1) odyssey::refuse("visibilityTimeout must be positive and maxReceives a whole number ≥ 1");
  double maxReceives = odyssey::num(maxRaw);
  std::vector<Msg> msgs;
  for (const Value& id : odyssey::items(odyssey::at(input, "messages"))) msgs.push_back(Msg{odyssey::str(id)});
  Value dead = odyssey::list(), results = odyssey::list();
  double last = -INFINITY;
  for (const Value& o : odyssey::items(odyssey::at(input, "ops"))) {
    double t = odyssey::num(odyssey::at(o, "t"));
    if (t < last) odyssey::refuse("Operations must be in time order");
    last = t;
    const std::string& consumer = odyssey::str(odyssey::at(o, "consumer"));
    if (odyssey::str(odyssey::at(o, "op")) == "delete") {
      const std::string& id = odyssey::str(odyssey::at(o, "id"));
      long i = -1;
      for (size_t k = 0; k < msgs.size(); k++)
        if (msgs[k].id == id) { i = static_cast<long>(k); break; }
      bool ok = i >= 0 && msgs[i].held && msgs[i].holder == consumer && t < msgs[i].invisibleUntil;
      if (ok) msgs.erase(msgs.begin() + i);
      results.items.push_back(odyssey::obj({{"op", odyssey::text("delete")}, {"ok", odyssey::boolean_value(ok)}}));
      continue;
    }
    long i = visible(msgs, t);
    while (i >= 0 && static_cast<double>(msgs[i].receives) > maxReceives) {
      dead.items.push_back(odyssey::text(msgs[i].id));
      msgs.erase(msgs.begin() + i);
      i = visible(msgs, t);
    }
    if (i < 0) {
      results.items.push_back(odyssey::obj({{"op", odyssey::text("receive")}, {"id", odyssey::null_value()}, {"receiveCount", odyssey::integer_value(0)}}));
      continue;
    }
    Msg& m = msgs[i];
    m.receives++;
    m.holder = consumer;
    m.held = true;
    m.invisibleUntil = t + timeout;
    results.items.push_back(odyssey::obj({{"op", odyssey::text("receive")}, {"id", odyssey::text(m.id)}, {"receiveCount", odyssey::integer_value(m.receives)}}));
  }
  return odyssey::obj({{"results", results}, {"deadLettered", dead}});
}
