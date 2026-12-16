// Planted bug: reads ignore the session floor: any replica may serve them (no read-your-writes).
// sd-071 Session-consistent replica reads: a read goes to the least-used replica caught up to the session's floor.
#include <algorithm>
#include <map>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  std::vector<std::string> replicas;
  for (const Value& r : odyssey::items(odyssey::at(input, "replicas"))) replicas.push_back(odyssey::str(r));
  long long primary = 0;
  std::map<std::string, double> applied;
  std::map<std::string, long long> reads;
  for (const auto& r : replicas) {
    applied[r] = 0;
    reads[r] = 0;
  }
  std::map<std::string, double> floor;
  Value out = odyssey::list();
  for (const Value& o : odyssey::items(odyssey::at(input, "ops"))) {
    const std::string& op = odyssey::str(odyssey::at(o, "op"));
    std::string result;
    if (op == "write") {
      primary++;
      floor[odyssey::str(odyssey::at(o, "session"))] = static_cast<double>(primary);
      result = "write@" + std::to_string(primary);
    } else if (op == "replicate") {
      const std::string& replica = odyssey::str(odyssey::at(o, "replica"));
      auto it = applied.find(replica);
      if (it == applied.end()) odyssey::refuse("Unknown replica " + replica);
      const Value& lsnRaw = odyssey::at(o, "lsn");
      double lsn = odyssey::num(lsnRaw);
      if (lsn < it->second || lsn > static_cast<double>(primary)) odyssey::refuse("Replica " + replica + " cannot move to LSN " + odyssey::toJson(lsnRaw));
      it->second = lsn;
      result = replica + "@" + odyssey::toJson(lsnRaw);
    } else {
      const std::string& session = odyssey::str(odyssey::at(o, "session"));
      double need = floor.count(session) ? floor[session] : 0;
      const std::string* pick = nullptr;
      for (const auto& r : replicas) {
        if (pick == nullptr || reads[r] < reads[*pick] || (reads[r] == reads[*pick] && r < *pick)) pick = &r;
      }
      if (pick == nullptr) {
        result = "primary";
        floor[session] = static_cast<double>(primary);
      } else {
        reads[*pick]++;
        floor[session] = std::max(need, applied[*pick]);
        result = *pick;
      }
    }
    out.items.push_back(odyssey::text(result));
  }
  return out;
}
