// Planted bug: deny-listed keys are matched case-sensitively, so "Authorization" slips through.
// sd-143 Redact log fields: deny-listed keys (any case) become [REDACTED]; e-mail addresses and card numbers in strings are masked.
#include <set>
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

namespace {
std::string lower(std::string s) {
  for (char& c : s) if (c >= 'A' && c <= 'Z') c = static_cast<char>(c - 'A' + 'a');
  return s;
}
bool isSpace(char c) { return c == ' ' || c == '\t' || c == '\n' || c == '\r' || c == '\f' || c == '\v'; }
// local@domain.tld: one '@', no whitespace, and a dot inside the domain with text on both sides
bool isEmail(const std::string& v) {
  size_t at = v.find('@');
  if (at == std::string::npos || at == 0 || v.find('@', at + 1) != std::string::npos) return false;
  for (char c : v) if (isSpace(c)) return false;
  std::string domain = v.substr(at + 1);
  size_t dot = domain.rfind('.');
  return dot != std::string::npos && dot > 0 && dot < domain.size() - 1;
}
bool isCard(const std::string& v) {
  if (v.size() < 13 || v.size() > 19) return false;
  for (char c : v) if (c < '0' || c > '9') return false;
  return true;
}
struct Redactor {
  std::set<std::string> deny;
  long long redactions = 0;
  Value walk(const Value& v) {
    if (v.kind == Value::List) {
      Value out = odyssey::list();
      for (const Value& x : v.items) out.items.push_back(walk(x));
      return out;
    }
    if (v.kind == Value::Object) {
      Value out = odyssey::obj();
      for (const auto& f : v.fields) {
        if (deny.count(f.first)) {
          out.fields.emplace_back(f.first, odyssey::text("[REDACTED]"));
          redactions++;
        } else out.fields.emplace_back(f.first, walk(f.second));
      }
      return out;
    }
    if (v.kind != Value::Str) return v;
    if (isEmail(v.s)) {
      redactions++;
      return odyssey::text("***@" + v.s.substr(v.s.find('@') + 1));
    }
    if (isCard(v.s)) {
      redactions++;
      return odyssey::text(std::string(v.s.size() - 4, '*') + v.s.substr(v.s.size() - 4));
    }
    return v;
  }
};
}  // namespace

Value solve(const Value& input) {
  const Value* record = input.get("record");
  if (record == nullptr || record->kind != Value::Object) odyssey::refuse("A log record must be an object");
  Redactor r;
  for (const Value& k : odyssey::items(odyssey::at(input, "denyKeys"))) r.deny.insert(lower(odyssey::str(k)));
  Value cleaned = r.walk(*record);
  return odyssey::obj({{"record", cleaned}, {"redactions", odyssey::integer_value(r.redactions)}});
}
