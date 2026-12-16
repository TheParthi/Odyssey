// Planted bug: a hop with no id is reported as mismatched instead of missing.
// sd-133 Correlation-id audit: every downstream hop must carry the entry hop's id; report hops that lost it or minted a new one.
#include "odyssey.hpp"

using odyssey::Value;

namespace {
bool absent(const Value* id) { return id == nullptr || (id->kind == Value::Str && id->s.empty()); }
}  // namespace

Value solve(const Value& input) {
  const std::vector<Value>& hops = odyssey::items(odyssey::at(input, "hops"));
  const Value* root = nullptr;
  int roots = 0;
  for (const Value& h : hops)
    if (h.get("from") == nullptr) {
      roots++;
      if (root == nullptr) root = &h;
    }
  if (roots != 1) odyssey::refuse("Exactly one entry hop (from = null) is needed; found " + std::to_string(roots));
  if (absent(root->get("id"))) odyssey::refuse("The entry hop must carry a correlation id");
  std::string rootId = odyssey::str(odyssey::at(*root, "id"));
  Value missing = odyssey::list();
  Value mismatched = odyssey::list();
  for (size_t i = 0; i < hops.size(); i++) {
    const Value& h = hops[i];
    const std::string& service = odyssey::str(odyssey::at(h, "service"));
    const Value* fromRaw = h.get("from");
    if (fromRaw == nullptr) continue;
    double from = odyssey::num(*fromRaw);
    if (from < 0 || from >= static_cast<double>(i)) odyssey::refuse(service + ": caller index must point to an earlier hop");
    const Value* id = h.get("id");
    if (id == nullptr || odyssey::str(*id) != rootId) mismatched.items.push_back(odyssey::text(service));
  }
  bool ok = missing.items.empty() && mismatched.items.empty();
  return odyssey::obj({{"rootId", odyssey::text(rootId)}, {"missing", missing}, {"mismatched", mismatched}, {"ok", odyssey::boolean_value(ok)}});
}
