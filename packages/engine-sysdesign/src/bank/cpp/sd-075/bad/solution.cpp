// Planted bug: a retried complete after success is refused as NoSuchUpload instead of returning the first result.
// sd-075 Multipart upload (S3 style): parts can be replaced; complete checks order, etags and minimum size; retries are idempotent.
#include <map>
#include <string>
#include <utility>

#include "odyssey.hpp"

using odyssey::Value;

struct Part {
  std::string etag;
  double size;
};

Value solve(const Value& input) {
  double minPart = odyssey::num(odyssey::at(input, "minPart"));
  if (!(minPart >= 1)) odyssey::refuse("Minimum part size must be at least 1");
  std::map<std::string, std::map<double, Part>> open;
  std::map<std::string, std::pair<std::string, std::string>> done;  // key, result
  Value results = odyssey::list();
  for (const Value& o : odyssey::items(odyssey::at(input, "ops"))) {
    const std::string& op = odyssey::str(odyssey::at(o, "op"));
    const std::string& upload = odyssey::str(odyssey::at(o, "upload"));
    auto it = open.find(upload);
    std::string out;
    if (op == "init") {
      open[upload] = {};
      out = "ok";
    } else if (op == "abort") {
      out = it != open.end() ? "aborted" : "NoSuchUpload";
      if (it != open.end()) open.erase(it);
    } else if (op == "part") {
      if (it == open.end()) out = "NoSuchUpload";
      else {
        it->second[odyssey::num(odyssey::at(o, "part"))] = {odyssey::str(odyssey::at(o, "etag")), odyssey::num(odyssey::at(o, "size"))};
        out = "ok";
      }
    } else {
      const auto& list = odyssey::items(odyssey::at(o, "parts"));
      std::string key;
      for (const Value& p : list) {
        if (!key.empty()) key += ",";
        key += odyssey::toJson(odyssey::items(p)[0]) + ":" + odyssey::str(odyssey::items(p)[1]);
      }
      auto prior = done.find(upload);
      if (it == open.end()) {
        out = "NoSuchUpload";
      } else {
        bool ordered = true;
        for (size_t i = 1; i < list.size(); i++)
          if (odyssey::num(odyssey::items(list[i])[0]) <= odyssey::num(odyssey::items(list[i - 1])[0])) ordered = false;
        if (!ordered) out = "InvalidPartOrder";
        else {
          const Value* bad = nullptr;
          const Value* small = nullptr;
          for (size_t i = 0; i < list.size(); i++) {
            const auto& pe = odyssey::items(list[i]);
            auto have = it->second.find(odyssey::num(pe[0]));
            if (bad == nullptr && (have == it->second.end() || have->second.etag != odyssey::str(pe[1]))) bad = &pe[0];
            double size = have == it->second.end() ? 0 : have->second.size;
            if (small == nullptr && i + 1 < list.size() && size < minPart) small = &pe[0];
          }
          if (bad != nullptr) out = "InvalidPart " + odyssey::toJson(*bad);
          else if (small != nullptr) out = "EntityTooSmall " + odyssey::toJson(*small);
          else {
            out = "done ";
            for (size_t i = 0; i < list.size(); i++) out += (i > 0 ? "+" : "") + odyssey::str(odyssey::items(list[i])[1]);
            open.erase(it);
            done[upload] = {key, out};
          }
        }
      }
    }
    results.items.push_back(odyssey::text(out));
  }
  return results;
}
