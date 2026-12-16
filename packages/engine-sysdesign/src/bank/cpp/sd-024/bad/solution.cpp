// Planted bug: the request method is not upper-cased, so lower-case methods never match.
// sd-024 Gateway routes: match templates by segment, 405 with Allow for a wrong method, most literal segments wins.
#include <algorithm>
#include <optional>
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

static std::vector<std::string> segments(const std::string& p) {
  std::string path = p.substr(0, p.find('?'));
  std::vector<std::string> out;
  size_t start = 0;
  while (start <= path.size()) {
    size_t at = path.find('/', start);
    if (at == std::string::npos) at = path.size();
    if (at > start) out.push_back(path.substr(start, at - start));
    start = at + 1;
  }
  return out;
}

static int hex(char c) {
  if (c >= '0' && c <= '9') return c - '0';
  if (c >= 'a' && c <= 'f') return c - 'a' + 10;
  if (c >= 'A' && c <= 'F') return c - 'A' + 10;
  return -1;
}

// decodeURIComponent: %XX escapes are bytes (UTF-8 strings stay UTF-8); '+' stays '+'.
static std::string decode(const std::string& s) {
  std::string out;
  for (size_t i = 0; i < s.size(); i++) {
    if (s[i] == '%') {
      if (i + 2 >= s.size() || hex(s[i + 1]) < 0 || hex(s[i + 2]) < 0) odyssey::refuse("URI malformed");
      out += static_cast<char>(hex(s[i + 1]) * 16 + hex(s[i + 2]));
      i += 2;
    } else {
      out += s[i];
    }
  }
  return out;
}

static std::string upper(std::string s) {
  for (char& c : s)
    if (c >= 'a' && c <= 'z') c = static_cast<char>(c - 'a' + 'A');
  return s;
}

struct Shape {
  std::string method, tmpl;
  Value params;
  long long literals;
};

static std::optional<Shape> match(const std::string& method, const std::string& tmpl, const std::string& path) {
  auto t = segments(tmpl);
  auto p = segments(path);
  if (t.size() != p.size()) return std::nullopt;
  Value params = odyssey::obj();
  long long literals = 0;
  for (size_t i = 0; i < t.size(); i++) {
    const std::string& ts = t[i];
    if (ts.size() >= 2 && ts.front() == '{' && ts.back() == '}') odyssey::set(params, ts.substr(1, ts.size() - 2), odyssey::text(decode(p[i])));
    else if (ts == p[i]) literals++;
    else return std::nullopt;
  }
  return Shape{method, tmpl, params, literals};
}

Value solve(const Value& input) {
  const Value& request = odyssey::at(input, "request");
  std::string method = odyssey::str(odyssey::at(request, "method"));
  const std::string& path = odyssey::str(odyssey::at(request, "path"));
  std::vector<Shape> shapes;
  for (const Value& r : odyssey::items(odyssey::at(input, "routes"))) {
    auto m = match(odyssey::str(odyssey::at(r, "method")), odyssey::str(odyssey::at(r, "template")), path);
    if (m) shapes.push_back(*m);
  }
  if (shapes.empty()) return odyssey::obj({{"status", odyssey::integer_value(404)}});
  std::vector<Shape> same;
  for (const auto& x : shapes)
    if (upper(x.method) == method) same.push_back(x);
  if (same.empty()) {
    std::set<std::string> allow;
    for (const auto& x : shapes) allow.insert(upper(x.method));
    Value list = odyssey::list();
    for (const auto& a : allow) list.items.push_back(odyssey::text(a));
    return odyssey::obj({{"status", odyssey::integer_value(405)}, {"allow", list}});
  }
  std::stable_sort(same.begin(), same.end(), [](const Shape& a, const Shape& b) { return a.literals > b.literals; });
  const Shape& best = same[0];
  if (same.size() > 1 && same[1].literals == best.literals) odyssey::refuse("Ambiguous routes: " + best.tmpl + " and " + same[1].tmpl);
  return odyssey::obj({{"status", odyssey::integer_value(200)}, {"template", odyssey::text(best.tmpl)}, {"params", best.params}});
}
