// Planted bug: a receive takes the larger clock but forgets to tick (+1).
// sd-082 Lamport clocks: tick on local and send, max(own, stamp) + 1 on receive.
#include <algorithm>
#include <map>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  std::map<std::string, long long> clock;
  std::map<std::string, long long> sent;
  Value stamps = odyssey::list();
  for (const Value& e : odyssey::items(odyssey::at(input, "events"))) {
    const std::string& proc = odyssey::str(odyssey::at(e, "proc"));
    const std::string& type = odyssey::str(odyssey::at(e, "type"));
    long long c = clock.count(proc) ? clock[proc] : 0;
    long long t;
    if (type == "recv") {
      const std::string& msg = odyssey::str(odyssey::at(e, "msg"));
      auto it = sent.find(msg);
      if (it == sent.end()) odyssey::refuse(proc + " receives " + msg + ", which was never sent");
      t = std::max(c, it->second);
    } else {
      t = c + 1;
      if (type == "send") {
        const std::string& msg = odyssey::str(odyssey::at(e, "msg"));
        if (sent.count(msg)) odyssey::refuse("Message " + msg + " is sent twice");
        sent[msg] = t;
      }
    }
    clock[proc] = t;
    stamps.items.push_back(odyssey::integer_value(t));
  }
  Value clocks = odyssey::obj();
  for (const auto& kv : clock) odyssey::set(clocks, kv.first, odyssey::integer_value(kv.second));
  return odyssey::obj({{"stamps", stamps}, {"clocks", clocks}});
}
