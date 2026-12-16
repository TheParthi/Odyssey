// Planted bug: a key is still remembered at exactly its expiry time (<= instead of <).
// sd-022 Idempotency keys: replay a remembered response, refuse a reused key with a new body, forget after retention.
#include <cmath>
#include <map>
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

struct Seen {
  std::string body, response;
  double expiresAt;
};

static bool blank(const std::string& s) { return s.find_first_not_of(" \t\r\n") == std::string::npos; }

Value solve(const Value& input) {
  double retention = odyssey::num(odyssey::at(input, "retentionSeconds"));
  if (!(retention > 0)) odyssey::refuse("retentionSeconds must be positive");
  std::map<std::string, Seen> store;
  long long processed = 0;
  double last = -INFINITY;
  Value out = odyssey::list();
  for (const Value& r : odyssey::items(odyssey::at(input, "requests"))) {
    double at = odyssey::num(odyssey::at(r, "at"));
    if (at < last) odyssey::refuse("Requests must be in time order");
    last = at;
    const std::string& key = odyssey::str(odyssey::at(r, "key"));
    if (blank(key)) odyssey::refuse("Every request needs an idempotency key");
    const std::string& body = odyssey::str(odyssey::at(r, "body"));
    auto it = store.find(key);
    if (it != store.end() && at <= it->second.expiresAt) {
      if (it->second.body != body) out.items.push_back(odyssey::obj({{"result", odyssey::text("conflict")}}));
      else out.items.push_back(odyssey::obj({{"result", odyssey::text("replayed")}, {"response", odyssey::text(it->second.response)}}));
      continue;
    }
    processed++;
    std::string response = "charge-" + std::to_string(processed);
    store[key] = {body, response, at + retention};
    out.items.push_back(odyssey::obj({{"result", odyssey::text("processed")}, {"response", odyssey::text(response)}}));
  }
  return out;
}
