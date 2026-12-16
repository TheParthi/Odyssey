// Planted bug: max-age is preferred over s-maxage in a shared cache.
// sd-013 Shared cache policy: may a shared cache store this response, for how long, and is it fresh now?
#include <optional>
#include <string>
#include <utility>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

struct Directive {
  std::string name;
  std::optional<std::string> value;  // empty for a bare directive
};

static std::string trim(const std::string& s) {
  size_t a = s.find_first_not_of(" \t\r\n");
  if (a == std::string::npos) return "";
  size_t b = s.find_last_not_of(" \t\r\n");
  return s.substr(a, b - a + 1);
}

static std::vector<Directive> parseDirectives(const std::string& header) {
  std::vector<Directive> out;
  size_t start = 0;
  while (true) {
    size_t comma = header.find(',', start);
    std::string part = header.substr(start, comma == std::string::npos ? std::string::npos : comma - start);
    size_t eq = part.find('=');
    std::string name = trim(eq == std::string::npos ? part : part.substr(0, eq));
    for (char& c : name)
      if (c >= 'A' && c <= 'Z') c = static_cast<char>(c - 'A' + 'a');
    if (!name.empty()) {
      std::optional<std::string> value;
      if (eq != std::string::npos) {
        std::string v = trim(part.substr(eq + 1));
        if (!v.empty() && v.front() == '"') v.erase(0, 1);
        if (!v.empty() && v.back() == '"') v.pop_back();
        value = v;
      }
      bool replaced = false;
      for (auto& d : out)
        if (d.name == name) { d.value = value; replaced = true; }
      if (!replaced) out.push_back({name, value});
    }
    if (comma == std::string::npos) break;
    start = comma + 1;
  }
  return out;
}

static const Directive* find(const std::vector<Directive>& d, const std::string& name) {
  for (const auto& x : d)
    if (x.name == name) return &x;
  return nullptr;
}

static std::optional<long long> seconds(const std::vector<Directive>& d, const std::string& name) {
  const Directive* x = find(d, name);
  if (x == nullptr || !x->value || x->value->empty()) return std::nullopt;
  for (char c : *x->value)
    if (c < '0' || c > '9') return std::nullopt;
  return std::stoll(*x->value);
}

static Value decision(bool storable, long long lifetime, bool servable, const std::string& reason) {
  return odyssey::obj({{"storable", odyssey::boolean_value(storable)}, {"freshnessLifetime", odyssey::integer_value(lifetime)}, {"servableNow", odyssey::boolean_value(servable)}, {"reason", odyssey::text(reason)}});
}

Value solve(const Value& input) {
  double age = odyssey::num(odyssey::at(input, "ageSeconds"));
  if (!(age >= 0)) odyssey::refuse("ageSeconds must not be negative");
  auto d = parseDirectives(odyssey::str(odyssey::at(input, "cacheControl")));
  if (find(d, "no-store")) return decision(false, 0, false, "no-store forbids any cache from keeping it");
  if (find(d, "private")) return decision(false, 0, false, "private: only the user’s own browser may keep it, never a shared cache");
  auto sMaxAge = seconds(d, "s-maxage");
  auto maxAge = seconds(d, "max-age");
  if (odyssey::boolean(odyssey::at(input, "requestHasAuthorization")) && !find(d, "public") && !sMaxAge && !find(d, "must-revalidate"))
    return decision(false, 0, false, "the request was authorised and the response does not say a shared cache may keep it");
  long long lifetime = find(d, "no-cache") ? 0 : maxAge ? *maxAge : sMaxAge ? *sMaxAge : 0;
  bool servable = age < static_cast<double>(lifetime);
  return decision(true, lifetime, servable, servable ? "fresh" : "stale: revalidate");
}
