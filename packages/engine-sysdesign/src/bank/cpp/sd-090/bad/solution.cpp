// Planted bug: storage accepts any write, so a stale fencing token is never rejected.
// sd-090 Lease lock with fencing tokens: leases expire, and storage rejects writes with a token older than the newest seen.
#include <cmath>
#include <cstdio>
#include <cstdlib>

#include "odyssey.hpp"

using odyssey::Value;

namespace {
std::string js(double d) {
  if (d == 0) return "0";
  char b[40];
  if (d == std::floor(d) && std::fabs(d) < 1e21) { std::snprintf(b, sizeof b, "%.0f", d); return b; }
  for (int p = 1; p <= 17; p++) { std::snprintf(b, sizeof b, "%.*g", p, d); if (std::strtod(b, nullptr) == d) break; }
  return b;
}
struct Lease {
  std::string client;
  double token = 0;
  double until = 0;
};
}  // namespace

Value solve(const Value& input) {
  double ttl = odyssey::num(odyssey::at(input, "ttl"));
  if (!(ttl > 0)) odyssey::refuse("Lease ttl must be positive");
  bool held = false;
  Lease holder;
  long long issued = 0;
  double storageMax = 0;
  Value results = odyssey::list();
  for (const Value& o : odyssey::items(odyssey::at(input, "ops"))) {
    const std::string& op = odyssey::str(odyssey::at(o, "op"));
    double t = odyssey::num(odyssey::at(o, "t"));
    std::string out;
    bool live = held && t < holder.until;
    if (op == "acquire") {
      if (live) out = "busy";
      else {
        issued++;
        held = true;
        holder = Lease{odyssey::str(odyssey::at(o, "client")), static_cast<double>(issued), t + ttl};
        out = "granted " + std::to_string(issued);
      }
    } else if (op == "renew") {
      if (!live || holder.client != odyssey::str(odyssey::at(o, "client")) || holder.token != odyssey::num(odyssey::at(o, "token"))) out = "lost lease";
      else {
        holder.until = t + ttl;
        out = "renewed until " + js(holder.until);
      }
    } else if (op == "release") {
      if (live && holder.client == odyssey::str(odyssey::at(o, "client")) && holder.token == odyssey::num(odyssey::at(o, "token"))) {
        held = false;
        out = "released";
      } else out = "not holder";
    } else {
      double token = odyssey::num(odyssey::at(o, "token"));
      if (token < 0) out = "rejected (stale token " + js(token) + " < " + js(storageMax) + ")";
      else {
        storageMax = token;
        out = "accepted";
      }
    }
    results.items.push_back(odyssey::text(out));
  }
  return results;
}
