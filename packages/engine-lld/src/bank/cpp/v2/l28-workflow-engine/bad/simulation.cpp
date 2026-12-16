// Planted bug: AlwaysRun never waits, so the cleanup step runs in the first round before the steps it follows have finished.
// Workflow Engine (lld-28): the reference design in C++.
#include <algorithm>
#include <map>
#include <memory>
#include <string>
#include <utility>
#include <vector>

#include "odyssey.hpp"

using std::to_string;

std::string join(const std::vector<std::string>& parts, const std::string& sep) {
  std::string out;
  for (size_t k = 0; k < parts.size(); k++) out += (k ? sep : "") + parts[k];
  return out;
}

bool contains(const std::vector<std::string>& v, const std::string& x) { return std::find(v.begin(), v.end(), x) != v.end(); }

// run, wait, or skip (with a reason).
struct Decision {
  std::string kind;
  std::string reason;
};

using Deps = std::vector<std::pair<std::string, std::string>>;

// When a step may run, given its dependencies' states.
class RunCondition {
 public:
  virtual ~RunCondition() = default;
  virtual Decision decide(const Deps& deps) const = 0;
};

class AllDepsOk : public RunCondition {
 public:
  Decision decide(const Deps& deps) const override {
    for (const auto& d : deps) if (d.second == "pending") return {"wait", ""};
    for (const auto& d : deps) if (d.second != "ok") return {"skip", d.first + " not ok"};
    return {"run", ""};
  }
};

// A compensation step: runs only if something it follows failed.
class AnyDepFailed : public RunCondition {
 public:
  Decision decide(const Deps& deps) const override {
    for (const auto& d : deps) if (d.second == "pending") return {"wait", ""};
    for (const auto& d : deps) if (d.second == "failed") return {"run", ""};
    return {"skip", "nothing failed"};
  }
};

// A cleanup step: once everything it follows is finished, it runs, whatever the outcome.
class AlwaysRun : public RunCondition {
 public:
  Decision decide(const Deps& deps) const override {
    return {"run", ""};
  }
};

struct StepDefinition {
  std::string id;
  std::vector<std::string> after;
  long long retries;
  std::shared_ptr<RunCondition> condition;
  bool dependsOn(const std::string& other) const { return contains(after, other); }
};

class WorkflowDefinition {
 public:
  std::vector<std::vector<std::string>> levels;
  std::string name;
  std::vector<StepDefinition> steps;

  WorkflowDefinition(std::string n, std::vector<StepDefinition> s) : name(std::move(n)), steps(std::move(s)) {
    std::vector<std::string> ids;
    for (const auto& st : steps) {
      if (contains(ids, st.id)) odyssey::refuse("Duplicate step " + st.id);
      ids.push_back(st.id);
    }
    for (const auto& st : steps)
      for (const auto& d : st.after)
        if (!contains(ids, d)) odyssey::refuse("Step " + st.id + " depends on unknown step " + d);
    // Kahn's algorithm, one level at a time: a level holds the steps whose dependencies are all in earlier levels.
    std::vector<std::string> placed;
    while (placed.size() < steps.size()) {
      std::vector<std::string> level;
      for (const auto& st : steps) {
        if (contains(placed, st.id)) continue;
        bool all = true;
        for (const auto& d : st.after) if (!contains(placed, d)) all = false;
        if (all) level.push_back(st.id);
      }
      if (level.empty()) {
        std::vector<std::string> left;
        for (const auto& st : steps) if (!contains(placed, st.id)) left.push_back(st.id);
        odyssey::refuse("Cycle in " + name + " among " + join(left, ", "));
      }
      for (const auto& id : level) placed.push_back(id);
      levels.push_back(level);
    }
  }

  std::string describe() const {
    std::vector<std::string> parts;
    for (const auto& l : levels) parts.push_back(join(l, ", "));
    return name + ": " + join(parts, " \xE2\x86\x92 ");
  }
};

// Runs one step and says how it went ("ok" or "fail").
class StepExecutor {
 public:
  virtual ~StepExecutor() = default;
  virtual std::string execute(const std::string& stepId) = 0;
};

class ScriptedExecutor : public StepExecutor {
 public:
  explicit ScriptedExecutor(std::map<std::string, std::vector<std::string>> outcomes) : queues(std::move(outcomes)) {}
  std::string execute(const std::string& stepId) override {
    auto it = queues.find(stepId);
    if (it == queues.end() || it->second.empty()) return "ok";
    std::string r = it->second.front();
    it->second.erase(it->second.begin());
    return r;
  }

 private:
  std::map<std::string, std::vector<std::string>> queues;
};

class WorkflowRun {
 public:
  std::string id;
  std::shared_ptr<WorkflowDefinition> def;

  WorkflowRun(std::string i, std::shared_ptr<WorkflowDefinition> d, std::unique_ptr<StepExecutor> e)
      : id(std::move(i)), def(std::move(d)), executor(std::move(e)) {
    for (const auto& s : def->steps) {
      states[s.id] = "pending";
      failures[s.id] = 0;
    }
  }

  bool finished() const {
    for (const auto& s : states) if (s.second == "pending") return false;
    return true;
  }

  std::string result() const {
    if (!finished()) return "running";
    std::vector<std::string> failed;
    for (const auto& s : def->steps) if (state(s.id) == "failed") failed.push_back(s.id);
    return failed.empty() ? "succeeded" : "failed (" + join(failed, ", ") + ")";
  }

  // One round: every step that is ready now runs once; then skips cascade until nothing changes.
  std::string advance() {
    round += 1;
    std::vector<const StepDefinition*> ready;
    for (const auto& s : def->steps) if (state(s.id) == "pending" && decide(s).kind == "run") ready.push_back(&s);
    std::vector<std::string> ran;
    for (const StepDefinition* s : ready) {
      if (executor->execute(s->id) == "ok") {
        states[s->id] = "ok";
        ran.push_back(s->id + " ok");
        continue;
      }
      long long n = failures[s->id] + 1;
      failures[s->id] = n;
      if (n <= s->retries) {
        ran.push_back(s->id + " failed, retrying (" + to_string(n) + " of " + to_string(s->retries) + ")");
        continue;
      }
      states[s->id] = "failed";
      ran.push_back(s->id + " failed");
    }
    std::vector<std::string> skipped;
    for (bool changed = true; changed;) {
      changed = false;
      for (const auto& s : def->steps) {
        if (state(s.id) != "pending") continue;
        Decision d = decide(s);
        if (d.kind == "skip") {
          states[s.id] = "skipped";
          skipped.push_back(s.id + " skipped (" + d.reason + ")");
          changed = true;
        }
      }
    }
    std::string body = join(ran, ", ") + (skipped.empty() ? "" : "; " + join(skipped, ", "));
    return id + " round " + to_string(round) + ": " + body + (finished() ? " | " + id + " " + result() : "");
  }

  std::string status() const {
    std::string r = result();
    std::string head = r.substr(0, r.find(' '));
    std::vector<std::string> parts;
    for (const auto& s : def->steps) parts.push_back(s.id + " " + state(s.id));
    return id + " " + head + " \xE2\x80\x94 " + join(parts, ", ");
  }

 private:
  std::map<std::string, std::string> states;
  std::map<std::string, long long> failures;
  long long round = 0;
  std::unique_ptr<StepExecutor> executor;

  std::string state(const std::string& stepId) const {
    auto it = states.find(stepId);
    return it == states.end() ? "pending" : it->second;
  }
  Decision decide(const StepDefinition& s) const {
    Deps deps;
    for (const auto& d : s.after) deps.emplace_back(d, state(d));
    return s.condition->decide(deps);
  }
};

class WorkflowEngine {
 public:
  std::string define(const std::string& name, const std::vector<odyssey::Op>& specs) {
    std::vector<StepDefinition> steps;
    for (const auto& s : specs) {
      if (!s.isWhole("retries") || s.num("retries") < 0) odyssey::refuse("Retries must be a whole number of at least 0");
      std::string runIf = s.has("runIf") ? s.str("runIf") : "";
      std::shared_ptr<RunCondition> cond;
      if (runIf == "any-failed") cond = std::make_shared<AnyDepFailed>();
      else if (runIf == "always") cond = std::make_shared<AlwaysRun>();
      else cond = std::make_shared<AllDepsOk>();
      steps.push_back(StepDefinition{s.str("id"), s.strings("after"), s.num("retries"), cond});
    }
    auto def = std::make_shared<WorkflowDefinition>(name, steps);
    defs[name] = def;
    return def->describe();
  }

  std::string start(const std::string& runId, const std::string& workflow, const std::vector<std::pair<std::string, std::vector<std::string>>>& outcomes) {
    auto it = defs.find(workflow);
    if (it == defs.end()) odyssey::refuse("Unknown workflow " + workflow);
    const auto& def = it->second;
    for (const auto& k : outcomes) {
      bool known = false;
      for (const auto& s : def->steps) if (s.id == k.first) known = true;
      if (!known) odyssey::refuse("Unknown step " + k.first + " in outcomes");
    }
    if (runs.count(runId)) return "refused: run " + runId + " already exists";
    std::map<std::string, std::vector<std::string>> queues(outcomes.begin(), outcomes.end());
    runs[runId] = std::make_unique<WorkflowRun>(runId, def, std::make_unique<ScriptedExecutor>(queues));
    return runId + " started (" + workflow + ")";
  }

  std::string step(const std::string& runId) {
    WorkflowRun& r = run(runId);
    if (r.finished()) return "refused: " + runId + " already finished";
    return r.advance();
  }

  std::string status(const std::string& runId) { return run(runId).status(); }

 private:
  std::map<std::string, std::shared_ptr<WorkflowDefinition>> defs;
  std::map<std::string, std::unique_ptr<WorkflowRun>> runs;

  WorkflowRun& run(const std::string& id) {
    auto it = runs.find(id);
    if (it == runs.end()) odyssey::refuse("Unknown run " + id);
    return *it->second;
  }
};

// The outcomes object: step id to its scripted results, in the script's order.
std::vector<std::pair<std::string, std::vector<std::string>>> outcomesOf(const odyssey::Op& o) {
  const odyssey::Value* v = o.raw("outcomes");
  if (v == nullptr || v->kind != odyssey::Value::Object) odyssey::refuse("Field outcomes is not an object");
  std::vector<std::pair<std::string, std::vector<std::string>>> out;
  for (const auto& f : v->fields) {
    std::vector<std::string> results;
    for (const auto& x : f.second.items) results.push_back(x.kind == odyssey::Value::Str ? x.s : "");
    out.emplace_back(f.first, results);
  }
  return out;
}

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  WorkflowEngine engine;
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "define") out.push_back(engine.define(o.str("workflow"), o.objs("steps")));
    else if (o.op == "start") out.push_back(engine.start(o.str("run"), o.str("workflow"), outcomesOf(o)));
    else if (o.op == "step") out.push_back(engine.step(o.str("run")));
    else if (o.op == "status") out.push_back(engine.status(o.str("run")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
