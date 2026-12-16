// Planted bug: inherited roles are ignored; only a role's own permissions count.
// sd-148 Effective RBAC permissions: OR the role masks (with inheritance), clear the user's denies, then check the request.
#include <algorithm>
#include <map>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

namespace {
const char* NAMES[] = {"READ", "WRITE", "DELETE", "ADMIN"};

long long maskOf(const Value& perms) {
  long long m = 0;
  for (const Value& p : odyssey::items(perms)) {
    int bit = -1;
    for (int i = 0; i < 4; i++) if (p.kind == Value::Str && p.s == NAMES[i]) bit = i;
    if (bit < 0) odyssey::refuse("Unknown permission " + (p.kind == Value::Str ? p.s : odyssey::toJson(p)));
    m |= 1LL << bit;
  }
  return m;
}

struct Resolver {
  const Value& roles;
  std::map<std::string, long long> done;
  long long resolve(const std::string& role, std::vector<std::string> path) {
    if (std::find(path.begin(), path.end(), role) != path.end()) {
      std::string chain;
      for (const std::string& p : path) chain += p + " → ";
      odyssey::refuse("Role inheritance cycle: " + chain + role);
    }
    auto it = done.find(role);
    if (it != done.end()) return it->second;
    const Value* r = roles.get(role);
    if (r == nullptr) odyssey::refuse("Unknown role " + role);
    long long m = maskOf(odyssey::at(*r, "perms"));
    path.push_back(role);
    for (const Value& parent : odyssey::items(odyssey::at(*r, "inherits"))) resolve(odyssey::str(parent), path);
    done[role] = m;
    return m;
  }
};
}  // namespace

Value solve(const Value& input) {
  Resolver res{odyssey::at(input, "roles"), {}};
  const Value& user = odyssey::at(input, "user");
  long long granted = 0;
  for (const Value& role : odyssey::items(odyssey::at(user, "roles"))) granted |= res.resolve(odyssey::str(role), {});
  long long mask = granted & ~maskOf(odyssey::at(user, "deny"));
  long long needed = maskOf(odyssey::at(input, "request"));
  Value names = odyssey::list();
  for (int i = 0; i < 4; i++) if (mask & (1LL << i)) names.items.push_back(odyssey::text(NAMES[i]));
  return odyssey::obj({{"mask", odyssey::integer_value(mask)}, {"names", names}, {"allowed", odyssey::boolean_value((mask & needed) == needed)}});
}
