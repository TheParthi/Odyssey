// Odyssey's scenario harness for C++ (provided; you do not edit it).
//
// Your program defines
//     std::vector<std::string> simulate(const std::vector<odyssey::Op>& script);
// and returns one output line per operation. To refuse a script, call odyssey::refuse("…"):
// this C++ has no exceptions, so refuse() reports the message and ends the program.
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
    if (i != s.size()) refuse("The script is not valid JSON (text after the end)");
    return v;
  }

 private:
  const std::string& s;
  size_t i = 0;
  void space() { while (i < s.size() && (s[i] == ' ' || s[i] == '\n' || s[i] == '\r' || s[i] == '\t')) i++; }
  char peek() { if (i >= s.size()) refuse("The script is not valid JSON (ended early)"); return s[i]; }
  Value value() {
    char c = peek();
    Value v;
    if (c == '{') {
      v.kind = Value::Object; i++; space();
      if (peek() == '}') { i++; return v; }
      while (true) {
        space(); std::string k = str(); space();
        if (peek() != ':') refuse("The script is not valid JSON (expected :)");
        i++; space();
        v.fields.emplace_back(k, value()); space();
        char e = peek(); i++;
        if (e == '}') return v;
        if (e != ',') refuse("The script is not valid JSON (expected , or })");
      }
    }
    if (c == '[') {
      v.kind = Value::List; i++; space();
      if (peek() == ']') { i++; return v; }
      while (true) {
        space(); v.items.push_back(value()); space();
        char e = peek(); i++;
        if (e == ']') return v;
        if (e != ',') refuse("The script is not valid JSON (expected , or ])");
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
    if (t.empty() || t == "-") refuse("The script is not valid JSON (unexpected character)");
    if (whole) { v.kind = Value::Int; v.i = std::strtoll(t.c_str(), nullptr, 10); }
    else { v.kind = Value::Real; v.d = std::strtod(t.c_str(), nullptr); }
    return v;
  }
  std::string str() {
    if (peek() != '"') refuse("The script is not valid JSON (expected a string)");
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

// One operation of a scenario script. `op` names it; read other fields by name.
class Op {
 public:
  std::string op;
  explicit Op(Value v) : value(std::move(v)) {
    const Value* name = value.get("op");
    op = name != nullptr && name->kind == Value::Str ? name->s : "";
  }
  bool has(const std::string& key) const { return value.get(key) != nullptr; }
  std::string str(const std::string& key) const {
    const Value& v = need(key);
    if (v.kind == Value::Str) return v.s;
    if (v.kind == Value::Int) return std::to_string(v.i);
    refuse("Field " + key + " is not text");
  }
  // A whole number.
  long long num(const std::string& key) const {
    const Value& v = need(key);
    if (v.kind == Value::Int) return v.i;
    if (v.kind == Value::Real) return static_cast<long long>(v.d);
    refuse("Field " + key + " is not a number");
  }
  // Any number, as a double.
  double dbl(const std::string& key) const {
    const Value& v = need(key);
    if (v.kind == Value::Int) return static_cast<double>(v.i);
    if (v.kind == Value::Real) return v.d;
    refuse("Field " + key + " is not a number");
  }
  // True when the number is whole (a script may send 2.5 where a whole number is required).
  bool isWhole(const std::string& key) const { return need(key).kind == Value::Int; }
  bool boolean(const std::string& key) const { const Value& v = need(key); return v.kind == Value::Bool && v.b; }
  std::vector<std::string> strings(const std::string& key) const {
    std::vector<std::string> out;
    for (const Value& x : list(key).items) out.push_back(x.kind == Value::Str ? x.s : x.kind == Value::Int ? std::to_string(x.i) : "");
    return out;
  }
  std::vector<long long> nums(const std::string& key) const {
    std::vector<long long> out;
    for (const Value& x : list(key).items) out.push_back(x.kind == Value::Int ? x.i : static_cast<long long>(x.d));
    return out;
  }
  // A list field as raw values; for lists of objects use objs().
  const Value& list(const std::string& key) const {
    const Value& v = need(key);
    if (v.kind != Value::List) refuse("Field " + key + " is not a list");
    return v;
  }
  std::vector<Op> objs(const std::string& key) const {
    std::vector<Op> out;
    for (const Value& x : list(key).items) out.emplace_back(x);
    return out;
  }
  Op obj(const std::string& key) const { return Op(need(key)); }
  const Value* raw(const std::string& key) const { return value.get(key); }

 private:
  Value value;
  const Value& need(const std::string& key) const {
    const Value* v = value.get(key);
    if (v == nullptr) refuse("Missing field " + key + " in " + op);
    return *v;
  }
};

}  // namespace odyssey

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script);
