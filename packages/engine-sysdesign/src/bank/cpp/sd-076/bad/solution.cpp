// Planted bug: a plain get returns the newest version that is not a delete marker, so a deleted key still reads.
// sd-076 Object versioning: every put and plain delete adds a version (a delete marker); a versioned delete removes one.
#include <map>
#include <optional>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

struct Version {
  std::string id;
  std::optional<std::string> value;  // empty for a delete marker
};

Value solve(const Value& input) {
  std::map<std::string, std::vector<Version>> store;
  long long counter = 0;
  Value results = odyssey::list();
  for (const Value& o : odyssey::items(odyssey::at(input, "ops"))) {
    const std::string& op = odyssey::str(odyssey::at(o, "op"));
    auto& versions = store[odyssey::str(odyssey::at(o, "key"))];
    const Value* vraw = o.get("version");
    std::optional<std::string> version;
    if (vraw != nullptr) version = odyssey::str(*vraw);
    auto find = [&versions](const std::string& id) {
      for (size_t i = 0; i < versions.size(); i++)
        if (versions[i].id == id) return static_cast<long>(i);
      return -1L;
    };
    std::string out;
    if (op == "put") {
      counter++;
      versions.push_back({"v" + std::to_string(counter), odyssey::str(odyssey::at(o, "value"))});
      out = "v" + std::to_string(counter);
    } else if (op == "list") {
      for (size_t i = versions.size(); i-- > 0;) {
        if (!out.empty()) out += ",";
        out += versions[i].value ? versions[i].id : versions[i].id + "(del)";
      }
    } else if (op == "get") {
      long i = -1;
      if (version) i = find(*version);
      else
        for (size_t k = 0; k < versions.size(); k++)
          if (versions[k].value) i = static_cast<long>(k);
      if (i < 0) out = version ? "NoSuchVersion" : "NoSuchKey";
      else if (!versions[static_cast<size_t>(i)].value) out = version ? "MethodNotAllowed" : "NoSuchKey";
      else out = *versions[static_cast<size_t>(i)].value + "@" + versions[static_cast<size_t>(i)].id;
    } else if (op == "delete") {
      if (!version) {
        counter++;
        versions.push_back({"v" + std::to_string(counter), std::nullopt});
        out = "v" + std::to_string(counter);
      } else {
        long i = find(*version);
        if (i < 0) out = "NoSuchVersion";
        else {
          versions.erase(versions.begin() + i);
          out = "removed " + *version;
        }
      }
    } else {
      odyssey::refuse("Unknown operation " + op);
    }
    results.items.push_back(odyssey::text(out));
  }
  return results;
}
