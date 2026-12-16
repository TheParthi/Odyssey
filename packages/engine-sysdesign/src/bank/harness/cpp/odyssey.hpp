// Odyssey's harness for System Design problems in C++ (provided; you do not edit it).
//
// Your program defines
//     odyssey::Value solve(const odyssey::Value& input);
// The input is the problem's JSON. Read it with get(), at(), num(), str() and friends; build the
// output with the make helpers (obj, list, num, integer, text, boolean, null_value). To refuse
// an invalid input, call odyssey::refuse("…"): this C++ has no exceptions, so refuse() reports
// the message and ends the program.
#pragma once
#include <cstdio>
#include <cstdlib>
#include <map>
#include <memory>
#include <string>
#include <vector>

namespace odyssey {

struct Value {
  enum Kind { Null, Bool, Int, Real, Str, List, Object } kind = Null;
  bool b = false;
  long long i = 0;
  double d = 0;
  std::string s;
  std::vector<Value> items;
  std::vector<std::pair<std::string, Value>> fields;

  const Value* get(const std::string& key) const {
    for (const auto& f : fields)
      if (f.first == key) return f.second.kind == Null ? nullptr : &f.second;
    return nullptr;
  }
};

inline std::string quote(const std::string& text) {
  std::string out = "\"";
  for (unsigned char c : text) {
    if (c == '"' || c == '\\') { out += '\\'; out += static_cast<char>(c); }
    else if (c == '\n') out += "\\n";
    else if (c == '\r') out += "\\r";
    else if (c == '\t') out += "\\t";
    else if (c < 0x20) { char buf[8]; std::snprintf(buf, sizeof buf, "\\u%04x", c); out += buf; }
    else out += static_cast<char>(c);
  }
  return out + "\"";
}

// Ends the scenario as refused, with this message. Never returns.
[[noreturn]] inline void refuse(const std::string& message) {
  std::fputs(("@@odyssey:refused " + quote(message) + "\n").c_str(), stdout);
  std::fflush(stdout);
  std::exit(0);
}

class Parser {
 public:
  explicit Parser(const std::string& t) : s(t) {}
  Value parse() {
    space();
    Value v = value();
    space();
    if (i != s.size()) refuse("The input is not valid JSON (text after the end)");
    return v;
  }

 private:
  const std::string& s;
  size_t i = 0;
  void space() { while (i < s.size() && (s[i] == ' ' || s[i] == '\n' || s[i] == '\r' || s[i] == '\t')) i++; }
  char peek() { if (i >= s.size()) refuse("The input is not valid JSON (ended early)"); return s[i]; }
  Value value() {
    char c = peek();
    Value v;
    if (c == '{') {
      v.kind = Value::Object; i++; space();
      if (peek() == '}') { i++; return v; }
      while (true) {
        space(); std::string k = str(); space();
        if (peek() != ':') refuse("The input is not valid JSON (expected :)");
        i++; space();
        v.fields.emplace_back(k, value()); space();
        char e = peek(); i++;
        if (e == '}') return v;
        if (e != ',') refuse("The input is not valid JSON (expected , or })");
      }
    }
    if (c == '[') {
      v.kind = Value::List; i++; space();
      if (peek() == ']') { i++; return v; }
      while (true) {
        space(); v.items.push_back(value()); space();
        char e = peek(); i++;
        if (e == ']') return v;
        if (e != ',') refuse("The input is not valid JSON (expected , or ])");
      }
    }
    if (c == '"') { v.kind = Value::Str; v.s = str(); return v; }
    if (s.compare(i, 4, "true") == 0) { i += 4; v.kind = Value::Bool; v.b = true; return v; }
    if (s.compare(i, 5, "false") == 0) { i += 5; v.kind = Value::Bool; return v; }
    if (s.compare(i, 4, "null") == 0) { i += 4; return v; }
    size_t start = i;
    bool whole = true;
    if (peek() == '-') i++;
    while (i < s.size()) {
      char d = s[i];
      if (d >= '0' && d <= '9') { i++; continue; }
      if (d == '.' || d == 'e' || d == 'E' || d == '+' || d == '-') { whole = false; i++; continue; }
      break;
    }
    std::string t = s.substr(start, i - start);
    if (t.empty() || t == "-") refuse("The input is not valid JSON (unexpected character)");
    if (whole) { v.kind = Value::Int; v.i = std::strtoll(t.c_str(), nullptr, 10); }
    else { v.kind = Value::Real; v.d = std::strtod(t.c_str(), nullptr); }
    return v;
  }
  std::string str() {
    if (peek() != '"') refuse("The input is not valid JSON (expected a string)");
    i++;
    std::string out;
    while (true) {
      char c = peek(); i++;
      if (c == '"') return out;
      if (c != '\\') { out += c; continue; }
      char e = peek(); i++;
      switch (e) {
        case 'n': out += '\n'; break;
        case 't': out += '\t'; break;
        case 'r': out += '\r'; break;
        case 'b': out += '\b'; break;
        case 'f': out += '\f'; break;
        case 'u': {
          unsigned code = static_cast<unsigned>(std::strtoul(s.substr(i, 4).c_str(), nullptr, 16));
          i += 4;
          if (code < 0x80) out += static_cast<char>(code);
          else if (code < 0x800) { out += static_cast<char>(0xC0 | (code >> 6)); out += static_cast<char>(0x80 | (code & 0x3F)); }
          else { out += static_cast<char>(0xE0 | (code >> 12)); out += static_cast<char>(0x80 | ((code >> 6) & 0x3F)); out += static_cast<char>(0x80 | (code & 0x3F)); }
          break;
        }
        default: out += e;
      }
    }
  }
};

// ---- Reading the input --------------------------------------------------------------------

// The field, or refuse() when it is missing.
inline const Value& at(const Value& v, const std::string& key) {
  const Value* f = v.get(key);
  if (f == nullptr) refuse("Missing field " + key);
  return *f;
}
inline bool has(const Value& v, const std::string& key) { return v.get(key) != nullptr; }
// Any number as a double (whole numbers too).
inline double num(const Value& v) {
  if (v.kind == Value::Int) return static_cast<double>(v.i);
  if (v.kind == Value::Real) return v.d;
  refuse("Expected a number");
}
// A whole number.
inline long long integer(const Value& v) {
  if (v.kind == Value::Int) return v.i;
  if (v.kind == Value::Real && v.d == static_cast<double>(static_cast<long long>(v.d))) return static_cast<long long>(v.d);
  refuse("Expected a whole number");
}
inline bool isWhole(const Value& v) { return v.kind == Value::Int || (v.kind == Value::Real && v.d == static_cast<double>(static_cast<long long>(v.d))); }
inline const std::string& str(const Value& v) {
  if (v.kind != Value::Str) refuse("Expected text");
  return v.s;
}
inline bool boolean(const Value& v) {
  if (v.kind != Value::Bool) refuse("Expected true or false");
  return v.b;
}
inline const std::vector<Value>& items(const Value& v) {
  if (v.kind != Value::List) refuse("Expected a list");
  return v.items;
}

// ---- Building the output ------------------------------------------------------------------

inline Value null_value() { return Value{}; }
inline Value boolean_value(bool b) { Value v; v.kind = Value::Bool; v.b = b; return v; }
inline Value integer_value(long long i) { Value v; v.kind = Value::Int; v.i = i; return v; }
inline Value num_value(double d) { Value v; v.kind = Value::Real; v.d = d; return v; }
inline Value text(const std::string& s) { Value v; v.kind = Value::Str; v.s = s; return v; }
inline Value list(std::vector<Value> xs = {}) { Value v; v.kind = Value::List; v.items = std::move(xs); return v; }
inline Value obj(std::vector<std::pair<std::string, Value>> fs = {}) { Value v; v.kind = Value::Object; v.fields = std::move(fs); return v; }
// Sets (or replaces) a field, keeping the order fields were first set in.
inline void set(Value& o, const std::string& key, Value x) {
  o.kind = Value::Object;
  for (auto& f : o.fields) if (f.first == key) { f.second = std::move(x); return; }
  o.fields.emplace_back(key, std::move(x));
}

// The value as JSON text. Infinity is written as 1e999 (JSON has no Infinity; it reads back as one).
inline std::string toJson(const Value& v) {
  switch (v.kind) {
    case Value::Null: return "null";
    case Value::Bool: return v.b ? "true" : "false";
    case Value::Int: return std::to_string(v.i);
    case Value::Real: {
      if (v.d != v.d) return "null";
      if (v.d > 1.7976931348623157e308) return "1e999";
      if (v.d < -1.7976931348623157e308) return "-1e999";
      char buf[32];
      std::snprintf(buf, sizeof buf, "%.17g", v.d);
      return buf;
    }
    case Value::Str: return quote(v.s);
    case Value::List: {
      std::string out = "[";
      for (size_t k = 0; k < v.items.size(); k++) out += (k ? "," : "") + toJson(v.items[k]);
      return out + "]";
    }
    case Value::Object: {
      std::string out = "{";
      for (size_t k = 0; k < v.fields.size(); k++) out += (k ? "," : "") + quote(v.fields[k].first) + ":" + toJson(v.fields[k].second);
      return out + "}";
    }
  }
  return "null";
}

}  // namespace odyssey

odyssey::Value solve(const odyssey::Value& input);
