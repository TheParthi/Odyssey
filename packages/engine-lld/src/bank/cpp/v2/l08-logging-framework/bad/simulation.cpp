// Planted bug: the JSON formatter leaves the request id out of the record.
// Logging Framework (lld-08): the reference design in C++.
// Loggers form a dotted hierarchy; records travel up it to every ancestor's appenders.
#include <cstdio>
#include <map>
#include <memory>
#include <optional>
#include <string>
#include <vector>

#include "odyssey.hpp"

const std::vector<std::string> LEVELS = {"DEBUG", "INFO", "WARN", "ERROR"};

std::string parseLevel(const std::string& s) {
  for (const std::string& l : LEVELS)
    if (l == s) return l;
  odyssey::refuse("Unknown level " + s);
}
int rank(const std::string& level) {
  for (size_t i = 0; i < LEVELS.size(); i++)
    if (LEVELS[i] == level) return static_cast<int>(i);
  return -1;
}

struct LogRecord {
  std::string level;
  std::string logger;
  std::string msg;
  std::optional<std::string> request;  // the request id, if logged inside one
};

// The request being served right now, if any; every record logged meanwhile carries its id.
class RequestScope {
 public:
  std::optional<std::string> current;
  void begin(const std::string& id) {
    if (current) odyssey::refuse("Request " + *current + " is still in progress");
    current = id;
  }
  std::string end() {
    if (!current) odyssey::refuse("No request in progress");
    std::string id = *current;
    current.reset();
    return id;
  }
};

RequestScope SCOPE;

class Formatter {
 public:
  virtual ~Formatter() = default;
  virtual std::string format(const LogRecord& r) const = 0;
};

class PlainFormatter : public Formatter {
 public:
  std::string format(const LogRecord& r) const override { return "[" + r.level + "] " + (r.logger.empty() ? "root" : r.logger) + (r.request ? " [" + *r.request + "]" : "") + ": " + r.msg; }
};

// A JSON string the way JavaScript's JSON.stringify writes it (UTF-8 text passes through).
std::string jsonQuote(const std::string& text) {
  std::string out = "\"";
  for (unsigned char c : text) {
    if (c == '"') out += "\\\"";
    else if (c == '\\') out += "\\\\";
    else if (c == '\b') out += "\\b";
    else if (c == '\f') out += "\\f";
    else if (c == '\n') out += "\\n";
    else if (c == '\r') out += "\\r";
    else if (c == '\t') out += "\\t";
    else if (c < 0x20) { char buf[8]; std::snprintf(buf, sizeof buf, "\\u%04x", c); out += buf; }
    else out += static_cast<char>(c);
  }
  return out + "\"";
}

class JsonFormatter : public Formatter {
 public:
  std::string format(const LogRecord& r) const override {
    return "{\"level\":" + jsonQuote(r.level) + ",\"logger\":" + jsonQuote(r.logger) + ",\"msg\":" + jsonQuote(r.msg) + (false ? ",\"request\":" + jsonQuote(*r.request) : "") + "}";
  }
};

class Appender {
 public:
  bool failing = false;
  std::string name;
  Appender(std::string name, std::unique_ptr<Formatter> formatter, std::string min) : name(std::move(name)), formatter(std::move(formatter)), min(std::move(min)) {}
  // Writes one record; `wrote` is false when it is below this appender's minimum.
  // A broken destination reports failure instead of ending the caller.
  std::string append(const LogRecord& r, bool& wrote) const {
    wrote = false;
    if (rank(r.level) < rank(min)) return "";
    wrote = true;
    if (failing) return name + ": FAILED";
    return name + ": " + formatter->format(r);
  }

 private:
  std::unique_ptr<Formatter> formatter;
  std::string min;
};

class Logger {
 public:
  std::string level;  // empty means not set
  std::vector<Appender*> appenders;
  std::string name;
  Logger* parent;
  Logger(std::string name, Logger* parent) : name(std::move(name)), parent(parent) {}

  std::string effectiveLevel() const {
    for (const Logger* l = this; l != nullptr; l = l->parent)
      if (!l->level.empty()) return l->level;
    return "INFO";
  }
  std::string log(const std::string& lvl, const std::string& msg) const {
    std::string threshold = effectiveLevel();
    if (rank(lvl) < rank(threshold)) return "dropped (below " + threshold + ")";
    LogRecord record{lvl, name, msg, SCOPE.current};
    std::vector<std::string> out;
    // Own appenders first, then each ancestor's: a record travels up the hierarchy.
    for (const Logger* l = this; l != nullptr; l = l->parent) {
      for (const Appender* a : l->appenders) {
        bool wrote = false;
        std::string line = a->append(record, wrote);
        if (wrote) out.push_back(line);
      }
    }
    if (out.empty()) return "no appender wrote it";
    std::string joined;
    for (size_t i = 0; i < out.size(); i++) joined += (i == 0 ? "" : "; ") + out[i];
    return joined;
  }
};

class LoggerRegistry {
 public:
  LoggerRegistry() { loggers[""] = std::make_unique<Logger>("", nullptr); }

  Logger& get(const std::string& name) {
    auto it = loggers.find(name);
    if (it != loggers.end()) return *it->second;
    size_t start = 0;
    while (true) {
      size_t dot = name.find('.', start);
      size_t end = dot == std::string::npos ? name.size() : dot;
      if (end == start) odyssey::refuse("Invalid logger name \"" + name + "\"");
      if (dot == std::string::npos) break;
      start = dot + 1;
    }
    size_t cut = name.rfind('.');
    Logger& parent = get(cut == std::string::npos ? "" : name.substr(0, cut));
    auto logger = std::make_unique<Logger>(name, &parent);
    Logger& ref = *logger;
    loggers[name] = std::move(logger);
    return ref;
  }
  void addAppender(const std::string& logger, std::unique_ptr<Appender> appender) {
    if (appenderNames.count(appender->name)) odyssey::refuse("Appender " + appender->name + " already exists");
    Appender* a = appender.get();
    appenderNames[a->name] = std::move(appender);
    get(logger).appenders.push_back(a);
  }
  Appender& appender(const std::string& name) {
    auto it = appenderNames.find(name);
    if (it == appenderNames.end()) odyssey::refuse("Unknown appender " + name);
    return *it->second;
  }

 private:
  std::map<std::string, std::unique_ptr<Logger>> loggers;
  std::map<std::string, std::unique_ptr<Appender>> appenderNames;
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  LoggerRegistry reg;
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "level") {
      reg.get(o.str("logger")).level = parseLevel(o.str("level"));
      out.push_back((o.str("logger").empty() ? "root" : o.str("logger")) + " level " + o.str("level"));
    } else if (o.op == "appender") {
      std::unique_ptr<Formatter> f;
      if (o.has("format") && o.str("format") == "json") f = std::make_unique<JsonFormatter>();
      else f = std::make_unique<PlainFormatter>();
      reg.addAppender(o.str("logger"), std::make_unique<Appender>(o.str("name"), std::move(f), parseLevel(o.has("min") ? o.str("min") : "DEBUG")));
      out.push_back("appender " + o.str("name"));
    } else if (o.op == "break") {
      reg.appender(o.str("appender")).failing = true;
      out.push_back(o.str("appender") + " broken");
    } else if (o.op == "begin") {
      SCOPE.begin(o.str("request"));
      out.push_back("request " + o.str("request") + " begins");
    } else if (o.op == "end") {
      out.push_back("request " + SCOPE.end() + " ends");
    } else if (o.op == "log") out.push_back(reg.get(o.str("logger")).log(parseLevel(o.str("level")), o.str("msg")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
