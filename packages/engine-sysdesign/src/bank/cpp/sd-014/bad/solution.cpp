// Planted bug: the first matching route wins instead of the longest prefix.
// sd-014 Longest-prefix match: each address goes to the most specific route that contains it.
#include <cstdint>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

static bool digitsOnly(const std::string& s) {
  for (char c : s)
    if (c < '0' || c > '9') return false;
  return true;
}

static std::vector<std::string> split(const std::string& s, char sep) {
  std::vector<std::string> out;
  size_t start = 0;
  while (true) {
    size_t at = s.find(sep, start);
    out.push_back(s.substr(start, at == std::string::npos ? std::string::npos : at - start));
    if (at == std::string::npos) return out;
    start = at + 1;
  }
}

static uint32_t toNumber(const std::string& ip) {
  auto parts = split(ip, '.');
  bool ok = parts.size() == 4;
  uint32_t n = 0;
  for (size_t i = 0; ok && i < parts.size(); i++) {
    const std::string& p = parts[i];
    if (p.empty() || p.size() > 3 || !digitsOnly(p) || std::stoi(p) > 255) ok = false;
    else n = n * 256 + static_cast<uint32_t>(std::stoi(p));
  }
  if (!ok) odyssey::refuse("Not an IPv4 address: " + ip);
  return n;
}

static uint32_t maskOf(int len) { return len == 0 ? 0u : static_cast<uint32_t>(0xffffffffull << (32 - len)); }

struct Route {
  std::string prefix, nextHop;
  uint32_t network, mask;
  int len;
};

static std::string trim(const std::string& s) {
  size_t a = s.find_first_not_of(" \t\r\n");
  if (a == std::string::npos) return "";
  return s.substr(a, s.find_last_not_of(" \t\r\n") - a + 1);
}

Value solve(const Value& input) {
  std::vector<Route> table;
  for (const Value& r : odyssey::items(odyssey::at(input, "routes"))) {
    const std::string& prefix = odyssey::str(odyssey::at(r, "prefix"));
    auto parts = split(prefix, '/');
    int len = -1;
    if (parts.size() > 1) {
      std::string lenText = trim(parts[1]);
      if (lenText.size() <= 3 && digitsOnly(lenText)) len = lenText.empty() ? 0 : std::stoi(lenText);
    }
    if (len < 0 || len > 32) odyssey::refuse("Bad prefix length in " + prefix);
    uint32_t network = toNumber(parts[0]);
    if ((network & maskOf(len)) != network) odyssey::refuse(prefix + " has host bits set; the network is " + parts[0] + " masked to /" + std::to_string(len));
    table.push_back({prefix, odyssey::str(odyssey::at(r, "nextHop")), network, maskOf(len), len});
  }
  Value out = odyssey::list();
  for (const Value& v : odyssey::items(odyssey::at(input, "addresses"))) {
    const std::string& address = odyssey::str(v);
    uint32_t a = toNumber(address);
    const Route* best = nullptr;
    for (const Route& r : table)
      if ((a & r.mask) == r.network && best == nullptr) best = &r;
    out.items.push_back(odyssey::obj({{"address", odyssey::text(address)},
                                      {"route", best ? odyssey::text(best->prefix) : odyssey::null_value()},
                                      {"nextHop", best ? odyssey::text(best->nextHop) : odyssey::null_value()}}));
  }
  return out;
}
